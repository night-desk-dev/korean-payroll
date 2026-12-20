import { clampWeeklyHours, monthlyPaidHours, monthlyPaidHoursExact, weeklyHolidayHours } from './hours.js';

/**
 * 주휴수당 = 주휴시간 × 시급
 * 주휴시간 = (주 소정근로시간 ÷ 40) × 8, 주 15시간 미만은 0.
 * 근거: 근로기준법 제55조 제1항, 제18조 제3항 (common.ts 주석 참고)
 * 상시 5인 미만 사업장에도 적용된다.
 */

export interface WeeklyHolidayPayInput {
  /** 시급(원) */
  hourlyWage: number;
  /** 1주 소정근로시간 */
  weeklyHours: number;
}

export interface WeeklyHolidayPayResult {
  eligible: boolean;
  weeklyHours: number;
  holidayHours: number;
  /** 1주 주휴수당 */
  holidayPay: number;
  /** 1주 근로분 임금(주휴수당 제외) */
  weeklyBasePay: number;
  /** 1주 합계(근로분 + 주휴수당) */
  weeklyTotal: number;
  /** 월 환산 기준시간(반올림한 정수, 계산에 사용) */
  monthlyHours: number;
  /** 최저임금법 시행령 제5조 제1항 제3호 산식 그대로의 월 환산 기준시간(반올림 전) */
  monthlyHoursExact: number;
  /** 월 예상 임금(주휴수당 포함) */
  monthlyTotal: number;
  /** 월 예상 임금 중 주휴수당분 */
  monthlyHolidayPay: number;
}

export function calcWeeklyHolidayPay(input: WeeklyHolidayPayInput): WeeklyHolidayPayResult | null {
  const { hourlyWage } = input;
  if (!(hourlyWage > 0) || !(input.weeklyHours > 0)) return null;

  const weeklyHours = clampWeeklyHours(input.weeklyHours);
  const holidayHours = weeklyHolidayHours(weeklyHours);
  const holidayPay = holidayHours * hourlyWage;
  const weeklyBasePay = weeklyHours * hourlyWage;
  const monthlyHours = monthlyPaidHours(weeklyHours);
  const monthlyTotal = monthlyHours * hourlyWage;
  const share = holidayHours / (weeklyHours + holidayHours);

  return {
    eligible: holidayHours > 0,
    weeklyHours,
    holidayHours,
    holidayPay,
    weeklyBasePay,
    weeklyTotal: weeklyBasePay + holidayPay,
    monthlyHours,
    monthlyHoursExact: monthlyPaidHoursExact(weeklyHours),
    monthlyTotal,
    monthlyHolidayPay: monthlyTotal * share,
  };
}
