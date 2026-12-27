# 가족 여행 일정

여행 코드로 여는 일정 페이지입니다. 본문은 암호화되어 있고, 코드는 Supabase 함수가 확인합니다.

- `site/index.html`: 배포용 페이지 (빌드 결과, 본문은 암호문)
- `src/`: 화면, 동기화, DB 스키마 소스. 일정 원문 `src/body.html`은 저장소에 올리지 않습니다.
- `config.local.json`: Supabase 주소, 키, 본문 열쇠. 저장소에 올리지 않습니다.

일정을 고친 뒤 `node src/build.mjs`를 실행하고 `site/`를 커밋하면 GitHub Actions가 배포합니다.
