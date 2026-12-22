# 콘텐츠 업데이트 운영 흐름

이 저장소는 GitHub Actions가 AI 글을 자동으로 게시하지 않습니다. 새로운 소식의 탐색과 글 작성은 Codex 대화에서 진행하고, 사용자가 게시를 승인한 경우에만 저장소를 변경합니다.

## 1. 소식 확인

Codex가 정해진 시간에 공식 출처를 확인합니다.

- React Native 공식 블로그
- Expo 공식 Changelog
- GitHub 공식 블로그
- 프론트엔드·TypeScript·Android·iOS 관련 공식 문서와 릴리스 채널

제목, 핵심 주장, 원문 URL을 기존 `content/updates/`와 비교해 중복을 걸러냅니다.

## 2. 사용자에게 보고

새로운 내용이 있으면 다음 내용을 쉬운 말로 먼저 보고합니다.

- 무엇이 바뀌었는지
- 프론트엔드·앱 개발자에게 왜 중요한지
- React Native·Expo·Android·iOS에 미치는 영향
- 영문 용어와 한글 발음
- 원문 링크

새로운 내용이 없으면 게시 작업을 제안하지 않습니다.

## 3. 게시 승인

사용자가 `올려줘`라고 승인하면 Codex가 학습용 Markdown을 작성하거나 기존 글을 수정합니다.

Markdown에는 요약만 넣지 않고 다음을 포함합니다.

- 한줄 요약
- 무엇이 바뀌었는지
- 배경
- 용어·발음·쉬운 뜻
- 직군별 영향
- 바로 해볼 학습 순서
- 작은 실습
- 주의할 점
- 공식 출처

## 4. 검증과 PR

게시 전 다음 검사를 수행합니다.

```bash
npm run validate:content
npm run validate:links
git diff --check
```

검증 후 작업 브랜치와 PR을 만들고, 사용자의 명시적 게시 명령이 있을 때만 `main`에 머지합니다.

## 5. GitHub Pages 배포

`main`에 머지되면 `pages.yml`이 정적 사이트를 배포합니다. 배포 workflow는 사이트와 `content/index.json`의 응답 상태도 확인합니다.

이 구조에서는 저장소에 `OPENAI_API_KEY`를 등록할 필요가 없습니다. 글 작성은 Codex 대화에서 진행하고, GitHub Actions는 Pages 배포와 품질 검사만 담당합니다.
## 네이버 뉴스 자동 수집

뉴스 카테고리 영역은 네이버 뉴스 검색 API의 결과를 사용합니다. 네이버 뉴스 HTML을 직접 크롤링하지 않고, GitHub Actions가 정해진 시간에 공식 API를 호출해 `content/news.json`을 갱신합니다.

- 실행 시간: 한국시간 08:30, 12:30, 17:00(단, GitHub Actions 스케줄은 지연될 수 있음)
- 카테고리: 국내 주요 이슈, 경제·산업, 국내주식, 해외주식, AI, 프론트엔드, React Native·Expo, Android·iOS
- 표시 방식: 카테고리별 최신 4개
- 중복 처리: 원문 URL의 추적 파라미터를 제거한 canonical URL 기준으로 중복 제거
- 원문 표시: 언론사 원문 링크와 네이버 검색 링크를 구분해 보존
- 뉴스 결과: 최신 검색 결과 스냅샷만 `content/news.json`에 저장
- 기존 학습 글: `content/index.json`과 `content/updates/*.md`에 계속 누적하며 삭제하지 않음

### 필요한 GitHub Secrets

저장소 설정의 `Settings → Secrets and variables → Actions`에 다음 두 값을 추가해야 합니다.

- `NAVER_CLIENT_ID`
- `NAVER_CLIENT_SECRET`

키는 브라우저 코드에 넣지 않습니다. GitHub Actions에서만 사용하고, 결과물에는 키를 저장하지 않습니다. 키가 없으면 워크플로는 기존 뉴스 데이터를 유지한 채 건너뜁니다.

로컬에서는 `npm run news:dry-run`으로 API 응답을 파일에 쓰지 않고 수집 결과만 확인할 수 있으며, `npm run news:validate`로 저장된 뉴스 JSON의 필수값·HTTPS 링크·중복 ID를 검사할 수 있습니다.

### 주의

네이버 검색 API 결과는 사이트에서 `네이버 뉴스 검색 결과`로 명확히 표시하며, 원문 전체를 복사하거나 AI 학습 글로 자동 변환하지 않습니다. 기사 원문을 확인해 별도 학습 글을 작성할 때에는 기존 Markdown 작성·검증 절차를 따릅니다.
