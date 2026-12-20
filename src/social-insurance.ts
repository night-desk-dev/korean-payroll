import { RATES, carriedValue, type HealthPremiumLimits, type SocialInsurance } from './data/rates.js';
import { floor10 } from './round.js';

/**
 * 4대 사회보험료(월). 산재보험은 업종별 요율이고 전액 사용자 부담이라 계산에서 뺀다.
 *
 * - 국민연금: 기준소득월액(월 소득의 1,000원 미만 버림, 하한·상한 적용) × 요율
 * - 건강보험: 보수월액 × 요율, 근로자·사용자 절반씩
 * - 장기요양: 건강보험료 합계(근로자 + 사용자) × 비율 → 절반씩 (노인장기요양보험법 제9조 제1항·제11조).
 *   비율 = 장기요양보험료율 ÷ 건강보험료율을 소수점 이하 다섯째자리에서 반올림(2026년 0.1314, 보건복지부 2025.11.4. 보도자료 13.14%,
 *   법률 제21690호 2026.11.27. 시행 예정 제9조 제1항). 건강보험 계산기(health-insurance.ts)와 같은 순서다.
 * - 고용보험: 보수 × 실업급여 요율(절반씩) + 보수 × 고용안정·직업능력개발 요율(사용자만), 각각 10원 미만 버림 후 합산
 *   (고용산재보험료징수법 제13조 제4항)
 * - 보험료는 항목별로 10원 미만을 버린다.
 * - 건강보험료 월 상·하한(「월별 건강보험료액의 상한과 하한에 관한 고시」, rates-YYYY.ts healthPremiumLimits)을 적용한다.
 *   건강보험료 계산기(health-insurance.ts calcPayPremium)·사장님 인건비(employer-cost.ts)와 똑같이, 가입자·사용자 합계 보험료액
 *   (보수 × 요율)을 상·하한 안으로 맞춘 뒤 10원 미만을 버리고 절반으로 나눈다. 장기요양보험료는 그 보험료액에서 산정한다.
 *   2026년(보건복지부고시 제2025-222호): 합계 상한 9,183,480원·하한 20,160원 → 월 보수 약 280,390원 미만 또는
 *   약 127,725,730원 초과에서만 결과가 바뀌고, 그 사이에서는 상·하한이 없을 때와 원 단위까지 같다.
 *   그 해 고시를 아직 확인하지 않았으면(healthPremiumLimits 가 null, 2027년) 앞 해 고시 값을 이어 쓰고 화면에 '값 미정'을 적는다
 *   .
 *   상·하한은 input.healthLimits 로 직접 줄 수 있고, 생략하면 rates 가 RATES[연도].socialInsurance 와 같은 객체일 때 그 해 값을 쓴다.
 *   (RATES[연도].socialInsurance 를 그대로 넘기면 그 해 값이 적용된다. 요율만 바꿔 만든 객체에는 적용하지 않는다)
 */


export interface InsuranceParts {
  pension: number;
  health: number;
  longTermCare: number;
  employment: number;
  total: number;
}

export interface SocialInsuranceResult {
  /** 국민연금 기준소득월액 */
  pensionBase: number;
  employee: InsuranceParts;
  employer: InsuranceParts;
  /** 건강보험료 월 상·하한이 적용됐는지('max' 상한, 'min' 하한, null 적용 안 됨 또는 그 해 고시 확인 전) */
  healthLimit: 'max' | 'min' | null;
  /** 계산에 쓴 건강보험료 월 상·하한(그 해 고시 확인 전이면 null) */
  healthLimits: Pick<HealthPremiumLimits, 'payMax' | 'payMin'> | null;
}

export interface SocialInsuranceInput {
  /** 월 보수(비과세 제외, 원) */
  monthlyTaxable: number;
  rates: SocialInsurance;
  /** 기준일 'YYYY-MM-DD' (국민연금 상·하한 구간 선택용). 생략하면 가장 최근 구간 */
  date?: string;
  /** 고용안정·직업능력개발 요율 구분 id. 생략하면 첫 번째(150인 미만) */
  stabilityId?: string;
  /** 건강보험료 월 상·하한(합계). 생략하면 healthLimitsOf(rates), null 이면 적용하지 않는다 */
  healthLimits?: Pick<HealthPremiumLimits, 'payMax' | 'payMin'> | null;
}

const healthLimitsCache = new WeakMap<SocialInsurance, HealthPremiumLimits | null>();

