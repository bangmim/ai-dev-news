# AI·경제 브리핑

AI·프론트엔드·모바일 개발 소식과 국내외 경제·주요 이슈를 원문 링크와 함께 정리하는 정적 사이트입니다.

## 로컬 실행

```bash
npm run dev
```

브라우저에서 `http://127.0.0.1:4173`을 엽니다.

## GitHub Pages

이 저장소는 별도 빌드 없이 루트의 `index.html`을 GitHub Pages로 게시합니다. `main` 브랜치에 반영되면 GitHub Actions가 정적 파일을 Pages artifact로 만들어 배포합니다.

초기 설정 후 저장소 Settings → Pages에서 Source가 `GitHub Actions`인지 확인하세요.

## 콘텐츠 업데이트

새로운 소식의 확인과 학습용 Markdown 작성은 Codex 대화에서 진행합니다. Codex가 먼저 새 소식과 근거를 보고하고, 사용자가 `올려줘`라고 승인한 경우에만 Markdown 수정, 검증, PR, `main` 머지를 진행합니다.

`main`에 머지되면 GitHub Pages가 자동 배포됩니다. 저장소에 OpenAI API Secret을 추가할 필요는 없습니다. 분야별 개발 소식 목록은 공식 RSS에서 하루 세 번 확인하며, 화면에는 `content/news-ko.json`에 한국어 요약이 있는 소식만 나옵니다. 자세한 운영 순서는 [`docs/CONTENT_WORKFLOW.md`](docs/CONTENT_WORKFLOW.md)를 참고하세요.
