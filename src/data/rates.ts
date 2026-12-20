import { rates2026 } from './rates-2026.js';
import { rates2027 } from './rates-2027.js';

export interface MinimumWage {
  /** 시간급(원) */
  hourly: number;
  /** 고시에 병기된 월 환산액(주 40시간, 월 209시간 기준, 원) */
  monthly209: number;
  effectiveFrom: string;
  effectiveTo: string;
  sourceName: string;
  sourceUrl: string;
  /** 고시 번호(예: '고용노동부고시 제2025-47호'). 본문 문장이 손으로 적지 않고 여기서 끌어온다 */
  noticeNo: string;
}

/**
 * 값의 확인 상태.
 * - confirmed: 법령·고시 원문으로 확정
 * - decided: 위원회 의결·정부 발표로 값은 정해졌으나 법령(시행령) 개정 전. 계산에는 그 값을 쓰고 화면에 '의결'로 표시한다
 * - provisional: 새 고시·개정 전이라 직전 값을 그대로 둔 경우
 */
export type RateStatus = 'confirmed' | 'decided' | 'provisional';

export interface SocialInsurance {
  /** 국민연금: 근로자·사용자 각각의 요율 */
  pensionRate: number;
  /** 국민연금 기준소득월액 하한·상한(원). 매년 7월 1일에 바뀐다. */
  pensionIncomeLimits: { from: string; to: string; min: number; max: number }[];
  /** 건강보험료율(전체). 근로자·사용자가 절반씩 부담 */
  healthRate: number;
  /** 장기요양보험료율(소득 대비, 전체). 근로자·사용자가 절반씩 부담 */
  longTermCareRate: number;
  /** 고용보험 실업급여 요율: 근로자·사용자 각각 */
  employmentRate: number;
  /** 고용안정·직업능력개발사업 요율(사용자만 부담) */
  employerStabilityRates: { id: string; label: string; rate: number }[];
  status: { pension: RateStatus; pensionLimits: RateStatus; health: RateStatus; longTermCare: RateStatus; employment: RateStatus };
  /** 화면에 보여 줄 미확정 안내 (없으면 빈 문자열) */
  notice: string;
}

export interface JobSeekingBenefit {
  /** 구직급여 기초일액 상한(원) */
  dailyBaseCap: number;
  /** 지급률 */
  rate: number;
  /** 하한: 최저임금 × 1일 소정근로시간 × 이 비율 */
  minimumWageRate: number;
}

export interface ParentalLeaveTier {
  /** 휴직 개월(1부터)의 시작·끝 */
  fromMonth: number;
  toMonth: number;
  /** 통상임금 대비 지급률 */
  rate: number;
  /** 월 상한·하한(원) */
  max: number;
  min: number;
}

/** 육아휴직 급여 특례 (고용보험법 시행령 제95조의3) */
export interface ParentalLeaveSpecial {
  /** 부모 모두 사용(자녀 출생 후 18개월 이내): 부모가 각각 n개월을 사용했을 때 n번째 달의 월 상한(원), 1~6번째 달 */
  bothParentsMonthlyMax: number[];
  /** 한부모: 1~3개월의 월 상한(원) */
  singleParentFirstMax: number;
}

/** 건강보험 보수월액보험료 월 상·하한(보건복지부 고시 「월별 건강보험료액의 상한과 하한에 관한 고시」, 매년 1월 적용) */
export interface HealthPremiumLimits {
  /** 보수월액보험료 상한(가입자 + 사용자 합계, 원) */
  payMax: number;
  /** 보수월액보험료 하한(가입자 + 사용자 합계, 원) */
  payMin: number;
  /** 보수 외 소득월액보험료 상한(원) */
  extraMax: number;
  sourceName: string;
}

/** 국민연금 급여 계산 기준(그 해에 연금을 받기 시작하는 사람). 보건복지부가 매년 1월 발표 */
export interface PensionBenefitBase {
  /** A값: 연금 수급 전 3년간 전체 가입자 평균소득월액(원) */
  aValue: number;
  /** 부양가족연금액(연, 원) */
  familySpouse: number;
  familyChildParent: number;
  sourceName: string;
  sourceUrl: string;
}