/**
 * rates 가 RATES[연도].socialInsurance 이거나 그것과 값이 모두 같은 복사본({...rates} 등)이면 그 해 건강보험료 월 상·하한.
 * 그 해 고시 확인 전이면 앞 해 고시 값을 이어 쓴다.
 * 요율을 하나라도 바꾼 객체는 어느 해 고시 값인지 알 수 없어 null(상·하한 미적용)이다.
 */
export function healthLimitsOf(rates: SocialInsurance): HealthPremiumLimits | null {
  const carry = (year: number) => carriedValue('healthPremiumLimits', year)?.value ?? null;
  for (const r of Object.values(RATES)) if (r.socialInsurance === rates) return carry(r.year);
  const cached = healthLimitsCache.get(rates);
  if (cached !== undefined) return cached;
  const key = JSON.stringify(rates);
  const hit = Object.values(RATES).find((r) => JSON.stringify(r.socialInsurance) === key);
  const found = hit ? carry(hit.year) : null;
  healthLimitsCache.set(rates, found);
  return found;
}

export function pensionLimitsFor(rates: SocialInsurance, date?: string) {
  const list = rates.pensionIncomeLimits;
  const hit = date ? list.find((l) => l.from <= date && date <= l.to) : undefined;
  return hit ?? list[list.length - 1]!;
}

export function calcSocialInsurance(input: SocialInsuranceInput): SocialInsuranceResult {
  const { rates } = input;
  const pay = Math.max(0, input.monthlyTaxable);
  const zero: InsuranceParts = { pension: 0, health: 0, longTermCare: 0, employment: 0, total: 0 };
  const healthLimits = input.healthLimits === undefined ? healthLimitsOf(rates) : input.healthLimits;
  if (pay === 0) return { pensionBase: 0, employee: zero, employer: zero, healthLimit: null, healthLimits };

  const limits = pensionLimitsFor(rates, input.date);
  const pensionBase = Math.min(Math.max(Math.floor(pay / 1000) * 1000, limits.min), limits.max);
  const pension = floor10(pensionBase * rates.pensionRate);
  // 건강보험료 = 가입자·사용자 합계 보험료액을 월 상·하한 안으로 맞춘 뒤 10원 미만 버림(calcPayPremium 과 같은 순서)
  const rawHealth = pay * rates.healthRate;
  const healthLimit = !healthLimits ? null : rawHealth > healthLimits.payMax ? 'max' : rawHealth < healthLimits.payMin ? 'min' : null;
  const healthTotal = floor10(healthLimits ? Math.min(Math.max(rawHealth, healthLimits.payMin), healthLimits.payMax) : rawHealth);
  const health = floor10(healthTotal / 2);
  const ratio = ltcRatioOf(rates.longTermCareRate, rates.healthRate);
  // 정수로 곱해 부동소수 오차를 피한다
  const longTermCare = floor10(floor10((healthTotal * Math.round(ratio * 10_000)) / 10_000) / 2);
  const employment = floor10(pay * rates.employmentRate);

  const stability =
    rates.employerStabilityRates.find((s) => s.id === input.stabilityId) ?? rates.employerStabilityRates[0]!;
  // 사업주 고용보험료 = 실업급여분 + 고용안정·직업능력개발분. 징수법 제13조 제4항이 보수총액에 두 요율을
  // '각각 곱하여 산출한 각각의 금액을 합한 금액'으로 정하므로 항목마다 10원 미만을 버린 뒤 더한다
  // (합친 요율로 한 번에 버리면 예: 보수 1,000,900원에서 11,510원이 되어 10원 많다). 근로자 몫은 실업급여분 그대로.
  const employerEmployment = employment + floor10(pay * stability.rate);

  const sum = (p: Omit<InsuranceParts, 'total'>): InsuranceParts => ({
    ...p,
    total: p.pension + p.health + p.longTermCare + p.employment,
  });
  return {
    pensionBase,
    employee: sum({ pension, health, longTermCare, employment }),
    employer: sum({ pension, health, longTermCare, employment: employerEmployment }),
    healthLimit,
    healthLimits,
  };
}

/**
 * 건강보험료 대비 장기요양보험료 비율 = 장기요양보험료율 ÷ 건강보험료율, 소수점 이하 다섯째자리에서 반올림.
 * 2026년: 0.009448 ÷ 0.0719 = 0.13140… → 0.1314 (보건복지부 2025.11.4. 보도자료 13.14%)
 */
export function ltcRatioOf(ltcRate: number, healthRate: number): number {
  return Math.round((ltcRate / healthRate) * 10_000) / 10_000;
}
