import { describe, expect, it } from 'vitest';
import { calcSocialInsurance, pensionLimitsFor } from '../src/social-insurance';
import { calcNetSalary } from '../src/net-salary';
import { RATES } from '../src/data/rates';

const r26 = RATES[2026]!.socialInsurance;
const r27 = RATES[2027]!.socialInsurance;

describe('calcSocialInsurance (2026)', () => {
  it('월 300만원: 손계산과 일치', () => {
    const { employee, employer, pensionBase } = calcSocialInsurance({ monthlyTaxable: 3_000_000, rates: r26, date: '2026-11-12' });
    expect(pensionBase).toBe(3_000_000);
    expect(employee.pension).toBe(142_500); // 3,000,000 × 4.75%
    expect(employee.health).toBe(107_850); // 3,000,000 × 7.19% ÷ 2
    expect(employee.longTermCare).toBe(14_170); // 합계 215,700 × 0.1314 = 28,342.98 → 28,340 → ÷ 2 = 14,170
    expect(employee.employment).toBe(27_000); // 3,000,000 × 0.9%
    expect(employee.total).toBe(291_520);
    expect(employer.employment).toBe(34_500); // (0.9% + 0.25%)
    expect(employer.total).toBe(142_500 + 107_850 + 14_170 + 34_500);
  });

  it('장기요양: 건강보험료 합계 × 0.1314 → 절반 (월 170만원 → 122,230 × 0.1314 = 16,061.02 → 16,060 → 8,030)', () => {
    const r = calcSocialInsurance({ monthlyTaxable: 1_700_000, rates: RATES[2026]!.socialInsurance });
    expect(r.employee.health).toBe(61_110);
    expect(r.employee.longTermCare).toBe(8_030);
    expect(r.employer.longTermCare).toBe(8_030);
  });
  it('국민연금 상한: 2026년 7월 전후로 637만원 → 659만원', () => {
    const before = calcSocialInsurance({ monthlyTaxable: 10_000_000, rates: r26, date: '2026-06-30' });
    const after = calcSocialInsurance({ monthlyTaxable: 10_000_000, rates: r26, date: '2026-07-01' });
    expect(before.pensionBase).toBe(6_370_000);
    expect(before.employee.pension).toBe(302_570); // 6,370,000 × 4.75% = 302,575
    expect(after.pensionBase).toBe(6_590_000);
    expect(after.employee.pension).toBe(313_020); // 6,590,000 × 4.75% = 313,025
  });

  it('국민연금 하한과 1,000원 미만 버림', () => {
    expect(calcSocialInsurance({ monthlyTaxable: 300_000, rates: r26, date: '2026-11-01' }).pensionBase).toBe(410_000);
    expect(calcSocialInsurance({ monthlyTaxable: 2_345_678, rates: r26 }).pensionBase).toBe(2_345_000);
  });

  it('날짜를 주지 않으면 가장 최근 구간', () => {
    expect(pensionLimitsFor(r26).max).toBe(6_590_000);
  });

  it('사업장 규모에 따라 사용자 고용보험료가 달라진다', () => {
    const big = calcSocialInsurance({ monthlyTaxable: 3_000_000, rates: r26, stabilityId: 'over1000' });
    expect(big.employer.employment).toBe(52_500); // (0.9% + 0.85%)
    expect(big.employee.employment).toBe(27_000);
  });

  it('부동소수 오차로 10원이 빠지지 않는다 (3,000,000 × 0.009 = 26999.99…)', () => {
    for (const pay of [1_000_000, 2_000_000, 3_000_000, 4_000_000, 7_000_000]) {
      expect(calcSocialInsurance({ monthlyTaxable: pay, rates: r26 }).employee.employment).toBe(pay * 9 / 1000);
    }
  });

  it('사업주 고용보험은 실업급여분과 고용안정·직능분을 따로 10원 미만 버린 뒤 더한다(징수법 제13조 제4항)', () => {
    // 1,000,900 × 0.9% = 9,008.1 → 9,000 / × 0.25% = 2,502.25 → 2,500 → 11,500 (합친 1.15%로 한 번에 버리면 11,510)
    const r = calcSocialInsurance({ monthlyTaxable: 1_000_900, rates: r26 });
    expect(r.employer.employment).toBe(11_500);
    expect(r.employee.employment).toBe(9_000);
  });

  it('보수 0원', () => {
    expect(calcSocialInsurance({ monthlyTaxable: 0, rates: r26 }).employee.total).toBe(0);
  });
});

describe('2027년 요율', () => {
  it('국민연금 5.0%', () => {
    expect(calcSocialInsurance({ monthlyTaxable: 3_000_000, rates: r27 }).employee.pension).toBe(150_000);
  });
});

describe('calcNetSalary', () => {
  it('월 300만원, 비과세 없음, 가족 1명 (2026)', () => {
    const r = calcNetSalary({ monthlyGross: 3_000_000, rates: r26, date: '2026-11-12' })!;
    expect(r.incomeTax).toBe(74_350);
    expect(r.localTax).toBe(7_430);
    expect(r.totalDeduction).toBe(291_520 + 74_350 + 7_430);
    expect(r.monthlyNet).toBe(2_626_700);
    expect(r.annualNet).toBe(2_626_700 * 12);
  });

  it('비과세 20만원은 보험료·세금 계산에서 빠지고 실수령액에는 들어간다', () => {
    const r = calcNetSalary({ monthlyGross: 3_200_000, nonTaxable: 200_000, rates: r26, date: '2026-11-12' })!;
    expect(r.monthlyTaxable).toBe(3_000_000);
    expect(r.monthlyNet).toBe(2_826_700);
  });

  it('가족·자녀가 있으면 소득세가 준다', () => {
    const a = calcNetSalary({ monthlyGross: 5_000_000, rates: r26 })!;
    const b = calcNetSalary({ monthlyGross: 5_000_000, family: 4, children: 2, rates: r26 })!;
    expect(a.incomeTax).toBe(335_470);
    expect(b.incomeTax).toBe(219_100 - 45_830);
    expect(b.monthlyNet).toBeGreaterThan(a.monthlyNet);
  });

  it('잘못된 입력', () => {
    expect(calcNetSalary({ monthlyGross: 0, rates: r26 })).toBeNull();
  });
});
