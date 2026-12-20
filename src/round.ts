/**
 * 10원 미만 버림. 3,000,000 × 0.009 = 26999.999… 같은 부동소수 오차로
 * 10원이 덜 계산되는 일을 막기 위해 아주 작은 값을 더한 뒤 버린다.
 */
export function floor10(n: number): number {
  return Math.floor((n + 1e-6) / 10) * 10;
}
