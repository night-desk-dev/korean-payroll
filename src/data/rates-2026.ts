import type { Rates } from './rates.js';

/**
 * 2026년 적용 요율·기준액.
 * 모든 항목에 출처 URL과 확인 상태를 단다. 확인하지 못한 값은 넣지 않는다.
 */
export const rates2026: Rates = {
  year: 2026,
  minimumWage: {
    // 「2026년 적용 최저임금 고시」(고용노동부, 2025년 8월 고시)
    // 출처: https://www.minimumwage.go.kr/minWage/policy/decisionMain.do (최저임금위원회 최저임금액 현황)
    // 확인: 2026-11-12 위 최저임금위원회 표 원문에서 직접 확인
    //       ('26.01.01~'26.12.31, 시간급 10,320 / 일급 82,560 / 월급 2,156,880, 결정 고시일 25.08.05).
    //       고시 원문(고용노동부고시 제2025-47호, 국가법령정보센터 첨부 PDF)도 2026-11-12 열람:
    //       "시간급 10,320원 / 월 환산액 2,156,880원: 주 소정근로 40시간을 근무할 경우,
    //        월 환산 기준시간 수 209시간(주당 유급주휴 8시간 포함) 기준"
    //       https://www.law.go.kr/행정규칙/2026년적용최저임금고시
    hourly: 10_320,
    // 월 환산액: 주 소정근로 40시간, 유급 주휴 포함 월 209시간 기준 (고시 병기 금액)
    monthly209: 2_156_880,
    effectiveFrom: '2026-01-01',
    effectiveTo: '2026-12-31',
    sourceName: '고용노동부 「2026년 적용 최저임금 고시」',
    sourceUrl: 'https://www.minimumwage.go.kr/minWage/policy/decisionMain.do',
    // 고시 번호: 2026-12-01 law.go.kr 첨부 PDF 원문 대조
    noticeNo: '고용노동부고시 제2025-47호',
  },
  socialInsurance: {
    // 국민연금: 2026년 기여금·부담금 각 1만분의 475 (국민연금법 부칙 <법률 제20903호, 2025. 4. 2.> 제4조 제1항 제1호)
    // 출처: https://www.law.go.kr/법령/국민연금법  확인: 2026-11-12 법령 원문
    pensionRate: 0.0475,
    // 기준소득월액 하한·상한: 보건복지부 고시 「국민연금 기준소득월액 하한액과 상한액」(매년 7월 적용)
    // 2025.7~2026.6: 40만원/637만원 (보건복지부고시 제2025-24호, 2025. 2. 3.)
    // 2026.7~2027.6: 41만원/659만원 (보건복지부고시 제2026-31호, 2026. 2. 2.)
    // 출처: https://www.law.go.kr/행정규칙/국민연금기준소득월액하한액과상한액
    // 확인: 2026-11-12 국가법령정보센터 고시 원문(두 개정본 모두) 직접 열람.
    pensionIncomeLimits: [
      { from: '2025-07-01', to: '2026-06-30', min: 400_000, max: 6_370_000 },
      { from: '2026-07-01', to: '2027-06-30', min: 410_000, max: 6_590_000 },
    ],
    // 건강보험료율 1만분의 719 (국민건강보험법 시행령 제44조 제1항)
    // 출처: https://www.law.go.kr/법령/국민건강보험법시행령/제44조  확인: 2026-11-12 법령 원문
    healthRate: 0.0719,
    // 장기요양보험료율 100만분의 9,448 (노인장기요양보험법 시행령 제4조)
    // 출처: https://www.law.go.kr/법령/노인장기요양보험법시행령/제4조  확인: 2026-11-12 법령 원문
    longTermCareRate: 0.009448,
    // 실업급여 보험료율 1천분의 18, 근로자·사용자 절반씩 (고용산재보험료징수법 시행령 제12조 제1항 제2호)
    // 출처: https://www.law.go.kr/법령/고용보험및산업재해보상보험의보험료징수등에관한법률시행령/제12조  확인: 2026-11-12 법령 원문
    employmentRate: 0.009,
    // 고용안정·직업능력개발사업 요율(사용자 부담): 같은 조 제1항 제1호
    employerStabilityRates: [
      { id: 'under150', label: '150인 미만', rate: 0.0025 },
      { id: 'priority', label: '150인 이상 (우선지원대상기업)', rate: 0.0045 },
      { id: 'under1000', label: '150인 이상 1,000인 미만', rate: 0.0065 },
      { id: 'over1000', label: '1,000인 이상·국가·지자체', rate: 0.0085 },
    ],
    status: { pension: 'confirmed', pensionLimits: 'confirmed', health: 'confirmed', longTermCare: 'confirmed', employment: 'confirmed' },
    notice: '',
  },
  jobSeekingBenefit: {
    // 기초일액 상한 11만3,500원 (고용보험법 시행령 제68조 제1항) → 1일 상한액 68,100원
    // 지급률 60%, 하한 최저임금의 80% (고용보험법 제46조)
    // 출처: https://www.law.go.kr/법령/고용보험법시행령/제68조  확인: 2026-11-12 법령 원문
    dailyBaseCap: 113_500,
    rate: 0.6,
    minimumWageRate: 0.8,
  },
  // 육아휴직 급여 (고용보험법 시행령 제95조 제1항)
  // 출처: https://www.law.go.kr/법령/고용보험법시행령/제95조  확인: 2026-11-12 법령 원문
  parentalLeave: [
    { fromMonth: 1, toMonth: 3, rate: 1, max: 2_500_000, min: 700_000 },
    { fromMonth: 4, toMonth: 6, rate: 1, max: 2_000_000, min: 700_000 },
    { fromMonth: 7, toMonth: 18, rate: 0.8, max: 1_600_000, min: 700_000 },
  ],
  // 육아휴직 급여 특례 (고용보험법 시행령 제95조의3 제1항·제3항)
  // 출처: https://www.law.go.kr/법령/고용보험법시행령/제95조의3  확인: 2026-11-12 법령 원문
  parentalLeaveSpecial: {
    // 제1항 제1호: 부모가 각각 1~6개월 사용 시 첫째·둘째 달 250만원, 셋째 달 300만원, 넷째 달 350만원,
    //             다섯째 달 400만원, 여섯째 달 450만원 (하한 70만원)
    bothParentsMonthlyMax: [2_500_000, 2_500_000, 3_000_000, 3_500_000, 4_000_000, 4_500_000],
    // 제3항 제1호: 한부모는 1~3개월 상한 300만원
    singleParentFirstMax: 3_000_000,
  },
  // 건강보험료 월 상·하한: 「월별 건강보험료액의 상한과 하한에 관한 고시」 [보건복지부고시 제2025-222호, 2025. 12. 24., 2026. 1. 1. 시행]
  // 제2조 상한(보수월액보험료 9,183,480원, 소득월액보험료 4,591,740원), 제3조 하한(보수월액보험료 20,160원)
  // 출처: https://www.law.go.kr/행정규칙/월별건강보험료액의상한과하한에관한고시  확인: 2026-11-13 고시 원문
  healthPremiumLimits: {
    payMax: 9_183_480,
    payMin: 20_160,
    extraMax: 4_591_740,
    sourceName: '「월별 건강보험료액의 상한과 하한에 관한 고시」(보건복지부고시 제2025-222호)',
  },
  // 국민연금 A값·부양가족연금액(2026년 수급개시자): 보건복지부 보도자료 「국민연금·기초연금 급여 올해 2.1% 인상 확정」(2026.1.9.)
  // 숫자는 게시글 본문(HTML)에는 없고, 같은 게시글에 붙은 보도자료 원문 PDF 5쪽에 있다(2026-11-13 내려받아 대조):
  //   '가입자 전체의 평균소득(A값) 적용: ('25년) 308만9,062원 → ('26년) 319만3,511원',
  //   부양가족연금액 '배우자: 연 30만330원('25년) → 연 30만6,630원('26년)', '자녀·부모: 연 20만160원 → 연 20만4,360원'.
  //   첨부: boardDownload.es?bid=0027&list_no=1488572&seq=2 (PDF), seq=1 (HWPX)
  pensionBenefit: {
    aValue: 3_193_511,
    familySpouse: 306_630,
    familyChildParent: 204_360,
    sourceName: '보건복지부 보도자료 「국민연금·기초연금 급여 올해 2.1% 인상 확정」(2026.1.9.) 첨부 원문 5쪽',
    sourceUrl: 'https://www.mohw.go.kr/board.es?mid=a10503010100&bid=0027&act=view&list_no=1488572',
  },
  // 산재보험료율(전액 사업주 부담): 「2026년도 사업종류별 산재보험료율」 고용노동부고시 제2025-91호
  // (2025. 12. 31. 일부개정, 시행 2026. 1. 1., 유효 2026. 12. 31.)
  // 본문 Ⅰ.2: 출퇴근재해 산재보험료율은 사업 종류 구분 없이 1,000분의 0.6
  // [별지] 사업종류별 요율표(천분율): 국가법령정보센터 첨부 PDF(flSeq=160837293)
  // 근거 법률: 고용산재보험료징수법 제13조 제5항(보수총액 × (사업종류별 요율 + 출퇴근재해 요율)), 제14조
  // 확인: 2026-11-13 고시 본문과 별지 PDF 원문 대조. 해외파견자(14‰)는 국내 사업장 인건비 계산과 맞지 않아 목록에서 뺀다.
  workersComp: {
    industries: [
      { id: 'coal', group: '1. 광업', label: '석탄광업 및 채석업', perMille: 185 },
      { id: 'mining', group: '1. 광업', label: '석회석·금속·비금속·기타광업', perMille: 57 },
      { id: 'food', group: '2. 제조업', label: '식료품 제조업', perMille: 16 },
      { id: 'textile', group: '2. 제조업', label: '섬유 및 섬유제품 제조업', perMille: 11 },
      { id: 'wood', group: '2. 제조업', label: '목재 및 종이제품 제조업', perMille: 20 },
      { id: 'printing', group: '2. 제조업', label: '출판·인쇄·제본업', perMille: 9 },
      { id: 'chemical', group: '2. 제조업', label: '화학 및 고무제품 제조업', perMille: 13 },
      { id: 'pharma', group: '2. 제조업', label: '의약품·화장품·연탄·석유제품 제조업', perMille: 7 },
      { id: 'machine', group: '2. 제조업', label: '기계기구·금속·비금속광물제품 제조업', perMille: 13 },
      { id: 'smelting', group: '2. 제조업', label: '금속제련업', perMille: 10 },
      { id: 'electronic', group: '2. 제조업', label: '전기기계기구·정밀기구·전자제품 제조업', perMille: 6 },
      { id: 'ship', group: '2. 제조업', label: '선박건조 및 수리업', perMille: 24 },
      { id: 'handmade', group: '2. 제조업', label: '수제품 및 기타제품 제조업', perMille: 12 },
      { id: 'utility', group: '3. 전기·가스·증기·수도사업', label: '전기·가스·증기·수도사업', perMille: 7 },
      { id: 'construction', group: '4. 건설업', label: '건설업', perMille: 35 },
      { id: 'transport-service', group: '5. 운수·창고·통신업', label: '철도·항공·창고·운수관련서비스업', perMille: 8 },
      { id: 'transport', group: '5. 운수·창고·통신업', label: '육상 및 수상운수업', perMille: 18 },
      { id: 'telecom', group: '5. 운수·창고·통신업', label: '통신업', perMille: 9 },
      { id: 'forestry', group: '6. 임업', label: '임업', perMille: 58 },
      { id: 'fishery', group: '7. 어업', label: '어업', perMille: 27 },
      { id: 'agriculture', group: '8. 농업', label: '농업', perMille: 20 },
      { id: 'facility', group: '9. 기타의 사업', label: '시설관리 및 사업지원 서비스업', perMille: 8 },
      { id: 'misc', group: '9. 기타의 사업', label: '기타의 각종사업', perMille: 8 },
      { id: 'professional', group: '9. 기타의 사업', label: '전문·보건·교육·여가관련 서비스업', perMille: 6 },
      { id: 'retail', group: '9. 기타의 사업', label: '도소매·음식·숙박업', perMille: 8 },
      { id: 'realestate', group: '9. 기타의 사업', label: '부동산 및 임대업', perMille: 7 },
      { id: 'public', group: '9. 기타의 사업', label: '국가 및 지방자치단체의 사업', perMille: 9 },
      { id: 'finance', group: '0. 금융 및 보험업', label: '금융 및 보험업', perMille: 5 },
    ],
    commutePerMille: 0.6,
    defaultId: 'retail',
    sourceName: '「2026년도 사업종류별 산재보험료율」(고용노동부고시 제2025-91호)',
    sourceUrl: 'https://www.law.go.kr/LSW/admRulInfoR.do?admRulSeq=2100000271450',
    tableUrl: 'https://www.law.go.kr/LSW/flDownload.do?flSeq=160837293&bylClsCd=200203',
    validTo: '2026-12-31',
    checked: '2026-11-13',
  },
  // 두루누리 국민연금 지원: 「소규모사업장 저소득근로자에 대한 연금보험료 지원 등에 관한 고시」
  // [보건복지부고시 제2026-15호, 2026. 1. 27., 시행 2026. 1. 28.]
  // 제2조 소득기준 월 270만원(국민연금법 시행령 제73조의2 제4항), 제5조 제1항 사업주·근로자 각 부담분의 80/100(10원 미만 버림), 월 최대 87,400원
  // 지원 사업장 규모: 국민연금법 시행령 제73조의2 제1항(사용자를 뺀 그 사업장 근로자 수 10명 미만)
  // 출처: https://www.law.go.kr/LSW/admRulInfoR.do?admRulSeq=2100000273674  확인: 2026-11-13 고시 원문
  durunuriPension: {
    share: 0.8,
    monthlyMax: 87_400,
    incomeBelow: 2_700_000,
    sourceName: '보건복지부고시 제2026-15호 「소규모사업장 저소득근로자에 대한 연금보험료 지원 등에 관한 고시」',
    sourceUrl: 'https://www.law.go.kr/LSW/admRulInfoR.do?admRulSeq=2100000273674',
    checked: '2026-11-13',
  },
};
