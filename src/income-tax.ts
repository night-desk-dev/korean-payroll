import { CHILD_CREDIT, CHILD_CREDIT_BEFORE_2026_03, CHILD_CREDIT_FROM, TAX_AT_10M, TAX_OVER_10M, TAX_TABLE_ROWS } from './data/tax-table-2026.js';
import { floor10 } from './round.js';

/**
 * 근로소득 간이세액표에 따른 월 소득세 원천징수액.
 * 근거: 소득세법 제134조, 같은 법 시행령 제194조 및 [별표 2]
 * 계산식을 다시 만들지 않고 별표 2의 표 값을 그대로 찾아 쓴다.
 */


/** 공제대상가족 수 1~11명에 해당하는 세액 배열(11개)을 돌려준다. */
function taxesByFamily(monthlyTaxable: number): readonly number[] {
  if (monthlyTaxable < 770_000) return new Array<number>(11).fill(0);

  if (monthlyTaxable >= 10_000_000) {
    if (monthlyTaxable === 10_000_000) return TAX_AT_10M;
    const band = TAX_OVER_10M.find((b) => monthlyTaxable <= b.upTo)!;
    const extra = band.base + (monthlyTaxable - band.over) * band.factor * band.rate;
    return TAX_AT_10M.map((t) => floor10(t + extra));
  }

  const thousand = Math.floor(monthlyTaxable / 1000);
  let lo = 0;
  let hi = TAX_TABLE_ROWS.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (TAX_TABLE_ROWS[mid]![1]! <= thousand) lo = mid + 1;
    else hi = mid;
  }
  return TAX_TABLE_ROWS[lo]!.slice(2);
}

export interface WithholdingInput {
  /** 월급여액(비과세 제외, 원) */
  monthlyTaxable: number;
  /** 공제대상가족 수(본인 포함, 1 이상) */
  family: number;
  /** 그중 8세 이상 20세 이하 자녀 수 */
  children?: number;
  /** 원천징수(지급)일 YYYY-MM-DD. 없으면 현행 별표 2(2026. 3. 1. 이후 원천징수분) */
  date?: string;
}

/**
 * 자녀 세액 공제(별표 2 제3호). 원천징수일이 2026. 3. 1. 전이면 개정 전 금액(부칙 <대통령령 제36129호> 제15조).
 * 날짜를 주지 않으면 현행 금액.
 */
export function childCredit(children: number, date?: string): number {
  const n = Math.max(0, Math.floor(children));
  if (n === 0) return 0;
  const c = date && date < CHILD_CREDIT_FROM ? CHILD_CREDIT_BEFORE_2026_03 : CHILD_CREDIT;
  if (n === 1) return c.one;
  return c.two + (n - 2) * c.perExtra;
}

/** 월 소득세(원). 지방소득세는 포함하지 않는다. */
export function withholdingIncomeTax(input: WithholdingInput): number {
  const family = Math.max(1, Math.floor(input.family));
  const taxes = taxesByFamily(Math.max(0, input.monthlyTaxable));

  let tax: number;
  if (family <= 11) {
    tax = taxes[family - 1]!;
  } else {
    // 11명 초과: 11명 세액 − (10명 세액 − 11명 세액) × 초과 가족 수 (별표 2 제4호)
    tax = taxes[10]! - (taxes[9]! - taxes[10]!) * (family - 11);
  }
  return Math.max(0, tax - childCredit(input.children ?? 0, input.date));
}

/** 지방소득세 = 소득세의 10%(지방세법 제103조의13(특별징수의무) 제1항), 10원 미만 버림(지방세기본법 제59조(끝수 계산에 관한 「국고금 관리법」의 준용), 국고금 관리법 제47조(국고금의 끝수 계산) 제1항) */
export function localIncomeTax(incomeTax: number): number {
  return floor10(incomeTax * 0.1);
}
