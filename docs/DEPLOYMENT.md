# GitHub Pages 배포 안내

이 사이트는 루트의 정적 HTML을 GitHub Actions로 배포합니다.

## 처음 한 번 확인할 설정

1. 저장소의 `Settings` → `Pages`로 이동합니다.
2. `Build and deployment`의 Source를 `GitHub Actions`로 선택합니다.
3. `main`에 변경이 올라가면 `Deploy GitHub Pages` workflow가 실행되는지 확인합니다.

## 콘텐츠 업데이트 원칙

- 공식 문서와 신뢰할 만한 보조 자료를 교차검증합니다.
- 이전 게시물과 제목·핵심 주장·원문 URL을 비교해 중복을 제외합니다.
- 학습 글은 검토된 정적 콘텐츠만 게시합니다. 개발 소식 링크 목록은 배포할 때 공식 RSS에서 만들며, 브라우저에서 외부 사이트를 직접 읽지 않습니다.
- API 키, 환경변수, 내부 운영 문서를 저장소에 추가하지 않습니다.
