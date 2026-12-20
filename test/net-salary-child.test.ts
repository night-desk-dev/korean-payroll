import { describe, expect, it } from 'vitest';
import { RATES } from '../src/data/rates';
import { calcNetSalary } from '../src/net-salary';
import { localIncomeTax, withholdingIncomeTax } from '../src/income-tax';

/**
 * 연 실수령액의 자녀 공제 적용 시기.
 * 소득세법 시행령 부칙 <대통령령 제36129호, 2026. 2. 27.> 제15조: 별표 2 개정규정은 2026. 3. 1. 이후 원천징수분부터.
 */
const rates = RATES[2026]!.socialInsurance;
const base = { monthlyGross: 3_330_000, nonTaxable: 200_000, rates, date: '2026-11-15' };
const taxAt = (family: number, children: number, date?: string) => {
  const t = withholdingIncomeTax({ monthlyTaxable: 3_130_000, family, children, date });
  return t + localIncomeTax(t);
};

describe('연 실수령액: 2026년 1~2월 원천징수분은 개정 전 자녀 공제액', () => {
  it('자녀 1명: 월 × 12 보다 1~2월 두 달의 세액 차이만큼 적다(약 1만 8천원)', () => {
    const r = calcNetSalary({ ...base, family: 3, children: 1, year: 2026 })!;
    const diff = 2 * (taxAt(3, 1, '2026-02-01') - taxAt(3, 1));
    expect(diff).toBe(2 * (23_400 + 2_340 - 15_070 - 1_500));
    expect(diff).toBe(18_340);
    expect(r.annualNet).toBe(r.monthlyNet * 12 - diff);
  });
  it('자녀 2명: 3월 이후 세액이 0원으로 깎이는 구간도 1~2월 세액은 남는다', () => {
    const r = calcNetSalary({ ...base, family: 4, children: 2, year: 2026 })!;
    expect(r.incomeTax).toBe(0);
    expect(r.annualNet).toBe(r.monthlyNet * 12 - 2 * (1_490 + 140));
  });
  it('세액이 깎이지 않는 구간의 자녀 2명은 약 3만 7천원', () => {
    const r = calcNetSalary({ ...base, monthlyGross: 5_200_000, family: 4, children: 2, year: 2026 })!;
    const diff = r.monthlyNet * 12 - r.annualNet;
    expect(diff).toBeGreaterThanOrEqual(2 * (45_830 - 29_160));
    expect(diff).toBeLessThanOrEqual(2 * (45_830 - 29_160) * 1.1 + 20);
  });
  it('자녀가 없거나 연도를 주지 않거나 2027년이면 월 × 12 그대로', () => {
    expect(calcNetSalary({ ...base, family: 3, children: 0, year: 2026 })!.annualNet).toBe(calcNetSalary({ ...base, family: 3 })!.monthlyNet * 12);
    const noYear = calcNetSalary({ ...base, family: 3, children: 1 })!;
    expect(noYear.annualNet).toBe(noYear.monthlyNet * 12);
    const y27 = calcNetSalary({ ...base, rates: RATES[2027]!.socialInsurance, date: undefined, family: 3, children: 1, year: 2027 })!;
    expect(y27.annualNet).toBe(y27.monthlyNet * 12);
  });
  it('기준일이 2026년 2월이면 월 금액도 개정 전 자녀 공제액', () => {
    const feb = calcNetSalary({ ...base, date: '2026-02-25', family: 3, children: 1 })!;
    expect(feb.incomeTax).toBe(23_400);
    expect(calcNetSalary({ ...base, date: '2026-03-01', family: 3, children: 1 })!.incomeTax).toBe(15_070);
  });
});
