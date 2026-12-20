import { addMonths, parseDate } from './date.js';
import { floor10 } from './round.js';
import { basicTax } from './tax-rates.js';

/**
 * 퇴직소득세.
 * 근거: 소득세법 제48조(퇴직소득공제), 제55조 제2항(퇴직소득 산출세액)
 *       https://www.law.go.kr/법령/소득세법/제48조  확인: 2026-11-12 법령 원문(표 포함)
 *
 * 1) 근속연수공제를 뺀다
 * 2) 환산급여 = (퇴직소득금액 − 근속연수공제) × 12 ÷ 근속연수
 * 3) 환산급여공제를 뺀 금액이 과세표준
 * 4) 산출세액 = 과세표준에 기본세율 적용 ÷ 12 × 근속연수
 * 지방소득세는 소득세의 10%. 세액은 10원 미만을 버린다.
 */

/** 근속연수: 입사일부터 퇴직일까지의 연수, 1년 미만의 기간은 1년으로 본다 (제48조 제1항) */
export function serviceYears(startDate: string, endDate: string): number | null {
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  if (!start || !end || end.getTime() <= start.getTime()) return null;
  let years = 0;
  while (addMonths(start, (years + 1) * 12).getTime() <= end.getTime()) years++;
  const exact = addMonths(start, years * 12).getTime() === end.getTime();
  return Math.max(1, exact ? years : years + 1);
}

/** 근속연수공제 (제48조 제1항 제1호) */
export function serviceYearDeduction(years: number): number {
  if (years <= 5) return 1_000_000 * years;
  if (years <= 10) return 5_000_000 + 2_000_000 * (years - 5);
  if (years <= 20) return 15_000_000 + 2_500_000 * (years - 10);
  return 40_000_000 + 3_000_000 * (years - 20);
}

/** 환산급여공제 (제48조 제1항 제2호) */
export function convertedPayDeduction(convertedPay: number): number {
  const x = convertedPay;
  if (x <= 8_000_000) return x;
  if (x <= 70_000_000) return 8_000_000 + (x - 8_000_000) * 0.6;
  if (x <= 100_000_000) return 45_200_000 + (x - 70_000_000) * 0.55;
  if (x <= 300_000_000) return 61_700_000 + (x - 100_000_000) * 0.45;
  return 151_700_000 + (x - 300_000_000) * 0.35;
}

export interface RetirementTaxResult {
  years: number;
  serviceDeduction: number;
  convertedPay: number;
  convertedDeduction: number;
  taxBase: number;
  incomeTax: number;
  localTax: number;
  totalTax: number;
  /** 세금을 뺀 퇴직금 */
  netPay: number;
}

export function calcRetirementTax(retirementPay: number, years: number): RetirementTaxResult | null {
  if (!(retirementPay > 0) || !(years >= 1)) return null;
  const n = Math.floor(years);
  // 퇴직소득금액이 공제액보다 적으면 그 금액까지만 공제 (제48조 제2항)
  const serviceDeduction = Math.min(retirementPay, serviceYearDeduction(n));
  const convertedPay = ((retirementPay - serviceDeduction) * 12) / n;
  const convertedDeduction = convertedPayDeduction(convertedPay);
  const taxBase = Math.max(0, convertedPay - convertedDeduction);
  const incomeTax = floor10((basicTax(taxBase) / 12) * n);
  const localTax = floor10(incomeTax * 0.1);
  const totalTax = incomeTax + localTax;
  return { years: n, serviceDeduction, convertedPay, convertedDeduction, taxBase, incomeTax, localTax, totalTax, netPay: retirementPay - totalTax };
}