/** 산재보험 사업종류(고시 별지의 대분류·세분류)와 요율(천분율 ‰) */
export interface WorkersCompIndustry {
  id: string;
  /** 고시 별지의 대분류(예: '9. 기타의 사업') */
  group: string;
  label: string;
  /** 사업종류별 산재보험료율(천분율, 예: 8 → 1,000분의 8) */
  perMille: number;
}

/** 그 해 산재보험료율 고시(전액 사업주 부담) */
export interface WorkersComp {
  industries: WorkersCompIndustry[];
  /** 출퇴근재해 산재보험료율(천분율, 사업 종류 구분 없음) */
  commutePerMille: number;
  /** 화면 기본 업종 id */
  defaultId: string;
  sourceName: string;
  sourceUrl: string;
  /** 별지(요율표) 원문 */
  tableUrl: string;
  /** 고시 유효기간 끝(YYYY-MM-DD) */
  validTo: string;
  checked: string;
}

/** 두루누리 국민연금 지원(소규모 사업장 저소득 근로자 연금보험료 지원 고시) */
export interface DurunuriPension {
  /** 사업주·근로자 각 부담분 중 지원 비율 */
  share: number;
  /** 월 최대 지원액(원) */
  monthlyMax: number;
  /** 기준소득월액이 이 금액 미만이어야 지원 */
  incomeBelow: number;
  sourceName: string;
  sourceUrl: string;
  checked: string;
}

export interface Rates {
  year: number;
  minimumWage: MinimumWage;
  socialInsurance: SocialInsurance;
  /** 구직급여 기준. 확정 전이면 null */
  jobSeekingBenefit: JobSeekingBenefit | null;
  /** 육아휴직급여 기준. 확정 전이면 null */
  parentalLeave: ParentalLeaveTier[] | null;
  /** 육아휴직급여 특례. 확정 전이면 null */
  parentalLeaveSpecial: ParentalLeaveSpecial | null;
  /** 건강보험료 월 상·하한. 그 해 고시 확인 전이면 null */
  healthPremiumLimits: HealthPremiumLimits | null;
  /** 국민연금 A값·부양가족연금액. 그 해 발표 확인 전이면 null */
  pensionBenefit: PensionBenefitBase | null;
  /** 사업종류별 산재보험료율. 그 해 고시 확인 전이면 null */
  workersComp: WorkersComp | null;
  /** 두루누리 국민연금 지원 기준. 그 해 고시 확인 전이면 null */
  durunuriPension: DurunuriPension | null;
}

export const RATES: Record<number, Rates> = {
  2026: rates2026,
  2027: rates2027,
};

/**
 * 요율 자료(RATES)에 적힌 확인일(checked: 'YYYY-MM-DD') 가운데 가장 늦은 날. 
 * 손 상수 대신 자료에서 읽어, 원문을 다시 대조하고 checked 를 고치면 저절로 따라간다.
 */
export function latestRatesChecked(rates: Record<number, unknown> = RATES): string {
  let max = '';
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) {
        if (k === 'checked' && typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)) max = x > max ? x : max;
        else walk(x);
      }
    }
  };
  walk(rates);
  if (!max) throw new Error('요율 자료에 확인일(checked)이 하나도 없습니다');
  return max;
}

export const RATE_YEARS = Object.keys(RATES)
  .map(Number)
  .sort((a, b) => a - b);

/** 한국 날짜(KST, UTC+9) 'YYYYMMDD'. 실행 환경의 시간대와 관계없이 한국 기준 날짜를 쓴다. */
export function kstYmd(d: Date): string {
  const k = new Date(d.getTime() + 9 * 3_600_000);
  return `${k.getUTCFullYear()}${String(k.getUTCMonth() + 1).padStart(2, '0')}${String(k.getUTCDate()).padStart(2, '0')}`;
}

/**
 * 주어진 날짜(생략하면 지금)에 적용되는 연도. 연도는 한국 날짜(KST)로 센다.
 * 데이터가 없는 연도는 가장 가까운 연도로 맞춘다.
 */
export function applicableYear(date: Date = new Date()): number {
  const y = Number(kstYmd(date).slice(0, 4));
  const first = RATE_YEARS[0]!;
  const last = RATE_YEARS[RATE_YEARS.length - 1]!;
  return Math.min(Math.max(y, first), last);
}

