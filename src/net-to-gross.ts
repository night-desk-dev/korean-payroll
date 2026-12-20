import type { SocialInsurance } from './data/rates.js';
import { calcNetSalary, type NetSalaryResult } from './net-salary.js';

/**
 * 원하는 월 실수령액을 받는 데 필요한 연봉(만원 단위)을 거꾸로 찾는다.
 * 세액표가 구간식이라 연봉이 조금 올라도 실수령액이 잠깐 줄어드는 지점이 있다.
 * 그래서 이분 탐색으로 근처를 찾은 뒤 주변을 훑어 "목표 이상이 되는 가장 낮은 연봉"을 고른다.
 */

export interface NetToGrossOptions {
  nonTaxable?: number;
  family?: number;
  children?: number;
  rates: SocialInsurance;
  date?: string;
}

export interface NetToGrossResult {
  /** 필요한 연봉(만원) */
  annualMan: number;
  /** 그 연봉에서의 월 실수령 내역 */
  result: NetSalaryResult;
}

const SCAN = 40; // 주변 탐색 폭(만원). 세액표 구간 폭(월 2만원 = 연 24만원)보다 넓게 잡는다.

export function annualForNet(targetMonthlyNet: number, opts: NetToGrossOptions): NetToGrossResult | null {
  if (!(targetMonthlyNet > 0)) return null;
  const calc = (man: number) => calcNetSalary({ ...opts, monthlyGross: Math.floor((man * 10_000) / 12) });
  const enough = (man: number) => {
    const r = man > 0 ? calc(man) : null;
    return !!r && r.monthlyNet >= targetMonthlyNet;
  };

  let hi = Math.max(100, Math.ceil((targetMonthlyNet * 12) / 10_000) * 2);
  while (!enough(hi)) {
    hi *= 2;
    if (hi > 100_000_000) return null;
  }
  let lo = 0;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (enough(mid)) hi = mid;
    else lo = mid;
  }
  let best = hi;
  for (let man = hi - 1; man >= Math.max(1, hi - SCAN); man--) {
    if (enough(man)) best = man;
  }
  return { annualMan: best, result: calc(best)! };
}
