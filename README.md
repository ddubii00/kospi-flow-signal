# KOSPI Flow Signal

오전 투자주체별 수급을 분석해 KOSPI 지수 ETF의 `LONG`, `INVERSE`, `NO TRADE` 신호를 만드는 Signal Only 웹앱입니다. 시장 데이터 수집, 신호 계산, 저장, 알림을 분리해 실제 데이터가 연결되기 전에도 Mock/Manual 모드로 전략을 검증할 수 있습니다.

> 투자 주문 시스템이 아닙니다. 현재 기본 화면과 통계는 200거래일 합성 데이터입니다.

## 핵심 흐름

```text
Collector → POST /api/market/snapshot → Signal Engine → PostgreSQL
                                               ↓
                                      Notification Service → Telegram
                                               ↓
                           10:10 Confirmation → 15:10 Evaluation
```

- 10:00 KST 예비 신호, 기본 10분 뒤 확인
- KODEX 200(069500) / KODEX 인버스(114800), 설정에서 변경 가능
- 외국인 현물, 개인, 기관, 외국인 선물, 프로그램, 환율, breadth 사용
- Rule Based V1과 5개 비교 모델
- 최근 60일 rolling z-score. 각 시점보다 과거인 값만 사용
- 200거래일 합성 데이터, 수동 스냅샷, CSV import
- NotificationProvider, dry run, retry 3회, idempotency key 중복 방지
- PostgreSQL/Prisma 스키마와 Collector API

## 로컬 실행

Node.js 20.9 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local
npm run dev
```

`http://localhost:3000`에서 합성 데이터로 바로 실행됩니다. DB가 없어도 Dashboard, Manual, History, Performance, Model Comparison은 동작합니다.

검증:

```bash
npm run typecheck
npm test
npm run build
```

## 신호 방법론

Flow strength는 각 투자자 순매수 금액을 같은 시점 KOSPI 거래대금으로 나눕니다. 선물 계약수와 현물 금액은 직접 합산하지 않고 각각 rolling z-score로 표준화합니다.

Rule Based V1은 다음 요소를 대칭적으로 점수화합니다.

- 외국인 현물 z-score ±0.75: ±2점
- 개인 z-score는 역방향: ±2점
- 외국인 선물 z-score ±0.75: ±2점
- KOSPI 오전 수익률 ±0.15%: ±1점
- 원/달러 오전 방향: ±1점
- 프로그램 방향: ±1점
- 기관 방향: ±0.5점

현물과 선물 방향이 다르면 점수를 28% 낮추고 신뢰도를 `LOW`로 설정합니다. 기본 등급은 ±5에서 LONG/INVERSE, ±7에서 STRONG입니다.

## Look-ahead bias 방지

`rollingZScore`는 현재 인덱스 직전까지의 값만 사용합니다. 당일 종가·최종 수급·미래 환율은 신호 feature에 포함하지 않습니다. 종가 수익률은 성과평가 target으로만 사용합니다. 모델 비교는 시간 순서가 보존된 60일 warm-up 이후 구간을 대상으로 합니다.

## PostgreSQL / Prisma

Supabase, Neon 등 PostgreSQL URL을 설정합니다.

```bash
DATABASE_URL="postgresql://..."
npm run db:generate
npm run db:migrate
```

테이블: `MarketSnapshot`, `Signal`, `DailyResult`, `BacktestResult`, `NotificationLog`, `AppSetting`.

현재 배포본은 DB가 없는 Mock 모드에서도 완전히 동작합니다. Collector payload의 영속 저장은 `DATABASE_URL` 연결 후 `app/api/market/snapshot/route.ts`에 Prisma 저장 호출을 활성화하는 다음 단계입니다.

## Collector API

`POST /api/market/snapshot`에 `X-API-KEY` 헤더를 보냅니다. Payload는 Zod로 검증되며, `capturedAt`은 offset을 포함한 ISO timestamp여야 합니다. 키는 `COLLECTOR_API_KEY` 환경변수로만 관리합니다.

Kiwoom OpenAPI+는 Windows ActiveX Collector에서 실행하고 Vercel에서 직접 실행하지 않습니다. 공식 TR/schema가 제공되기 전에는 임의 endpoint를 구현하지 않으며 `KiwoomMarketDataProvider` 인터페이스만 둡니다.

## Telegram

1. BotFather로 Bot을 생성합니다.
2. Bot과 대화 또는 그룹 메시지를 시작합니다.
3. 공식 Bot API `getUpdates` 응답으로 Chat ID를 확인합니다.
4. 서버 환경변수를 설정합니다.

```env
TELEGRAM_ENABLED=true
TELEGRAM_DRY_RUN=true
TELEGRAM_BOT_TOKEN=server_only
TELEGRAM_CHAT_ID=server_only
```

처음에는 `TELEGRAM_DRY_RUN=true`로 테스트하십시오. Settings의 Telegram Test는 `POST /api/notifications/telegram/test`를 호출합니다. Token과 Chat ID에는 절대로 `NEXT_PUBLIC_` 접두사를 쓰지 않습니다.

Provider 구현:

- `DisabledNotificationProvider`
- `ConsoleNotificationProvider` (dry run)
- `TelegramNotificationProvider` (3회 exponential backoff)

동일 `tradeDate + signalType + modelVersion + confirmationState` 조합은 한 번만 전송합니다. 운영 환경에서는 `NotificationLog.idempotencyKey UNIQUE`로 serverless instance 사이의 중복도 차단합니다.

## CSV

[샘플 CSV](public/data/sample-kospi-flow.csv)를 내려받아 수동 데이터 화면에서 불러올 수 있습니다. 최소 필수 컬럼은 `tradeDate`, `foreignSpotNet`, `personalSpotNet`, `foreignFuturesNet`, `exitReturn`입니다.

## Vercel 배포

GitHub 저장소를 Vercel에 연결하고 Framework Preset을 Next.js로 설정합니다. 환경변수는 Project Settings에 서버 변수로 등록합니다. `DATABASE_URL`이 없으면 합성 데이터 모드로 배포됩니다. 서울 리전(`icn1`)을 사용합니다.

장시간 프로세스는 Vercel 함수에서 실행하지 않습니다. 10:00/10:10 이벤트는 외부 Collector snapshot 도착 또는 Vercel Cron이 짧은 Route Handler를 호출하는 형태로 구성합니다.

## 보안

- `.env*`는 `.gitignore` 처리하며 `.env.example`에는 이름만 둡니다.
- Telegram/Collector 비밀값을 브라우저 번들 또는 로그에 출력하지 않습니다.
- Collector API는 운영에서 API Key에 더해 HMAC, timestamp, replay window 적용을 권장합니다.
- 본 프로젝트에는 실제 증권사 주문 구현이 없습니다.

## 현재 미구현 및 다음 단계

- Kiwoom 공식 TR 확인 후 Windows Collector 구현
- PostgreSQL 연결 후 snapshot/signal/notification transaction 영속화
- 10:10 두 번째 snapshot을 이용한 confirmation event 저장
- 실데이터 CSV를 이용한 walk-forward 분석과 거래비용 반영
- Vercel Cron 또는 외부 Collector의 운영 스케줄러 연결