/** 'YYYY-MM-DD' 기준일의 연도. 데이터가 없는 연도(예: 2028)는 그대로 돌려준다(값이 없으면 '미확정' 안내용) */
export function yearOfDate(date: string): number | null {
  const m = /^(\d{4})-\d{2}-\d{2}$/.exec(date);
  return m ? Number(m[1]) : null;
}

/**
 * 기준일(퇴직일·휴직 시작일 등)에 적용할 연도와 요율.
 * 데이터 첫 해보다 이른 날짜는 첫 해로 맞춘다(그 전 규정은 계산하지 않음). 데이터가 없는 뒤의 해는 rates 가 null 이다.
 */
export function ratesForYear(year: number): { year: number; rates: Rates | null } {
  const first = RATE_YEARS[0]!;
  const y = Math.max(year, first);
  return { year: y, rates: RATES[y] ?? null };
}

/**
 * 오늘 날짜(한국 날짜, KST)를 'YYYY-MM-DD'로. 계산기 기본 날짜·연도가 applicableYear(KST)와 같은 날을 쓰게 한다
 * (한국 밖 시간대 방문자가 1월 1일 0~9시(KST)에 계산기마다 연도가 어긋나던 것).
 */
export function todayString(d: Date = new Date()): string {
  const k = kstYmd(d);
  return `${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)}`;
}

export function getRates(year: number): Rates {
  const r = RATES[year];
  if (!r) throw new Error(`${year}년 요율 데이터가 없습니다.`);
  return r;
}

/**
 * 아직 원문으로 정해지지 않은 해의 값을 앞 해 값으로 이어 쓰는 장치.
 * 원문으로 확정되지 않은 값은 넣지 않고(rates-YYYY.ts 에서 null), 계산에는 앞 해 값을 쓰되 화면에 '○년 값 미정(확인일)'을 적는다.
 * 이어 쓰는 항목: 건강보험료 월 상·하한(healthPremiumLimits), 국민연금 A값·부양가족연금액(pensionBenefit).
 * 산재보험료율(workersComp)은 고시에 유효기간(12. 31.)이 적혀 있어 이어 쓰지 않는다(지금처럼 '고시 전' 안내, 합계에서 뺌).
 */
/** 미정 항목을 마지막으로 원문 대조한 날 */
export const PENDING_CHECKED = '2026-12-01';

/** 'YYYY-MM-DD' → 'YYYY. M. D.' */
export function dotDate(d: string): string {
  const [y, m, dd] = d.split('-').map(Number);
  return `${y}. ${m}. ${dd}.`;
}

type CarryKey = 'healthPremiumLimits' | 'pensionBenefit';

/** year 이하에서 key 값이 있는 가장 늦은 해와 그 값. carried 는 year 의 값이 없어 앞 해 값을 쓴다는 뜻 */
export function carriedValue<K extends CarryKey>(key: K, year: number): { year: number; value: NonNullable<Rates[K]>; carried: boolean } | null {
  const ys = RATE_YEARS.filter((y) => y <= year && RATES[y]![key] != null);
  const y = ys.at(-1);
  if (y === undefined) return null;
  return { year: y, value: RATES[y]![key] as NonNullable<Rates[K]>, carried: y !== year };
}

/** '2027년 건강보험료 월 상·하한 값 미정(확인일 2026. 12. 1.)입니다. 이 계산에는 2026년 값을 썼습니다.' 꼴 안내. 그 해 값이 있으면 빈 문자열 */
export function carriedNotice(key: CarryKey, year: number, checked = PENDING_CHECKED): string {
  const c = carriedValue(key, year);
  if (!c || !c.carried) return '';
  const label = key === 'healthPremiumLimits' ? '건강보험료 월 상·하한' : '국민연금 A값·부양가족연금액';
  const when = key === 'healthPremiumLimits' ? '고시 전' : '발표 전';
  return `${year}년 ${label}은 ${when}이라 값 미정(확인일 ${dotDate(checked)})입니다. 이 계산에는 ${c.year}년 값을 썼습니다.`;
}
