# AI 개발 브리핑

프론트엔드, React Native, Expo, Android 개발자를 위한 AI 소식 정적 사이트입니다.

## 로컬 실행

```bash
npm run dev
```

브라우저에서 `http://127.0.0.1:4173`을 엽니다.

## GitHub Pages

이 저장소는 별도 빌드 없이 루트의 `index.html`을 GitHub Pages로 게시합니다. `main` 브랜치에 반영되면 GitHub Actions가 정적 파일을 Pages artifact로 만들어 배포합니다.

초기 설정 후 저장소 Settings → Pages에서 Source가 `GitHub Actions`인지 확인하세요.

## 자동 뉴스 업데이트

`.github/workflows/update-news.yml`이 한국 시간 기준 오전 8시 30분, 오후 12시 30분, 오후 5시에 실행됩니다. 공식 RSS/Atom 피드에서 새 항목을 확인하고, 기존 Markdown의 제목·원문 URL과 비교한 뒤 새 내용만 학습형 Markdown으로 생성합니다.

자동화 활성화 전 저장소 Settings → Secrets and variables → Actions에 `OPENAI_API_KEY` Secret을 추가해야 합니다. 선택적으로 `OPENAI_MODEL` Repository Variable을 지정할 수 있습니다.

AI 생성 단계는 저장소 읽기 권한만 가지며, Markdown·URL·비밀정보 검증을 통과한 결과만 게시 단계가 `main`에 반영합니다. 새 내용이 없으면 커밋하지 않습니다.
