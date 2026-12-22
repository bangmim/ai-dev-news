# 콘텐츠 업데이트 운영 흐름

학습 글은 GitHub Actions가 자동으로 게시하지 않습니다. 새로운 소식의 탐색과 글 작성은 Codex 대화에서 진행하고, 사용자가 게시를 승인한 경우에만 저장소를 변경합니다.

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
- 프론트엔드·앱 개발자에게 왜 중요한지(AI 소식만)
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
- 직군별 영향(AI 소식만)
- 바로 해볼 학습 순서
- 작은 실습
- 주의할 점
- 공식 출처

한 글이 국내 이슈·경제·국내주식·해외주식 중 여러 분야를 다루면 `content/index.json` 의 `highlights` 에 분야별 제목·요약·원문 링크를 따로 적습니다. 요약은 「무슨 일 → 배경 → 앞으로 볼 점」 순서로 250자 이상 쓰고, 문단은 빈 줄(`\n\n`)로 나눕니다. 연결한 원문에 있는 사실만 씁니다. 화면에는 분야마다 해당 내용만 표시됩니다.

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

이 구조에서는 저장소에 `OPENAI_API_KEY`를 등록할 필요가 없습니다. 글 작성은 Codex 대화에서 진행하고, GitHub Actions는 Pages 배포, 품질 검사, 개발 소식 링크 목록 수집만 담당합니다.

## 6. 개발 소식 자동 목록

「분야별 업데이트」의 AI, 프론트엔드, React Native·Expo, Android·iOS 는 공식 RSS에서 목록을 자동으로 모으고, 한국어 요약이 있는 소식만 표시합니다. 요약은 원문을 읽고 `content/news-ko.json`에 원문 주소를 키로 `feed`·`publishedAt`(`content/news.json` 값 그대로), 한국어 제목, 250자 이상의 요약을 씁니다. 저장한 소식은 RSS 목록에서 빠져도 「지난 글 모아보기」에 남습니다. 두 화면의 카드는 `script.js`의 `createNewsCard`·`createCategorySection` 한 틀을 함께 쓰므로, 모양은 여기와 `styles.css`의 `.category-news*`만 고칩니다. 요약이 없는 새 소식은 수집 로그에 나오고 화면에는 나오지 않습니다. 경제·주식·국내 이슈는 승인해 게시한 글만 표시합니다.

- 출처 목록: `scripts/news-feed.mjs`
- 실행: 한국시간 08:30, 12:30, 17:10 과 `main` 반영 때(GitHub 예약 실행은 늦어질 수 있음)
- 처리: `pages.yml` 이 수집 → 검사 → 배포를 한 번에 실행. 결과인 `content/news.json` 은 커밋하지 않음
- 일부 출처 실패: 현재 사이트에 있는 그 출처의 목록을 이어 쓰고 Actions 에 경고를 남김
- 모든 출처 실패: 예약 실행은 실패로 끝나고 기존 사이트를 유지함
- API 키: 필요 없음

로컬에서는 `npm run news:fetch` 로 목록을 만들고 `npm run dev` 로 확인합니다. `npm run news:dry-run` 은 파일을 쓰지 않고, `npm test` 는 네트워크 없이 변환 규칙을 검사합니다.

공개 저장소의 예약 실행은 60일 동안 저장소 활동이 없으면 꺼집니다. 꺼지면 Actions 화면에서 다시 켭니다.
