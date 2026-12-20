import { describe, expect, it } from 'vitest';
import { describeMonthlyHours, monthlyPaidHours, monthlyPaidHoursExact, weeklyHolidayHours } from '../src/hours';

describe('weeklyHolidayHours', () => {
  it('주 40시간이면 8시간', () => expect(weeklyHolidayHours(40)).toBe(8));
  it('단시간근로자는 비례: 주 20시간 → 4시간', () => expect(weeklyHolidayHours(20)).toBe(4));
  it('주 15시간은 대상(3시간)', () => expect(weeklyHolidayHours(15)).toBe(3));
  it('주 15시간 미만은 0', () => {
    expect(weeklyHolidayHours(14.5)).toBe(0);
    expect(weeklyHolidayHours(0)).toBe(0);
  });
  it('40시간 초과는 40시간으로 본다', () => expect(weeklyHolidayHours(52)).toBe(8));
});

describe('monthlyPaidHoursExact (최저임금법 시행령 제5조 제1항 제3호 산식, 반올림 전)', () => {
  it('주 40시간 → 208.571429시간', () => expect(monthlyPaidHoursExact(40)).toBeCloseTo(208.571429, 6));
  it('주 20시간 → (20 + 4) × 365 ÷ 7 ÷ 12 = 104.285714시간', () => expect(monthlyPaidHoursExact(20)).toBeCloseTo(104.285714, 6));
  it('주 35시간 → 정확히 182.5시간', () => expect(monthlyPaidHoursExact(35)).toBe(182.5));
  it('주 15시간 → 78.214286시간', () => expect(monthlyPaidHoursExact(15)).toBeCloseTo(78.214286, 6));
  it('주 10시간(주휴 없음) → 43.452381시간', () => expect(monthlyPaidHoursExact(10)).toBeCloseTo(43.452381, 6));
  it('0 이하·숫자 아님 → 0', () => {
    expect(monthlyPaidHoursExact(0)).toBe(0);
    expect(monthlyPaidHoursExact(Number.NaN)).toBe(0);
  });
});

describe('monthlyPaidHours (소수점 이하 반올림: 고시 209시간·고용노동부 행정해석)', () => {
  it('주 40시간 → 209시간 (2026년 적용 최저임금 고시의 월 환산 기준시간 수)', () => expect(monthlyPaidHours(40)).toBe(209));
  it('40시간 초과는 40시간으로 보아 209시간', () => expect(monthlyPaidHours(52)).toBe(209));
  it('주 35시간 182.5 → 183시간 (0.5는 올림)', () => expect(monthlyPaidHours(35)).toBe(183));
  it('주 20시간 104.29 → 104시간 (예전 올림 방식의 105시간이 아님)', () => expect(monthlyPaidHours(20)).toBe(104));
  it('주 15시간 78.21 → 78시간', () => expect(monthlyPaidHours(15)).toBe(78));
  it('주 10시간(주휴 없음) 43.45 → 43시간', () => expect(monthlyPaidHours(10)).toBe(43));
  it('반올림 차이는 언제나 0.5시간 이내', () => {
    for (let h = 0.5; h <= 40; h += 0.5) {
      expect(Math.abs(monthlyPaidHours(h) - monthlyPaidHoursExact(h))).toBeLessThanOrEqual(0.5);
    }
  });
});

describe('describeMonthlyHours', () => {
  it('주 40시간은 고시 기준임을 밝힌다', () => expect(describeMonthlyHours(40)).toBe('209시간 (산식 208.57시간, 최저임금 고시 기준)'));
  it('반올림한 경우 반올림 전 값을 함께 보인다', () => expect(describeMonthlyHours(20)).toBe('104시간 (산식 104.29시간 반올림)'));
  it('주 35시간', () => expect(describeMonthlyHours(35)).toBe('183시간 (산식 182.5시간 반올림)'));
});
