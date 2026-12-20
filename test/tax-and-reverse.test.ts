import { describe, expect, it } from 'vitest';
import { basicTax, TAX_BRACKETS } from '../src/tax-rates';
import { calcRetirementTax, convertedPayDeduction, serviceYearDeduction, serviceYears } from '../src/retirement-tax';
import { annualForNet } from '../src/net-to-gross';
import { calcNetSalary } from '../src/net-salary';
import { RATES } from '../src/data/rates';

const rates = RATES[2026]!.socialInsurance;

describe('기본세율 (소득세법 제55조)', () => {
  it('구간 경계에서 앞뒤 식의 값이 이어진다', () => {
    for (const b of TAX_BRACKETS.slice(1)) expect(basicTax(b.over)).toBeCloseTo(b.base, 6);
  });
  it('원문 표의 값', () => {
    expect(basicTax(14_000_000)).toBe(840_000);
    expect(basicTax(50_000_000)).toBe(6_240_000);
    expect(basicTax(88_000_000)).toBe(15_360_000);
    expect(basicTax(150_000_000)).toBe(37_060_000);
    expect(basicTax(1_000_000_000)).toBe(384_060_000);
    expect(basicTax(30_000_000)).toBe(840_000 + 16_000_000 * 0.15);
    expect(basicTax(0)).toBe(0);
  });
});

describe('퇴직소득세 (소득세법 제48조)', () => {
  it('근속연수: 1년 미만 기간은 1년으로 올린다', () => {
    expect(serviceYears('2021-01-01', '2026-01-01')).toBe(5);
    expect(serviceYears('2021-01-01', '2026-01-02')).toBe(6);
    expect(serviceYears('2025-06-01', '2026-01-01')).toBe(1);
    expect(serviceYears('2026-01-01', '2026-01-01')).toBeNull();
  });
  it('근속연수공제 표', () => {
    expect(serviceYearDeduction(3)).toBe(3_000_000);
    expect(serviceYearDeduction(5)).toBe(5_000_000);
    expect(serviceYearDeduction(8)).toBe(11_000_000);
    expect(serviceYearDeduction(10)).toBe(15_000_000);
    expect(serviceYearDeduction(15)).toBe(27_500_000);
    expect(serviceYearDeduction(20)).toBe(40_000_000);
    expect(serviceYearDeduction(25)).toBe(55_000_000);
  });
  it('환산급여공제 표: 구간 경계가 원문 금액과 같다', () => {
    expect(convertedPayDeduction(5_000_000)).toBe(5_000_000);
    expect(convertedPayDeduction(8_000_000)).toBe(8_000_000);
    expect(convertedPayDeduction(70_000_000)).toBeCloseTo(45_200_000, 6);
    expect(convertedPayDeduction(100_000_000)).toBeCloseTo(61_700_000, 6);
    expect(convertedPayDeduction(300_000_000)).toBeCloseTo(151_700_000, 6);
    expect(convertedPayDeduction(400_000_000)).toBeCloseTo(186_700_000, 6);
  });
  it('퇴직금 14,681,953원, 근속 5년: 손계산과 일치', () => {
    // 근속연수공제 5,000,000 → 환산급여 (9,681,953 × 12 ÷ 5) = 23,236,687.2
    // 환산급여공제 8,000,000 + 15,236,687.2 × 60% = 17,142,012.32 → 과세표준 6,094,674.88
    // 6% = 365,680.49… ÷ 12 × 5 = 152,366.87 → 152,360원, 지방소득세 15,230원
    const r = calcRetirementTax(14_681_953, 5)!;
    expect(r.serviceDeduction).toBe(5_000_000);
    expect(r.convertedPay).toBeCloseTo(23_236_687.2, 4);
    expect(r.taxBase).toBeCloseTo(6_094_674.88, 4);
    expect(r.incomeTax).toBe(152_360);
    expect(r.localTax).toBe(15_230);
    expect(r.netPay).toBe(14_681_953 - 167_590);
  });
  it('퇴직금 1억원, 근속 20년', () => {
    // 공제 4,000만 → 환산급여 6,000만 × 12 ÷ 20 = 3,600만 → 환산급여공제 800만 + 2,800만 × 60% = 2,480만
    // 과세표준 1,120만 × 6% = 672,000 ÷ 12 × 20 = 1,120,000원
    const r = calcRetirementTax(100_000_000, 20)!;
    expect(r.incomeTax).toBe(1_120_000);
    expect(r.localTax).toBe(112_000);
  });
  it('퇴직금이 근속연수공제보다 적으면 세금이 없다', () => {
    const r = calcRetirementTax(2_500_000, 3)!;
    expect(r.serviceDeduction).toBe(2_500_000);
    expect(r.totalTax).toBe(0);
  });
  it('잘못된 입력', () => expect(calcRetirementTax(0, 5)).toBeNull());
});

describe('실수령액 → 연봉 역산', () => {
  it('찾은 연봉의 실수령액은 목표 이상이고, 1만원 낮추면 목표에 못 미친다', () => {
    for (const target of [2_000_000, 2_500_000, 3_000_000, 4_000_000, 5_000_000, 7_000_000]) {
      const r = annualForNet(target, { nonTaxable: 200_000, rates })!;
      expect(r.result.monthlyNet).toBeGreaterThanOrEqual(target);
      const below = calcNetSalary({ monthlyGross: Math.floor(((r.annualMan - 1) * 10_000) / 12), nonTaxable: 200_000, rates })!;
      expect(below.monthlyNet).toBeLessThan(target);
    }
  });
  it('주변 40만원 안에 더 낮은 답이 없다', () => {
    const target = 3_333_000;
    const r = annualForNet(target, { rates })!;
    for (let man = r.annualMan - 40; man < r.annualMan; man++) {
      expect(calcNetSalary({ monthlyGross: Math.floor((man * 10_000) / 12), rates })!.monthlyNet).toBeLessThan(target);
    }
  });
  it('연봉 4,000만원의 실수령액을 넣으면 4,000만원 이하가 나온다', () => {
    const net = calcNetSalary({ monthlyGross: Math.floor(40_000_000 / 12), nonTaxable: 200_000, rates })!.monthlyNet;
    const r = annualForNet(net, { nonTaxable: 200_000, rates })!;
    expect(r.annualMan).toBeLessThanOrEqual(4000);
    expect(r.annualMan).toBeGreaterThan(3960);
  });
  it('잘못된 입력', () => expect(annualForNet(0, { rates })).toBeNull());
});
