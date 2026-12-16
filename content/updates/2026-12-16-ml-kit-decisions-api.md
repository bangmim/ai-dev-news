---
id: "2026-12-16-ml-kit-decisions-api"
title: "ML Kit Decisions API Alpha: 간단한 AI 판단을 기기 안에서 처리합니다"
date: "2026-12-16"
updated_at: "2026-12-16"
category: "Android·모바일 AI"
categories: ["Android·모바일 AI", "AI 개발 도구"]
learning_goal: "온디바이스 AI 판단과 클라우드 생성형 AI를 어떤 기준으로 나눌지 이해합니다."
reading_time: 7
importance: "high"
source_name: "Android Developers 공식 블로그"
source_url: "https://developer.android.com/blog/posts/fast-calibrated-on-device-decisions-ml-kit-decisions-api"
tags: [ML Kit, Gemini Nano, Android AICore, 온디바이스 AI]
status: "alpha"
source_type: "official"
source_checked_at: "2026-12-16"
novelty_type: "new"
duplicate_keys: ["ml-kit-decisions-api", "gemini-nano-4-decisions", "on-device-decision-alpha"]
---

## 한줄 요약

ML Kit Decisions API(엠엘 키트 디시전스 에이피아이, 기기 안에서 예·아니오·분류·점수 판단을 수행하는 API)가 Alpha 단계로 공개됐습니다.

## 무엇이 바뀌었나요?

기존 생성형 AI는 긴 문장을 만들거나 복잡한 답변을 생성하는 데 적합했습니다. 새 API는 앱이 빠르게 결정을 내려야 하는 짧은 작업에 초점을 둡니다.

- 예/아니오: 이 메시지에 오늘 답변해야 하는가?
- 선택: 영수증은 식비·교통비·비품 중 어디에 해당하는가?
- 점수: 사진이 얼마나 읽기 쉬운가?
- 확률과 confidence(컨피던스, 판단 확신도)를 함께 반환합니다.
- Gemini Nano 4와 Android AICore를 기반으로 기기에서 처리합니다.
- 대부분의 지원 기기에서 수백 밀리초 수준의 판단을 목표로 합니다.

## 용어부터 이해하기

- **On-device AI(온디바이스 에이아이)**: 서버가 아니라 사용자의 기기에서 실행되는 AI입니다.
- **ML Kit Decisions API(엠엘 키트 디시전스 에이피아이)**: 제한된 질문에 대해 빠르게 판단 결과를 반환하는 Android API입니다.
- **Gemini Nano(제미나이 나노)**: Android 기기 안에서 실행되는 소형 AI 모델입니다.
- **Android AICore(안드로이드 에이아이 코어)**: Android에서 온디바이스 생성형 AI 기능을 관리하는 시스템 구성요소입니다.
- **Fallback(폴백)**: 기능을 사용할 수 없을 때 다른 처리 방식으로 전환하는 예비 경로입니다.

## 왜 중요한가요?

모든 문제에 클라우드 AI를 호출할 필요는 없습니다. 영수증 사진이 흐린지, 사용자가 어떤 카테고리를 선택했는지, 메시지가 긴급한지만 판단하면 되는 경우에는 기기 안에서 처리하는 편이 빠르고 개인정보 보호에도 유리할 수 있습니다.

예를 들어 Linkting에 이미지 업로드 전 검사를 넣는다면 다음처럼 나눌 수 있습니다.

```text
사진 선명도 확인 → 기기 안에서 판단
불확실한 사진 → 사용자에게 다시 촬영 요청
복잡한 문서 해석 → 필요할 때만 서버 AI 호출
```

다만 이 API는 현재 Alpha(알파, 실험 초기 단계)입니다. 지원 기기에서만 동작할 수 있고, 포그라운드 실행 제약과 `NOT_AVAILABLE`, `BUSY`, `REQUEST_TOO_LARGE` 같은 예외 처리가 필요합니다.

## 바로 해볼 학습 순서

1. 서버 AI 호출이 꼭 필요한 작업과 단순 판단 작업을 분리합니다.
2. 개인정보가 기기 밖으로 나가도 되는지 정책을 확인합니다.
3. 지원 기기 여부와 모델 다운로드 상태를 확인합니다.
4. confidence가 낮을 때 사용자 확인 또는 서버 처리로 전환합니다.
5. 네트워크 없음·모델 없음·처리 실패 상황을 테스트합니다.

## 작은 실습

앱에 이미지 업로드가 있다면 먼저 “사진이 충분히 선명한가?”라는 단일 판단만 실험 대상으로 정합니다. 성공·실패만 보지 말고 confidence 기준을 정해 애매한 결과를 재촬영 안내로 보내는 흐름을 설계해 보세요.

```text
confidence >= 0.8 → 업로드 허용
0.5 <= confidence < 0.8 → 사용자에게 확인
confidence < 0.5 → 다시 촬영 안내
기능 미지원·오류 → 기존 규칙 또는 서버 처리로 전환
```

## 주의할 점

- Alpha API이므로 운영 핵심 기능에 바로 의존하지 마세요.
- AI 판단 결과를 보안·결제·신원 확인의 유일한 근거로 사용하지 마세요.
- 지원되지 않는 기기와 오래된 Android 버전에 대한 fallback을 반드시 준비하세요.
- 카메라 이미지와 로그가 외부로 전송되는지 사용자에게 알리고 최소한으로 수집하세요.

## 출처

- [ML Kit Decisions API 공식 발표](https://developer.android.com/blog/posts/fast-calibrated-on-device-decisions-ml-kit-decisions-api)

