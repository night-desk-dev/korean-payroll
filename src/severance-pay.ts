import { addMonths, addDays, diffDays, parseDate, formatDate } from './date.js';

/**
 * 퇴직금 = 1일 평균임금 × 30일 × (재직일수 ÷ 365)
 *
 * - 계속근로기간 1년에 대하여 30일분 이상의 평균임금 (근로자퇴직급여 보장법 제8조 제1항)
 *   https://www.law.go.kr/법령/근로자퇴직급여보장법/제8조
 * - 계속근로기간 1년 미만, 4주 평균 주 15시간 미만은 제외 (같은 법 제4조 제1항)
 *   https://www.law.go.kr/법령/근로자퇴직급여보장법/제4조
 * - 평균임금 = 산정사유 발생일 이전 3개월 임금총액 ÷ 그 기간의 총일수 (근로기준법 제2조 제1항 제6호)
 *   평균임금이 통상임금보다 적으면 통상임금을 평균임금으로 한다 (같은 조 제2항)
 *   https://www.law.go.kr/법령/근로기준법/제2조
 * - 상여금·연차수당은 연간 지급액의 3/12을 3개월 임금총액에 더한다 (고용노동부 행정해석·퇴직금 산정 관행)
 */

export interface SeverancePayInput {
  /** 입사일 'YYYY-MM-DD' */
  startDate: string;
  /** 퇴직일 'YYYY-MM-DD' = 마지막으로 근무한 날의 다음 날 */
  endDate: string;
  /** 퇴직 전 3개월간 임금 총액(세전, 기본급 + 각종 수당) */
  last3MonthsWages: number;
  /** 퇴직 전 1년간 받은 상여금 총액 */
  annualBonus?: number;
  /** 퇴직 전전년도 연차를 쓰지 못해 전년도에 받은 연차수당 */
  annualLeavePay?: number;
  /** 1일 통상임금(알고 있을 때만). 평균임금보다 크면 이 값을 쓴다. */
  dailyOrdinaryWage?: number;
}

export type SeveranceError = 'invalid-date' | 'end-before-start' | 'invalid-wage';

export interface SeverancePayResult {
  /** 재직일수(퇴직일 − 입사일) */
  serviceDays: number;
  /** 계속근로 1년 이상 여부 */
  eligible: boolean;
  /** 평균임금 산정기간 시작일·종료일(포함) */
  periodStart: string;
  periodEnd: string;
  /** 산정기간 총일수(89~92일) */
  periodDays: number;
  /** 산정에 쓰인 임금 합계 = 3개월 임금 + (상여금 + 연차수당) × 3/12 */
  wageBase: number;
  dailyAverageWage: number;
  /** 실제 적용된 1일 임금(평균임금과 통상임금 중 큰 값) */
  appliedDailyWage: number;
  usedOrdinaryWage: boolean;
  /** 퇴직금(세전). 1년 미만이면 0 */
  severancePay: number;
}

export function calcSeverancePay(
  input: SeverancePayInput,
): { ok: true; result: SeverancePayResult } | { ok: false; error: SeveranceError } {
  const start = parseDate(input.startDate);
  const end = parseDate(input.endDate);
  if (!start || !end) return { ok: false, error: 'invalid-date' };

  const serviceDays = diffDays(start, end);
  if (serviceDays <= 0) return { ok: false, error: 'end-before-start' };
  if (!(input.last3MonthsWages > 0)) return { ok: false, error: 'invalid-wage' };

  const bonus = Math.max(0, input.annualBonus ?? 0);
  const leavePay = Math.max(0, input.annualLeavePay ?? 0);
  const ordinary = Math.max(0, input.dailyOrdinaryWage ?? 0);

  // 계속근로 1년: 입사일로부터 1년이 되는 날이 퇴직일(마지막 근무일 다음 날) 이전이어야 한다.
  const eligible = addMonths(start, 12).getTime() <= end.getTime();

  // 산정기간: 퇴직일 이전 3개월. 재직기간이 3개월보다 짧으면 입사일부터.
  let periodStartDate = addMonths(end, -3);
  if (periodStartDate.getTime() < start.getTime()) periodStartDate = start;
  const periodDays = diffDays(periodStartDate, end);

  const wageBase = input.last3MonthsWages + ((bonus + leavePay) * 3) / 12;
  const dailyAverageWage = wageBase / periodDays;
  const usedOrdinaryWage = ordinary > dailyAverageWage;
  const appliedDailyWage = usedOrdinaryWage ? ordinary : dailyAverageWage;

  const severancePay = eligible ? (appliedDailyWage * 30 * serviceDays) / 365 : 0;

  return {
    ok: true,
    result: {
      serviceDays,
      eligible,
      periodStart: formatDate(periodStartDate),
      periodEnd: formatDate(addDays(end, -1)),
      periodDays,
      wageBase,
      dailyAverageWage,
      appliedDailyWage,
      usedOrdinaryWage,
      severancePay,
    },
  };
}
