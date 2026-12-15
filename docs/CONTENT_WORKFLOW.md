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
