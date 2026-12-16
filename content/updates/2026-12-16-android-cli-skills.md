---
id: "2026-12-16-android-cli-skills"
title: "Android CLI: AI가 화면 검증과 실기기 분석까지 돕기 시작했습니다"
date: "2026-12-16"
updated_at: "2026-12-16"
category: "Android·AI 개발 도구"
categories: ["Android·AI 개발 도구", "코딩 에이전트"]
learning_goal: "AI 에이전트가 Android 화면·실기기·오류 정보를 활용해 검증하는 개발 흐름을 이해합니다."
reading_time: 8
importance: "high"
source_name: "Android Developers 공식 블로그"
source_url: "https://developer.android.com/blog/posts/android-cli-skills-compose-previews-crashlytics-profiling"
tags: [Android CLI, Codex, Crashlytics, Compose, AI 개발 도구]
status: "verified"
source_type: "official"
source_checked_at: "2026-12-16"
novelty_type: "new"
duplicate_keys: ["android-cli-compose-preview", "android-cli-crashlytics", "android-cli-2026-12-15"]
---

## 한줄 요약

Android CLI가 코드 작성뿐 아니라 Compose 화면 확인, 실제 기기 테스트, Crashlytics 오류 분석, 성능 측정까지 AI 에이전트가 이어서 수행할 수 있도록 기능을 넓혔습니다.

## 무엇이 바뀌었나요?

Android CLI(안드로이드 씨엘아이, Android 개발 도구를 명령어로 다루는 도구)의 2026년 12월 업데이트에는 다음 기능이 포함됐습니다.

- `android preview`: Jetpack Compose 화면을 에뮬레이터 없이 PNG와 컴포넌트 트리 JSON으로 렌더링합니다.
- `android signals`: Firebase Crashlytics(파이어베이스 크래시리틱스, 앱 오류 수집 서비스)의 크래시·ANR 정보를 에이전트가 조회합니다.
- `android device remote`: 원격 실제 기기를 예약해 테스트할 수 있습니다.
- `android input`: 좌표가 아니라 접근성 텍스트·ID로 탭, 스크롤, 입력을 수행합니다.
- `android profiler`와 `android analyze`: 성능 추적, 힙 덤프, APK·AAB·R8 분석을 지원합니다.
- Codex, Claude Code, Antigravity용 공식 플러그인과 40개 이상의 Android 스킬이 제공됩니다.

## 용어부터 이해하기

- **Android CLI(안드로이드 씨엘아이)**: Android 빌드·테스트·분석 기능을 터미널에서 사용하는 명령줄 도구입니다.
- **Compose Preview(컴포즈 프리뷰)**: Jetpack Compose UI를 실제 앱 실행 전에 미리 렌더링해 보는 기능입니다.
- **Crashlytics(크래시리틱스)**: 실제 사용자 앱에서 발생한 충돌과 오류를 수집하는 Firebase 도구입니다.
- **ANR(에이엔알)**: Application Not Responding의 약자로, 앱이 일정 시간 응답하지 않는 상태입니다.
- **Accessibility selector(접근성 셀렉터)**: 화면 좌표 대신 텍스트나 접근성 ID로 UI 요소를 찾는 방식입니다.

## 왜 중요한가요?

AI 코딩 도구는 코드를 작성하는 것만으로는 실제 개발 시간을 충분히 줄이지 못합니다. 화면이 의도대로 보이는지, 실제 기기에서 문제가 재현되는지, 배포 후 어떤 오류가 생겼는지까지 확인해야 하기 때문입니다.

이번 업데이트는 에이전트가 다음 흐름을 하나의 작업으로 연결할 수 있게 합니다.

```text
코드 수정 → 화면 렌더링 → 실제 기기 조작 → 크래시 분석 → 수정 확인
```

Linkting처럼 React Native와 Expo를 사용하는 프로젝트에서는 Android CLI가 화면 코드 자체를 대신하는 도구는 아닙니다. 대신 `prebuild` 이후의 Android 네이티브 문제, 접근성 회귀, 빌드 산출물 분석을 확인하는 보조 도구로 보는 것이 적절합니다.

## 바로 해볼 학습 순서

1. Android CLI가 지원하는 명령과 로그인 방식을 확인합니다.
2. Android 실기기 또는 테스트용 원격 기기를 준비합니다.
3. Android 화면에서 반복 검증이 필요한 흐름을 한 가지 고릅니다.
4. 좌표 클릭 대신 텍스트·접근성 ID 기반 조작이 가능한지 확인합니다.
5. 앱 오류와 ANR을 수집할 때 개인정보가 포함되지 않는지 점검합니다.
6. React Native·Expo 프로젝트에서는 네이티브 오류 분석에만 제한적으로 적용합니다.

## 작은 실습

Android 네이티브 화면을 관리하는 프로젝트라면 다음처럼 Compose Preview와 접근성 기반 검증을 먼저 실험해 볼 수 있습니다.

```bash
android update
android preview list
android preview render --fqn your.package.YourPreview
```

React Native·Expo 프로젝트라면 먼저 Android Debug 빌드와 실기기 로그를 확인한 뒤, 네이티브 모듈에서 발생한 오류인지 JavaScript 화면에서 발생한 오류인지 분리해 보세요.

## 주의할 점

- Android CLI 기능과 스킬의 지원 범위는 프로젝트·기기·로그인 상태에 따라 다를 수 있습니다.
- Crashlytics 데이터를 AI에게 전달할 때 사용자 식별정보와 민감한 로그가 포함되지 않도록 필터링해야 합니다.
- AI가 통과했다고 보고해도 실제 출시 전에는 사람이 핵심 사용자 흐름을 확인해야 합니다.
- React Native 앱에 Android 전용 도구를 적용할 때 Web·iOS 동작을 함께 확인해야 합니다.

## 출처

- [Android CLI와 Android 스킬 공식 업데이트](https://developer.android.com/blog/posts/android-cli-skills-compose-previews-crashlytics-profiling)

