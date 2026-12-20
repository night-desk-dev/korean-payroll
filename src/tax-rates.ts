/**
 * 종합소득 기본세율 (소득세법 제55조 제1항)
 * https://www.law.go.kr/법령/소득세법/제55조  확인: 2026-11-12 법령 원문(표)
 * 각 구간: 과세표준이 upTo 이하이면 base + (과세표준 − over) × rate
 */
export const TAX_BRACKETS: readonly { over: number; upTo: number; base: number; rate: number }[] = [
  { over: 0, upTo: 14_000_000, base: 0, rate: 0.06 },
  { over: 14_000_000, upTo: 50_000_000, base: 840_000, rate: 0.15 },
  { over: 50_000_000, upTo: 88_000_000, base: 6_240_000, rate: 0.24 },
  { over: 88_000_000, upTo: 150_000_000, base: 15_360_000, rate: 0.35 },
  { over: 150_000_000, upTo: 300_000_000, base: 37_060_000, rate: 0.38 },
  { over: 300_000_000, upTo: 500_000_000, base: 94_060_000, rate: 0.4 },
  { over: 500_000_000, upTo: 1_000_000_000, base: 174_060_000, rate: 0.42 },
  { over: 1_000_000_000, upTo: Infinity, base: 384_060_000, rate: 0.45 },
];

/** 과세표준에 기본세율을 적용한 산출세액 */
export function basicTax(taxBase: number): number {
  if (!(taxBase > 0)) return 0;
  const b = TAX_BRACKETS.find((x) => taxBase <= x.upTo)!;
  return b.base + (taxBase - b.over) * b.rate;
}
