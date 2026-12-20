/**
 * 근로시간 환산 공통 로직.
 *
 * - 법정 소정근로시간 한도: 1주 40시간 (근로기준법 제50조)
 *   https://www.law.go.kr/법령/근로기준법/제50조
 * - 유급 주휴일: 1주 소정근로일 개근 시 1일 (근로기준법 제55조 제1항, 시행령 제30조)
 *   https://www.law.go.kr/법령/근로기준법/제55조
 * - 4주 평균 1주 소정근로시간 15시간 미만은 주휴일 적용 제외 (근로기준법 제18조 제3항)
 *   https://www.law.go.kr/법령/근로기준법/제18조
 * - 단시간근로자의 주휴시간은 통상근로자(주 40시간, 주휴 8시간)에 비례 (근로기준법 시행령 별표 2)
 */

export const LEGAL_WEEKLY_HOURS = 40;
export const FULL_HOLIDAY_HOURS = 8;
export const MIN_WEEKLY_HOURS_FOR_HOLIDAY = 15;
/** 월 평균 주 수 = 365 ÷ 7 ÷ 12 ≈ 4.345 */
export const WEEKS_PER_MONTH = 365 / 7 / 12;

/** 부동소수 오차 제거(소수 6자리) */
function tidy(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

/** 주 소정근로시간(법정 한도 40시간으로 제한) */
export function clampWeeklyHours(weeklyHours: number): number {
  if (!Number.isFinite(weeklyHours) || weeklyHours <= 0) return 0;
  return Math.min(weeklyHours, LEGAL_WEEKLY_HOURS);
}

/** 1주 유급 주휴시간. 주 15시간 미만이면 0, 그 외 (주 소정근로시간 ÷ 40) × 8. */
export function weeklyHolidayHours(weeklyHours: number): number {
  const h = clampWeeklyHours(weeklyHours);
  if (h < MIN_WEEKLY_HOURS_FOR_HOLIDAY) return 0;
  return tidy((h / LEGAL_WEEKLY_HOURS) * FULL_HOLIDAY_HOURS);
}

/**
 * 월 환산 기준시간(최저임금 적용기준 시간 수) — 법령 산식 그대로, 반올림 전 값.
 *
 * 최저임금법 시행령 제5조 제1항 제3호: 1개월의 최저임금 적용기준 시간 수 =
 *   (1주 소정근로시간 + 근로기준법 제55조 제1항에 따라 유급으로 처리되는 시간) × 1년 평균 주 수 ÷ 12
 *   https://www.law.go.kr/법령/최저임금법시행령/제5조
 * 1년 평균 주 수는 365 ÷ 7(≈ 52.14주)로 본다. 시행령에는 소수점 처리 규정이 없다(2026-11-12 원문 확인).
 * 예) 주 20시간: (20 + 4) × 365 ÷ 7 ÷ 12 = 104.2857…시간
 */
export function monthlyPaidHoursExact(weeklyHours: number): number {
  const h = clampWeeklyHours(weeklyHours);
  if (h === 0) return 0;
  return tidy((h + weeklyHolidayHours(h)) * WEEKS_PER_MONTH);
}

/**
 * 계산기에 쓰는 월 환산 기준시간: monthlyPaidHoursExact 를 소수점 이하 반올림한 정수.
 *
 * - 주 40시간: 208.57 → 209시간. 「2026년 적용 최저임금 고시」(고용노동부고시 제2025-47호)가
 *   "월 환산 기준시간 수 209시간(주당 유급주휴 8시간 포함)"으로 명시한다.
 * - 그 밖의 시간: 법령에 반올림 규정은 없다. 고용노동부 행정해석(인적자원개발과-6987, 2004. 11. 4.)이
 *   월 환산 최저임금 산정기준시간수는 "소수점 이하는 반올림하여 처리함이 타당"하다고 회신한 관행을 따른다.
 *   https://www.law.go.kr/LSW/cgmExpcInfoR.do?cgmExpcDatSeq=279482 (법제처 국가법령정보센터 "중앙부처 1차 해석")
 *   (오래된 질의회시라 현재 효력은 고용노동부 확인이 필요하다. 화면에는 반올림 전 값을 함께 보여 준다.
 *    이 회시의 예시는 '52주 + 1일분'으로 셈해 (48 × 52 + 8) ÷ 12 = 208.67 → 209시간이고,
 *    여기서는 시행령의 '1년 평균 주 수'를 365 ÷ 7로 셈한다. 주 40시간은 두 방식 모두 209시간이다.)
 * 예) 주 35시간 182.5 → 183, 주 20시간 104.29 → 104, 주 15시간 78.21 → 78, 주 10시간 43.45 → 43
 */
export function monthlyPaidHours(weeklyHours: number): number {
  return Math.round(monthlyPaidHoursExact(weeklyHours));
}

/**
 * 화면 표시용 월 환산 기준시간 설명.
 * 예) 주 40시간 → '209시간 (산식 208.57시간, 최저임금 고시 기준)'
 *     주 20시간 → '104시간 (산식 104.29시간 반올림)'
 */
export function describeMonthlyHours(weeklyHours: number): string {
  const exact = monthlyPaidHoursExact(weeklyHours);
  const rounded = monthlyPaidHours(weeklyHours);
  const exactText = String(Number(exact.toFixed(2)));
  if (clampWeeklyHours(weeklyHours) === LEGAL_WEEKLY_HOURS) return `${rounded}시간 (산식 ${exactText}시간, 최저임금 고시 기준)`;
  if (exact === rounded) return `${rounded}시간`;
  return `${rounded}시간 (산식 ${exactText}시간 반올림)`;
}
