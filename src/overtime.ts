/**
 * 연장·야간·휴일근로수당.
 * 근거: 근로기준법 제56조  https://www.law.go.kr/법령/근로기준법/제56조
 * - 연장근로: 통상임금의 50% 이상 가산 (제1항)
 * - 휴일근로: 8시간 이내 50%, 8시간 초과분 100% 가산 (제2항)
 * - 야간근로(오후 10시~오전 6시): 50% 가산 (제3항). 연장·휴일과 겹치면 가산이 더해진다
 * - 상시 5명 미만 사업장에는 가산 규정이 적용되지 않는다 (제11조, 시행령 별표 1)
 *
 * 입력하는 시간은 모두 "실제로 일한 시간"이다.
 * 야간 시간은 연장·휴일 시간과 겹쳐도 되며, 야간분은 가산(50%)만 따로 더한다.
 */

export interface OvertimeInput {
  hourlyWage: number;
  /** 연장근로 시간 */
  overtimeHours?: number;
  /** 야간근로 시간(가산분 계산용) */
  nightHours?: number;
  /** 휴일근로 중 8시간 이내 시간 */
  holidayHours?: number;
  /** 휴일근로 중 8시간 초과 시간 */
  holidayOverHours?: number;
  /** 상시 근로자 5명 이상 사업장 여부 */
  fiveOrMore?: boolean;
}

export interface OvertimeResult {
  overtimePay: number;
  nightPay: number;
  holidayPay: number;
  holidayOverPay: number;
  total: number;
  /** 가산분만의 합계(기본 시급분 제외) */
  premiumTotal: number;
}

export function calcOvertimePay(input: OvertimeInput): OvertimeResult | null {
  const w = input.hourlyWage;
  if (!(w > 0)) return null;
  const h = (x?: number) => Math.max(0, x ?? 0);
  const on = input.fiveOrMore ?? true;

  const ot = h(input.overtimeHours);
  const night = h(input.nightHours);
  const hol = h(input.holidayHours);
  const holOver = h(input.holidayOverHours);

  const overtimePay = ot * w * (on ? 1.5 : 1);
  const nightPay = night * w * (on ? 0.5 : 0);
  const holidayPay = hol * w * (on ? 1.5 : 1);
  const holidayOverPay = holOver * w * (on ? 2 : 1);
  const total = overtimePay + nightPay + holidayPay + holidayOverPay;
  const base = (ot + hol + holOver) * w;
  return { overtimePay, nightPay, holidayPay, holidayOverPay, total, premiumTotal: total - base };
}
