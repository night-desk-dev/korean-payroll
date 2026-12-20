import { describe, expect, it } from 'vitest';
import { convertWage } from '../src/minimum-wage';
import { RATES, RATE_YEARS } from '../src/data/rates';

const base = { dailyHours: 8, daysPerWeek: 5 } as const;

describe('고시 월 환산액 대조', () => {
  // 고시에 병기된 월 환산액(209시간 기준)과 계산 결과가 일치해야 한다.
  for (const year of RATE_YEARS) {
    const mw = RATES[year]!.minimumWage;
    it(`${year}년: 시급 ${mw.hourly} × 209 = ${mw.monthly209}`, () => {
      const r = convertWage({ ...base, type: 'hourly', amount: mw.hourly, minimumHourly: mw.hourly })!;
      expect(r.monthlyHours).toBe(209);
      expect(r.monthly).toBe(mw.monthly209);
      expect(r.meetsMinimum).toBe(true);
    });
  }
  it('고시 금액 자체 점검: 2026년 2,156,880원, 2027년 2,236,300원', () => {
    expect(RATES[2026]!.minimumWage.hourly * 209).toBe(2_156_880);
    expect(RATES[2027]!.minimumWage.hourly * 209).toBe(2_236_300);
  });
});

describe('convertWage', () => {
  it('시급 10,320원, 주 40시간', () => {
    const r = convertWage({ ...base, type: 'hourly', amount: 10_320, minimumHourly: 10_320 })!;
    expect(r.daily).toBe(82_560);
    expect(r.weekly).toBe(495_360); // 48시간분
    expect(r.annual).toBe(25_882_560);
  });

  it('월급 → 시급 역산 후 다시 월급으로 돌아온다', () => {
    const r = convertWage({ ...base, type: 'monthly', amount: 2_156_880, minimumHourly: 10_320 })!;
    expect(r.hourly).toBeCloseTo(10_320, 6);
    expect(r.meetsMinimum).toBe(true);
  });

  it('월급 210만원은 2026년 최저임금 미달', () => {
    const r = convertWage({ ...base, type: 'monthly', amount: 2_100_000, minimumHourly: 10_320 })!;
    expect(r.meetsMinimum).toBe(false);
    expect(r.monthlyShortfall).toBeCloseTo(56_880, 4);
  });

  it('연봉 3,000만원 → 월 250만원, 시급 약 11,962원', () => {
    const r = convertWage({ ...base, type: 'annual', amount: 30_000_000, minimumHourly: 10_320 })!;
    expect(r.monthly).toBeCloseTo(2_500_000, 4);
    expect(Math.floor(r.hourly)).toBe(11_961);
  });

  it('일급은 주휴 미포함: 일급 82,560원 ÷ 8시간 = 10,320원', () => {
    const r = convertWage({ ...base, type: 'daily', amount: 82_560, minimumHourly: 10_320 })!;
    expect(r.hourly).toBe(10_320);
  });

  it('주급은 주휴 포함: 495,360원 ÷ 48시간', () => {
    const r = convertWage({ ...base, type: 'weekly', amount: 495_360, minimumHourly: 10_320 })!;
    expect(r.hourly).toBe(10_320);
  });

  it('단시간(1일 4시간 × 주 5일): 산식 104.29시간 → 반올림 104시간', () => {
    const r = convertWage({ type: 'hourly', amount: 10_320, dailyHours: 4, daysPerWeek: 5, minimumHourly: 10_320 })!;
    expect(r.holidayHours).toBe(4);
    expect(r.monthlyHours).toBe(104);
    expect(r.monthlyHoursExact).toBeCloseTo(104.285714, 6);
    expect(r.monthly).toBe(10_320 * 104);
    expect(r.roundingSensitive).toBe(false);
  });

  it('반올림 경계 금액: 월 1,074,000원(주 20시간)은 104시간으로는 충족, 104.29시간으로는 미달 → 표시', () => {
    // 1,074,000 ÷ 104 = 10,326.9 ≥ 10,320, 1,074,000 ÷ 104.2857 = 10,298.6 < 10,320
    const r = convertWage({ type: 'monthly', amount: 1_074_000, dailyHours: 4, daysPerWeek: 5, minimumHourly: 10_320 })!;
    expect(r.meetsMinimum).toBe(true);
    expect(r.roundingSensitive).toBe(true);
    // 경계 밖이면 표시하지 않는다
    expect(convertWage({ type: 'monthly', amount: 1_080_000, dailyHours: 4, daysPerWeek: 5, minimumHourly: 10_320 })!.roundingSensitive).toBe(false);
    expect(convertWage({ type: 'monthly', amount: 1_070_000, dailyHours: 4, daysPerWeek: 5, minimumHourly: 10_320 })!.roundingSensitive).toBe(false);
  });

  it('주 40시간은 고시가 209시간을 정하므로 경계 표시 없음: 2,155,000원은 미달', () => {
    const r = convertWage({ ...base, type: 'monthly', amount: 2_155_000, minimumHourly: 10_320 })!;
    expect(r.monthlyHours).toBe(209);
    expect(r.meetsMinimum).toBe(false);
    expect(r.roundingSensitive).toBe(false);
  });

  it('시급 입력은 반올림과 무관하므로 경계 표시 없음', () => {
    const r = convertWage({ type: 'hourly', amount: 10_320, dailyHours: 4, daysPerWeek: 5, minimumHourly: 10_320 })!;
    expect(r.roundingSensitive).toBe(false);
  });

  it('수습 감액: 최저임금의 90%면 충족', () => {
    const r = convertWage({ ...base, type: 'hourly', amount: 9_288, minimumHourly: 10_320, probation: true })!;
    expect(r.appliedMinimumHourly).toBeCloseTo(9_288, 6);
    expect(r.meetsMinimum).toBe(true);
    const r2 = convertWage({ ...base, type: 'hourly', amount: 9_288, minimumHourly: 10_320 })!;
    expect(r2.meetsMinimum).toBe(false);
  });

  it('잘못된 입력은 null', () => {
    expect(convertWage({ ...base, type: 'hourly', amount: 0, minimumHourly: 10_320 })).toBeNull();
    expect(convertWage({ type: 'hourly', amount: 1, dailyHours: 0, daysPerWeek: 5, minimumHourly: 1 })).toBeNull();
  });
});
