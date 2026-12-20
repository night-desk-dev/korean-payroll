import { describe, expect, it } from 'vitest';
import { childCredit, localIncomeTax, withholdingIncomeTax } from '../src/income-tax';
import { TAX_TABLE_ROWS } from '../src/data/tax-table-2026';

const tax = (monthlyTaxable: number, family = 1, children = 0) =>
  withholdingIncomeTax({ monthlyTaxable, family, children });

describe('간이세액표 데이터 무결성', () => {
  it('770천원부터 10,000천원까지 646개 구간이 빈틈없이 이어진다', () => {
    expect(TAX_TABLE_ROWS).toHaveLength(646);
    expect(TAX_TABLE_ROWS[0]![0]).toBe(770);
    expect(TAX_TABLE_ROWS[645]![1]).toBe(10000);
    for (let i = 1; i < TAX_TABLE_ROWS.length; i++) expect(TAX_TABLE_ROWS[i]![0]).toBe(TAX_TABLE_ROWS[i - 1]![1]);
  });
  it('모든 행은 13개 값이고, 가족 수가 늘면 세액이 늘지 않는다', () => {
    for (const r of TAX_TABLE_ROWS) {
      expect(r).toHaveLength(13);
      for (let c = 3; c < 13; c++) expect(r[c]!).toBeLessThanOrEqual(r[c - 1]!);
    }
  });
  it('급여가 오르면 세액이 줄지 않는다(가족 1명 기준)', () => {
    for (let i = 1; i < TAX_TABLE_ROWS.length; i++) expect(TAX_TABLE_ROWS[i]![2]!).toBeGreaterThanOrEqual(TAX_TABLE_ROWS[i - 1]![2]!);
  });
});

describe('별표 2 원문 값 대조', () => {
  // 원문 PDF에서 직접 읽은 행
  it('2,000천원 구간', () => {
    expect(tax(2_000_000, 1)).toBe(19_520);
    expect(tax(2_009_999, 2)).toBe(14_750);
    expect(tax(2_000_000, 4)).toBe(3_220);
    expect(tax(2_000_000, 5)).toBe(0);
  });
  it('3,000천원 구간', () => {
    expect(tax(3_000_000, 1)).toBe(74_350);
    expect(tax(3_000_000, 3)).toBe(31_940);
  });
  it('5,000천원 구간', () => {
    expect(tax(5_000_000, 1)).toBe(335_470);
    expect(tax(5_019_999, 4)).toBe(219_100);
  });
  it('7,000천원, 9,980천원 구간', () => {
    expect(tax(7_000_000, 2)).toBe(684_290);
    expect(tax(9_990_000, 1)).toBe(1_503_990);
    expect(tax(9_999_999, 11)).toBe(958_650);
  });
  it('770천원 미만은 0원', () => {
    expect(tax(769_999, 1)).toBe(0);
    expect(tax(0, 1)).toBe(0);
  });
});

describe('10,000천원 이상', () => {
  it('정확히 10,000천원', () => {
    expect(tax(10_000_000, 1)).toBe(1_507_400);
    expect(tax(10_000_000, 11)).toBe(960_840);
  });
  it('12,000천원: 1,507,400 + 25,000 + 2,000,000 × 98% × 35%', () => {
    expect(tax(12_000_000, 1)).toBe(1_507_400 + 25_000 + 686_000);
  });
  it('20,000천원: + 1,397,000 + 6,000,000 × 98% × 38%', () => {
    expect(tax(20_000_000, 1)).toBe(1_507_400 + 1_397_000 + 2_234_400);
  });
  it('40,000천원: + 7,394,600 + 10,000,000 × 40%', () => {
    expect(tax(40_000_000, 2)).toBe(1_431_570 + 7_394_600 + 4_000_000);
  });
  it('구간 경계가 이어진다: 14,000천원에서 두 식의 값이 같다', () => {
    // 25,000 + 4,000,000 × 0.98 × 0.35 = 1,397,000
    expect(tax(14_000_000, 1)).toBe(1_507_400 + 1_397_000);
  });
});

describe('가족·자녀', () => {
  it('11명 초과: 11명 세액 − (10명 − 11명) × 초과 인원', () => {
    // 5,000천원: 10명 106,600 / 11명 87,850 → 12명 = 87,850 − 18,750
    expect(tax(5_000_000, 12)).toBe(69_100);
    expect(tax(5_000_000, 20)).toBe(0);
  });
  it('8~20세 자녀 공제액', () => {
    expect(childCredit(0)).toBe(0);
    expect(childCredit(1)).toBe(20_830);
    expect(childCredit(2)).toBe(45_830);
    expect(childCredit(3)).toBe(79_160);
    expect(childCredit(4)).toBe(112_490);
  });
  it('원천징수일 2026. 3. 1. 전이면 개정 전 자녀 공제액 (소득세법 시행령 부칙 <대통령령 제36129호> 제15조)', () => {
    expect(childCredit(1, '2026-02-28')).toBe(12_500);
    expect(childCredit(2, '2026-02-28')).toBe(29_160);
    expect(childCredit(3, '2026-02-28')).toBe(54_160);
    expect(childCredit(4, '2026-01-01')).toBe(79_160);
    // 경계: 3월 1일부터 현행
    expect(childCredit(1, '2026-03-01')).toBe(20_830);
    expect(childCredit(2, '2026-03-01')).toBe(45_830);
    expect(childCredit(3, '2027-01-25')).toBe(79_160);
    expect(childCredit(0, '2026-01-10')).toBe(0);
  });
  it('별표 2 월급여 3,120~3,140천원 행(가족 3명 35,900원, 4명 30,650원)에 원천징수 시기별 자녀 공제', () => {
    const at = (family: number, children: number, date?: string) => withholdingIncomeTax({ monthlyTaxable: 3_130_000, family, children, date });
    expect(at(3, 1)).toBe(15_070);
    expect(at(3, 1, '2026-03-01')).toBe(15_070);
    expect(at(3, 1, '2026-02-28')).toBe(23_400);
    expect(at(4, 2)).toBe(0);
    expect(at(4, 2, '2026-02-28')).toBe(1_490);
  });
  it('자녀 공제 후 음수면 0원', () => {
    expect(tax(5_000_000, 3, 1)).toBe(237_850 - 20_830);
    expect(tax(2_000_000, 3, 2)).toBe(0);
  });
});

describe('지방소득세', () => {
  it('소득세의 10%, 10원 미만 버림', () => {
    expect(localIncomeTax(74_350)).toBe(7_430);
    expect(localIncomeTax(0)).toBe(0);
  });
});
