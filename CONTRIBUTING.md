# 기여 안내 (Contributing)

고맙습니다. 이 라이브러리는 숫자가 맞는 것이 가장 중요해서, 아래 원칙을 지켜 주세요.

## 값을 고치거나 새 해 요율을 넣을 때

1. **원문 근거를 붙입니다.** 법령은 국가법령정보센터(law.go.kr) 조문 링크, 고시는 고시 원문(PDF) 링크를 주석에 적습니다. 언론 기사나 블로그는 근거로 쓰지 않습니다.
2. **확인일을 적습니다.** `확인: YYYY-MM-DD 법령 원문` 꼴로 원문을 직접 본 날짜를 남깁니다.
3. **상태를 정확히 둡니다.** 시행령 개정 전이면 `decided`, 아직 정해지지 않아 현행 값을 쓰면 `provisional`입니다.
4. **테스트를 더합니다.** 원문 표나 예시에 있는 값으로 기대값을 적은 테스트를 `test/`에 추가합니다.

## 개발

```bash
npm install
npm test
npm run typecheck
npm run build
```

## 이슈

계산 결과가 실제 명세서와 다르면 입력값(월급, 비과세, 가족 수, 기준일)과 기대 금액, 그 금액의 근거를 적어 주세요. 개인정보(이름, 회사명, 주민번호 등)는 올리지 마세요.

---

In short: every changed number needs a link to the original statute or public notice, a check date, a status, and a test. Thank you!
