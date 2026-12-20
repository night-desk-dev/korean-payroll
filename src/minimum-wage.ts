import { LEGAL_WEEKLY_HOURS, clampWeeklyHours, monthlyPaidHours, monthlyPaidHoursExact, weeklyHolidayHours } from './hours.js';

/**
 * 최저임금 환산·충족 여부.
 *
 * - 최저임금액은 시간급으로 정하고, 월 환산액을 병기한다 (최저임금법 제5조, 각 연도 고시)
 *   https://www.law.go.kr/법령/최저임금법/제5조
 * - 수습 3개월 이내 10% 감액: 1년 이상 근로계약 + 단순노무업무 제외 (최저임금법 제5조 제2항, 시행령 제3조)
 */

export type WageType = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'annual';

export interface WageConversionInput {
  type: WageType;
  /** 입력 금액(세전, 원) */
  amount: number;
  /** 1일 소정근로시간 */
  dailyHours: number;
  /** 1주 소정근로일수 */
  daysPerWeek: number;
  /** 적용 연도의 최저 시간급 */
  minimumHourly: number;
  /** 수습 감액(90%) 적용 여부 */
  probation?: boolean;
}

export interface WageConversionResult {
  weeklyHours: number;
  holidayHours: number;
  /** 월 환산 기준시간(반올림한 정수, 계산에 사용) */
  monthlyHours: number;
  /** 최저임금법 시행령 제5조 제1항 제3호 산식 그대로의 월 환산 기준시간(반올림 전) */
  monthlyHoursExact: number;
  hourly: number;
  daily: number;
  weekly: number;
  monthly: number;
  annual: number;
  /** 비교 기준이 된 최저 시간급(수습 감액 반영) */
  appliedMinimumHourly: number;
  meetsMinimum: boolean;
  /** 최저임금 대비 시간당 부족액(충족 시 0) */
  hourlyShortfall: number;
  /** 최저임금 기준 월 부족액(충족 시 0) */
  monthlyShortfall: number;
  /**
   * 월급·연봉을 반올림 전 시간(monthlyHoursExact)으로 나눴을 때 충족 판정이 달라지는지.
   * 주 40시간은 고시가 209시간을 명시하므로 해당 없음(false).
   */
  roundingSensitive: boolean;
}

export const PROBATION_RATE = 0.9;

/**
 * 환산 기준
 * - 일급: 주휴수당을 포함하지 않은 1일 근로 대가로 본다 → 시급 = 일급 ÷ 1일 근로시간
 * - 주급: 주휴수당 포함 → 시급 = 주급 ÷ (주 소정근로시간 + 주휴시간)
 * - 월급·연봉: 주휴수당 포함 → 시급 = 월급 ÷ 월 환산 기준시간
 *   (월 환산 기준시간은 최저임금법 시행령 제5조 제1항 제3호 산식을 반올림한 정수. common.ts 주석 참고)
 */
export function convertWage(input: WageConversionInput): WageConversionResult | null {
  const { type, amount, dailyHours, daysPerWeek, minimumHourly, probation = false } = input;
  if (!(amount > 0) || !(dailyHours > 0) || !(daysPerWeek > 0)) return null;

  const weeklyHours = clampWeeklyHours(dailyHours * daysPerWeek);
  const holidayHours = weeklyHolidayHours(weeklyHours);
  const monthlyHours = monthlyPaidHours(weeklyHours);
  const monthlyHoursExact = monthlyPaidHoursExact(weeklyHours);
  const weeklyPaidHours = weeklyHours + holidayHours;

  let hourly: number;
  switch (type) {
    case 'hourly':
      hourly = amount;
      break;
    case 'daily':
      hourly = amount / dailyHours;
      break;
    case 'weekly':
      hourly = amount / weeklyPaidHours;
      break;
    case 'monthly':
      hourly = amount / monthlyHours;
      break;
    case 'annual':
      hourly = amount / 12 / monthlyHours;
      break;
  }

  const appliedMinimumHourly = probation ? minimumHourly * PROBATION_RATE : minimumHourly;
  // 원 미만 오차로 인한 오판 방지
  const meetsMinimum = hourly + 1e-6 >= appliedMinimumHourly;
  const hourlyShortfall = meetsMinimum ? 0 : appliedMinimumHourly - hourly;

  let roundingSensitive = false;
  if ((type === 'monthly' || type === 'annual') && weeklyHours !== LEGAL_WEEKLY_HOURS && monthlyHoursExact > 0) {
    const monthlyAmount = type === 'monthly' ? amount : amount / 12;
    const meetsExact = monthlyAmount / monthlyHoursExact + 1e-6 >= appliedMinimumHourly;
    roundingSensitive = meetsExact !== meetsMinimum;
  }

  const monthly = hourly * monthlyHours;
  return {
    weeklyHours,
    holidayHours,
    monthlyHours,
    monthlyHoursExact,
    hourly,
    daily: hourly * dailyHours,
    weekly: hourly * weeklyPaidHours,
    monthly,
    annual: monthly * 12,
    appliedMinimumHourly,
    meetsMinimum,
    hourlyShortfall,
    monthlyShortfall: hourlyShortfall * monthlyHours,
    roundingSensitive,
  };
}
