import { describe, expect, it } from 'vitest';
import { calcWeeklyHolidayPay } from '../src/weekly-holiday-pay';

describe('calcWeeklyHolidayPay', () => {
  it('시급 10,320원, 주 40시간 → 주휴수당 82,560원', () => {
    const r = calcWeeklyHolidayPay({ hourlyWage: 10_320, weeklyHours: 40 })!;
    expect(r.eligible).toBe(true);
    expect(r.holidayPay).toBe(82_560);
    expect(r.weeklyTotal).toBe(495_360);
    expect(r.monthlyTotal).toBe(2_156_880);
    expect(r.monthlyHolidayPay).toBeCloseTo(359_480, 4); // 2,156,880 × 8/48
  });

  it('주 20시간 → 주휴 4시간, 41,280원', () => {
    const r = calcWeeklyHolidayPay({ hourlyWage: 10_320, weeklyHours: 20 })!;
    expect(r.holidayHours).toBe(4);
    expect(r.holidayPay).toBe(41_280);
  });

  it('주 15시간 → 주휴 3시간, 30,960원', () => {
    const r = calcWeeklyHolidayPay({ hourlyWage: 10_320, weeklyHours: 15 })!;
    expect(r.holidayPay).toBe(30_960);
  });

  it('주 14시간 → 대상 아님', () => {
    const r = calcWeeklyHolidayPay({ hourlyWage: 10_320, weeklyHours: 14 })!;
    expect(r.eligible).toBe(false);
    expect(r.holidayPay).toBe(0);
    expect(r.weeklyTotal).toBe(144_480);
  });

  it('주 40시간 초과 입력도 주휴는 8시간까지', () => {
    const r = calcWeeklyHolidayPay({ hourlyWage: 10_000, weeklyHours: 48 })!;
    expect(r.holidayPay).toBe(80_000);
  });

  it('잘못된 입력은 null', () => {
    expect(calcWeeklyHolidayPay({ hourlyWage: 0, weeklyHours: 40 })).toBeNull();
    expect(calcWeeklyHolidayPay({ hourlyWage: 10_000, weeklyHours: 0 })).toBeNull();
  });
});
