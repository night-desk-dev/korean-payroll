import { describe, expect, it } from 'vitest';
import { calcSeverancePay } from '../src/severance-pay';

function ok(input: Parameters<typeof calcSeverancePay>[0]) {
  const r = calcSeverancePay(input);
  if (!r.ok) throw new Error(r.error);
  return r.result;
}

describe('calcSeverancePay', () => {
  it('5년 근속, 월 300만원: 손계산과 일치', () => {
    // 재직일수 2021-01-01 ~ 2026-01-01 = 365×5 + 1(2024 윤년) = 1,826일
    // 산정기간 2025-10-01 ~ 2025-12-31 = 31 + 30 + 31 = 92일
    // 1일 평균임금 = 9,000,000 ÷ 92 = 97,826.086…
    // 퇴직금 = 97,826.086… × 30 × 1,826 ÷ 365
    const r = ok({ startDate: '2021-01-01', endDate: '2026-01-01', last3MonthsWages: 9_000_000 });
    expect(r.serviceDays).toBe(1826);
    expect(r.periodStart).toBe('2025-10-01');
    expect(r.periodEnd).toBe('2025-12-31');
    expect(r.periodDays).toBe(92);
    expect(r.dailyAverageWage).toBeCloseTo(97_826.09, 2);
    expect(r.severancePay).toBeCloseTo((9_000_000 / 92) * 30 * (1826 / 365), 6);
    expect(Math.floor(r.severancePay)).toBe(14_681_953);
  });

  it('정확히 1년(365일) 근속이면 약 30일분 평균임금', () => {
    const r = ok({ startDate: '2025-03-01', endDate: '2026-03-01', last3MonthsWages: 6_000_000 });
    expect(r.eligible).toBe(true);
    expect(r.serviceDays).toBe(365);
    expect(r.periodDays).toBe(90); // 12/1 ~ 2/28
    expect(r.severancePay).toBeCloseTo(2_000_000, 6);
  });

  it('1년에서 하루 모자라면 대상 아님', () => {
    const r = ok({ startDate: '2025-03-01', endDate: '2026-02-28', last3MonthsWages: 6_000_000 });
    expect(r.eligible).toBe(false);
    expect(r.severancePay).toBe(0);
  });

  it('상여금·연차수당은 3/12만 반영', () => {
    const r = ok({
      startDate: '2023-07-01',
      endDate: '2026-07-01',
      last3MonthsWages: 9_000_000,
      annualBonus: 4_000_000,
      annualLeavePay: 800_000,
    });
    expect(r.wageBase).toBe(10_200_000);
    expect(r.periodDays).toBe(91); // 4/1 ~ 6/30
    expect(r.dailyAverageWage).toBeCloseTo(10_200_000 / 91, 6);
  });

  it('통상임금이 평균임금보다 크면 통상임금 적용', () => {
    const r = ok({
      startDate: '2024-01-01',
      endDate: '2026-01-01',
      last3MonthsWages: 6_000_000,
      dailyOrdinaryWage: 80_000,
    });
    expect(r.usedOrdinaryWage).toBe(true);
    expect(r.appliedDailyWage).toBe(80_000);
    expect(r.severancePay).toBeCloseTo((80_000 * 30 * 731) / 365, 6);
  });

  it('말일 퇴직: 5월 31일 − 3개월은 2월 말일로 맞춘다', () => {
    const r = ok({ startDate: '2020-01-01', endDate: '2026-05-31', last3MonthsWages: 9_000_000 });
    expect(r.periodStart).toBe('2026-02-28');
    expect(r.periodEnd).toBe('2026-05-30');
    expect(r.periodDays).toBe(92);
  });

  it('입력 오류', () => {
    expect(calcSeverancePay({ startDate: '2026-13-01', endDate: '2026-12-01', last3MonthsWages: 1 })).toEqual({
      ok: false,
      error: 'invalid-date',
    });
    expect(calcSeverancePay({ startDate: '2026-01-01', endDate: '2025-01-01', last3MonthsWages: 1 })).toEqual({
      ok: false,
      error: 'end-before-start',
    });
    expect(calcSeverancePay({ startDate: '2025-01-01', endDate: '2026-01-01', last3MonthsWages: 0 })).toEqual({
      ok: false,
      error: 'invalid-wage',
    });
  });
});
