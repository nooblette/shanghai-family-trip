# 가족 여행 일정

여행 코드로 여는 일정 페이지입니다. 본문은 암호화되어 있고, 코드는 Supabase 함수가 확인합니다.

- `site/index.html`: 배포용 페이지 (빌드 결과, 본문은 암호문)
- `src/`: 화면, 동기화, DB 스키마 소스. 일정 원문 `src/body.html`은 저장소에 올리지 않습니다.
- `config.local.json`: Supabase 주소, 키, 본문 열쇠. 저장소에 올리지 않습니다.

일정을 고친 뒤 `node src/build.mjs`를 실행하고 `site/`를 커밋하면 GitHub Actions가 배포합니다.

## 일정 편집

DAY 탭에서 장소를 추가, 수정, 삭제하고 손잡이를 끌어 순서와 날짜를 바꿀 수 있습니다.

- `src/plan.js` 일정 계산(순수 함수), `src/sync.js` 저장과 동기화, `src/edit.js` 화면
- `src/schema_plan.sql` 바뀐 일정을 저장하는 테이블과 함수. Supabase SQL Editor에서 한 번 실행합니다.
- `supabase/functions/trip-link/index.ts` 지도 공유 링크를 좌표로 바꾸는 Edge Function. 이름은 `trip-link`, Verify JWT는 끕니다(함수 안에서 기기 토큰을 확인합니다).
- 테스트: `node --test test/*.test.mjs`

## 날씨

`src/weather.js`. 예보는 [Open-Meteo](https://open-meteo.com/)(CC BY 4.0, 키 없음)에서 받습니다. 요청에는 여행 날짜를 넣지 않고, 예보가 없는 날은 미리 계산해 둔 10년 평균을 보여줍니다.
