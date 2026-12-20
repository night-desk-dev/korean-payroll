import { describe, expect, it } from 'vitest';
import { calcOvertimePay } from '../src/overtime';
import { freelancerFromGross, freelancerFromNet } from '../src/freelancer';

describe('연장·야간·휴일수당', () => {
  it('시급 1만원, 연장 10시간 → 15만원', () => {
    const r = calcOvertimePay({ hourlyWage: 10_000, overtimeHours: 10 })!;
    expect(r.overtimePay).toBe(150_000);
    expect(r.premiumTotal).toBe(50_000);
  });
  it('연장 4시간 중 2시간이 야간: 4 × 1.5 + 2 × 0.5 = 7시간분', () => {
    const r = calcOvertimePay({ hourlyWage: 10_000, overtimeHours: 4, nightHours: 2 })!;
    expect(r.total).toBe(70_000);
  });
  it('휴일 10시간: 8시간 × 1.5 + 2시간 × 2.0 = 16시간분', () => {
    const r = calcOvertimePay({ hourlyWage: 10_000, holidayHours: 8, holidayOverHours: 2 })!;
    expect(r.total).toBe(160_000);
  });
  it('5인 미만 사업장은 가산 없음', () => {
    const r = calcOvertimePay({ hourlyWage: 10_000, overtimeHours: 4, nightHours: 2, holidayHours: 8, fiveOrMore: false })!;
    expect(r.total).toBe(120_000);
    expect(r.premiumTotal).toBe(0);
  });
  it('잘못된 입력', () => expect(calcOvertimePay({ hourlyWage: 0, overtimeHours: 1 })).toBeNull());
});

describe('3.3% 프리랜서', () => {
  it('100만원 → 소득세 3만원, 지방소득세 3천원, 실수령 967,000원', () => {
    expect(freelancerFromGross(1_000_000)).toEqual({ gross: 1_000_000, incomeTax: 30_000, localTax: 3_000, totalTax: 33_000, net: 967_000 });
  });
  it('세액은 10원 미만 버림: 123,456원 → 3,700원 + 370원', () => {
    const r = freelancerFromGross(123_456)!;
    expect(r.incomeTax).toBe(3_700);
    expect(r.localTax).toBe(370);
    expect(r.net).toBe(119_386);
  });
  it('실수령 967,000원을 받는 가장 작은 계약 금액은 999,980원(세액의 10원 미만 버림 때문)', () => {
    // 999,980 × 3% = 29,999.4 → 29,990원, 지방소득세 2,990원 → 실수령 967,000원
    const r = freelancerFromNet(967_000)!;
    expect(r.gross).toBe(999_980);
    expect(r.net).toBe(967_000);
  });
  it('역산 결과는 항상 목표 이상이고, 1원 적은 계약 금액으로는 목표에 못 미친다', () => {
    for (const net of [50_000, 333_333, 1_234_567, 9_999_990]) {
      const r = freelancerFromNet(net)!;
      expect(r.net).toBeGreaterThanOrEqual(net);
      expect(freelancerFromGross(r.gross - 1)!.net).toBeLessThan(net);
    }
  });
  it('잘못된 입력', () => {
    expect(freelancerFromGross(0)).toBeNull();
    expect(freelancerFromNet(-1)).toBeNull();
  });
});
