import type { SocialInsurance } from './data/rates.js';
import { localIncomeTax, withholdingIncomeTax } from './income-tax.js';
import { calcSocialInsurance, type InsuranceParts } from './social-insurance.js';

/**
 * 월 실수령액 = 월급 − (4대보험 근로자 부담분 + 소득세 + 지방소득세)
 * 소득세는 근로소득 간이세액표(100% 기준)에 따른 매월 원천징수액이며, 연말정산 결과와는 다를 수 있다.
 *
 * 연 실수령액: year 를 주면 그 해 1~12월(매달 그 달에 지급한다고 보고) 원천징수액을 달마다 더한다.
 * 2026년은 1~2월분에 개정 전 자녀 공제액을 쓴다(소득세법 시행령 부칙 <대통령령 제36129호> 제15조:
 * 별표 2 개정규정은 2026. 3. 1. 이후 원천징수분부터). year 가 없으면 월 실수령 × 12(현행 별표 2 기준).
 */

export interface NetSalaryInput {
  /** 월급(세전, 비과세 포함, 원) */
  monthlyGross: number;
  /** 월 비과세액(식대 등, 원) */
  nonTaxable?: number;
  /** 공제대상가족 수(본인 포함) */
  family?: number;
  /** 8세 이상 20세 이하 자녀 수 */
  children?: number;
  rates: SocialInsurance;
  /** 기준일 YYYY-MM-DD(보험료 요율 시기, 그 달 원천징수일). 없으면 현행 별표 2 */
  date?: string;
  /** 연 실수령액을 셀 연도. 주면 달마다 원천징수 시기를 따진다 */
  year?: number;
}

export interface NetSalaryResult {
  monthlyGross: number;
  /** 과세 대상 월급(비과세 제외) */
  monthlyTaxable: number;
  insurance: InsuranceParts;
  /** 건강보험료 월 상·하한이 걸렸는지(calcSocialInsurance 와 같음) */
  healthLimit: 'max' | 'min' | null;
  /** 그 해 건강보험료 월 상·하한 고시를 반영했는지(고시 확인 전이면 false) */
  healthLimitKnown: boolean;
  incomeTax: number;
  localTax: number;
  totalDeduction: number;
  monthlyNet: number;
  annualNet: number;
}

export function calcNetSalary(input: NetSalaryInput): NetSalaryResult | null {
  const monthlyGross = input.monthlyGross;
  if (!(monthlyGross > 0)) return null;
  const nonTaxable = Math.min(Math.max(0, input.nonTaxable ?? 0), monthlyGross);
  const monthlyTaxable = monthlyGross - nonTaxable;

  const si = calcSocialInsurance({ monthlyTaxable, rates: input.rates, date: input.date });
  const insurance = si.employee;
  const incomeTax = withholdingIncomeTax({
    monthlyTaxable,
    family: input.family ?? 1,
    children: input.children ?? 0,
    date: input.date,
  });
  const localTax = localIncomeTax(incomeTax);
  const totalDeduction = insurance.total + incomeTax + localTax;
  const monthlyNet = monthlyGross - totalDeduction;
  let annualNet = monthlyNet * 12;
  if (input.year && (input.children ?? 0) > 0) {
    // 달마다 그 달 1일 원천징수로 보고 소득세·지방소득세만 다시 센다(보험료는 기준일 값 그대로)
    let annualTax = 0;
    for (let m = 1; m <= 12; m++) {
      const t = withholdingIncomeTax({
        monthlyTaxable,
        family: input.family ?? 1,
        children: input.children ?? 0,
        date: `${input.year}-${String(m).padStart(2, '0')}-01`,
      });
      annualTax += t + localIncomeTax(t);
    }
    annualNet = (monthlyGross - insurance.total) * 12 - annualTax;
  }
  return {
    monthlyGross,
    monthlyTaxable,
    insurance,
    healthLimit: si.healthLimit,
    healthLimitKnown: si.healthLimits !== null,
    incomeTax,
    localTax,
    totalDeduction,
    monthlyNet,
    annualNet,
  };
}
