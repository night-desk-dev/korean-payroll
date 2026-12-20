# korean-payroll

대한민국 급여 계산 엔진입니다. 월급 실수령액, 4대보험료, 근로소득 간이세액(원천징수), 지방소득세, 주휴수당, 최저임금 환산, 연장·야간·휴일수당, 3.3% 프리랜서 세금, 퇴직금, 퇴직소득세를 계산합니다.

- **법령 원문 근거:** 모든 요율·세액표 값 옆 주석에 근거 조문(법률·시행령·고시)과 원문 확인일을 적었습니다.
- **간이세액표 전체 수록:** 소득세법 시행령 [별표 2] 근로소득 간이세액표 646개 구간을 원문 PDF에서 그대로 옮겼습니다(계산식으로 흉내 내지 않음).
- **원 단위까지 맞춤:** 10원 미만 버림, 국민연금 기준소득월액 1,000원 미만 버림, 건강보험료 상·하한, 장기요양 비율 반올림 등 실제 고지 방식 그대로 계산합니다.
- **의존성 0개**, TypeScript 타입 포함, 브라우저·Node.js 모두 동작.
- [셈코리아(semkorea.com)](https://semkorea.com) 계산기에서 쓰는 계산 로직을 떼어 낸 라이브러리입니다.

> English summary at the bottom.

## 설치

```bash
npm install korean-payroll
```

## 사용 예

### 월급 실수령액

```ts
import { calcNetSalary, RATES } from 'korean-payroll';

const r = calcNetSalary({
  monthlyGross: 3_000_000, // 세전 월급(비과세 포함)
  nonTaxable: 200_000,     // 비과세(식대 등)
  family: 1,               // 공제대상가족 수(본인 포함)
  children: 0,             // 8세 이상 20세 이하 자녀 수
  rates: RATES[2026].socialInsurance,
  date: '2026-12-20',      // 기준일(국민연금 상·하한 구간, 원천징수 시기)
});

r.monthlyNet; // 2,665,440
r.insurance;  // { pension, health, longTermCare, employment, total }
r.incomeTax;  // 근로소득세(간이세액표)
r.localTax;   // 지방소득세
```

### 4대보험료 (근로자·사업주 부담분)

```ts
import { calcSocialInsurance, RATES } from 'korean-payroll';

const si = calcSocialInsurance({ monthlyTaxable: 3_000_000, rates: RATES[2026].socialInsurance, date: '2026-11-12' });
si.employee; // { pension: 142,500, health: 107,850, longTermCare: 14,170, employment: 27,000, total: 291,520 }
si.employer; // 사업주 부담(고용안정·직업능력개발 포함)
```

### 근로소득 간이세액

```ts
import { withholdingIncomeTax, localIncomeTax } from 'korean-payroll';

const tax = withholdingIncomeTax({ monthlyTaxable: 5_000_000, family: 1 }); // 335,470
localIncomeTax(tax); // 33,540
```

### 주휴수당·최저임금·퇴직금

```ts
import { calcWeeklyHolidayPay, convertWage, calcSeverancePay, calcRetirementTax, RATES } from 'korean-payroll';

calcWeeklyHolidayPay({ hourlyWage: 10_320, weeklyHours: 20 }); // holidayPay: 41,280

convertWage({ type: 'monthly', amount: 2_100_000, dailyHours: 8, daysPerWeek: 5, minimumHourly: RATES[2026].minimumWage.hourly });
// meetsMinimum: false, monthlyShortfall ...

calcSeverancePay({ startDate: '2024-01-01', endDate: '2026-01-01', last3MonthsWages: 9_000_000 });
```

## 제공 함수

| 함수 | 내용 | 주요 근거 |
|---|---|---|
| `calcNetSalary` | 월·연 실수령액 | 소득세법 제134조, 각 보험 법령 |
| `annualForNet` | 원하는 실수령액에 필요한 연봉 역산 | |
| `calcSocialInsurance` | 국민연금·건강·장기요양·고용보험(근로자·사업주) | 국민연금법, 국민건강보험법 시행령 제44조, 노인장기요양보험법, 고용산재보험료징수법 |
| `withholdingIncomeTax`, `childCredit`, `localIncomeTax` | 근로소득 간이세액, 자녀 세액공제, 지방소득세 | 소득세법 시행령 [별표 2], 지방세법 제103조의13 |
| `basicTax` | 종합소득 기본세율 산출세액 | 소득세법 제55조 |
| `calcWeeklyHolidayPay` | 주휴수당 | 근로기준법 제55조, 제18조 제3항 |
| `convertWage` | 시급·일급·주급·월급·연봉 환산과 최저임금 충족 여부 | 최저임금법 제5조, 시행령 제5조 |
| `weeklyHolidayHours`, `monthlyPaidHours` | 주휴시간, 월 환산 기준시간(209시간 등) | 최저임금법 시행령 제5조 제1항 제3호 |
| `calcOvertimePay` | 연장·야간·휴일근로수당 | 근로기준법 제56조 |
| `freelancerFromGross`, `freelancerFromNet` | 3.3% 사업소득 원천징수 | 소득세법 제129조 |
| `calcSeverancePay` | 퇴직금(평균임금 × 30일 × 재직일수/365) | 근로자퇴직급여 보장법 제8조 |
| `calcRetirementTax` | 퇴직소득세 | 소득세법 제48조, 제55조 |
| `RATES`, `getRates`, `applicableYear` | 연도별 요율 데이터(2026, 2027) | 각 값의 주석 참고 |

모든 금액 단위는 원입니다. 퇴직금처럼 결과가 소수로 나오는 값은 그대로 돌려주므로, 화면에 보일 때 반올림 방식을 정해 쓰세요.

## 데이터와 확인 상태

- 요율은 `src/data/rates-2026.ts`, `src/data/rates-2027.ts`에 있고, 값마다 출처 URL과 확인일이 붙어 있습니다.
- 각 해의 `socialInsurance.status`에 값의 상태가 들어 있습니다.
  - `confirmed`: 법령·고시 원문으로 확정
  - `decided`: 위원회 의결·정부 발표는 났지만 시행령 개정 전
  - `provisional`: 새 값이 정해지기 전이라 현행 값을 임시로 씀
- 2027년 값 일부(장기요양보험료율, 고용보험료율)는 원문 확정 전입니다. `RATES[2027].socialInsurance.notice`에 안내 문구가 있습니다.
- 그 해 건강보험료 월 상·하한 고시가 아직 없으면 앞 해 값을 이어 쓰고, `carriedNotice()`가 안내 문구를 돌려줍니다.

## 주의

이 라이브러리는 공개된 법령·고시를 바탕으로 한 **추정 계산**입니다. 실제 급여명세서·원천징수액·연말정산 결과는 회사의 급여 처리 방식, 비과세 항목, 감면 등에 따라 다를 수 있습니다.

## 기여

틀린 값이나 바뀐 법령을 발견하면 이슈를 열어 주세요. 근거 원문(법령 조문 링크나 고시 PDF)을 함께 적어 주시면 바로 확인합니다. 자세한 방법은 [CONTRIBUTING.md](./CONTRIBUTING.md)에 있습니다.

```bash
npm install
npm test        # vitest, 110개 테스트
npm run build   # dist/ 생성
```

## License

MIT

---

## English summary

`korean-payroll` is a zero-dependency TypeScript library for South Korean payroll math:
net take-home pay, the four social insurances (national pension, health, long-term care, employment insurance; employee and employer shares),
monthly income tax withholding from the official simplified withholding table (all 646 brackets of Enforcement Decree of the Income Tax Act, Appendix 2),
local income tax, weekly holiday allowance, minimum-wage conversion, overtime/night/holiday premiums, 3.3% freelancer withholding,
severance pay and retirement income tax.

Every rate in `src/data` carries a comment citing the statute or public notice it comes from and the date it was checked against the original text.
Rounding follows the actual billing rules (truncation below 10 KRW, pension base truncation below 1,000 KRW, health premium caps and floors).
Rates for 2026 and 2027 are included; each value has a `confirmed` / `decided` / `provisional` status.

```ts
import { calcNetSalary, RATES } from 'korean-payroll';
calcNetSalary({ monthlyGross: 3_000_000, nonTaxable: 200_000, rates: RATES[2026].socialInsurance, date: '2026-12-20' }).monthlyNet; // 2665440
```

Results are estimates based on public law, not payroll or tax advice. Issues and pull requests (with a link to the source law) are welcome.
