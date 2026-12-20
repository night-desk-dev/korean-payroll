import { floor10 } from './round.js';

/**
 * 사업소득(인적용역) 3.3% 원천징수.
 * 근거: 소득세법 제129조 제1항 제3호(원천징수세율 3%)  https://www.law.go.kr/법령/소득세법/제129조
 *       지방세법 제103조의13(지방소득세 = 소득세의 10%)
 * 세액은 각각 10원 미만을 버린다.
 */


export interface FreelancerResult {
  gross: number;
  incomeTax: number;
  localTax: number;
  totalTax: number;
  net: number;
}

/** 계약 금액(세전) → 실수령액 */
export function freelancerFromGross(gross: number): FreelancerResult | null {
  if (!(gross > 0)) return null;
  const incomeTax = floor10(gross * 0.03);
  const localTax = floor10(incomeTax * 0.1);
  const totalTax = incomeTax + localTax;
  return { gross, incomeTax, localTax, totalTax, net: gross - totalTax };
}

/** 받고 싶은 실수령액 → 필요한 계약 금액(세전). 실수령액이 목표 이상이 되는 가장 작은 금액 */
export function freelancerFromNet(net: number): FreelancerResult | null {
  if (!(net > 0)) return null;
  let gross = Math.max(1, Math.floor(net / 0.967) - 40);
  while (freelancerFromGross(gross)!.net < net) gross++;
  return freelancerFromGross(gross);
}
