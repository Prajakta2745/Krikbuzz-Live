# Krikbuzz Live — Real-Time Cricket Match Centre with AI

A full-stack, production-ready cricket match centre featuring a **Java 21 / Spring Boot 3.4** backend, **PostgreSQL + Flyway** persistence, **Spring WebSocket** replay-safe live streaming, an always-live centralized match simulator, **Gemini / Groq AI** commentary, grounded **Ask the Match**, AI-moderated fan chat, over prediction engine, live leaderboard, and a **Next.js 15 Neon Stadium** PWA frontend.

---

## Architecture

```
krikbuzz-live/
├── backend/                     # Java 21 + Spring Boot 3.4 + Maven + Flyway + PostgreSQL
│   └── src/main/java/com/krikbuzz/live/
│       ├── config/              # Async, CORS, Jackson, Scheduling, WebSocket, Redis Pub/Sub
│       ├── controller/          # Health, Auth, Match, Prediction, Leaderboard, Chat, AskMatch, Simulator
│       ├── service/             # Service interfaces
│       ├── service/impl/        # Business logic implementations
│       ├── repository/          # Spring Data JPA repositories
│       ├── entity/              # User, Match, Ball, Prediction, ChatMessage, SimulatorLock
│       ├── dto/                 # Strict API request/response records
│       ├── security/            # JWT filter, JwtService, SecurityFilterChain, BCrypt, RBAC
│       ├── websocket/           # Race-free replay/live state machine broadcaster
│       ├── simulator/           # Centralized @Scheduled demo match engine + DB lease
│       ├── ai/                  # Gemini Interactions API, Groq API, fallback router & context builder
│       ├── exception/           # @RestControllerAdvice global handler
│       ├── util/                # CricketMath & sliding-window ChatRateLimiter
│       └── validation/          # @ValidBucket validator (0-5, 6-10, 11+)
├── frontend/                    # Next.js 15 App Router + TypeScript + Tailwind + Framer Motion + PWA
│   ├── public/                  # manifest.json, sw.js, offline.html, SVG icons
│   └── src/
│       ├── app/                 # Root layout, Neon Stadium dashboard, /login, /signup
│       ├── components/          # Header, Scoreboard, CommentaryTicker, BallFeed, PredictionPanel,
│       │                        # FanChat, AskMatchSheet, LeaderboardPanel, AuthModal, BottomNav
│       ├── hooks/               # useMatchWebSocket (replay + haptics), useOnlineStatus, useHaptics
│       ├── lib/                 # API client, config, offlineCache, utils
│       ├── store/               # Zustand auth & match stores
│       └── types/               # Shared TypeScript contracts
├── docker-compose.yml           # Local PostgreSQL 16 + Spring Boot backend
└── render.yaml                  # Render Blueprint deployment config
```

---

## Neon Stadium Design System

- Primary Background: `#0F172A`
- Secondary Background: `#111827`
- Card Background: `#1E293B`
- Electric Green: `#22C55E`
- Wicket Red: `#EF4444`
- AI Purple: `#8B5CF6`
- Primary Text: `#F8FAFC`
- Secondary Text: `#94A3B8`
- Border: `#334155`
- Typography: `Inter` (UI) + `Rajdhani` (scores & tabular stats)

---

## Pre-Seeded Demo Accounts

| Role | Email | Password | Capabilities |
|---|---|---|---|
| **ADMIN** | `admin@krikbuzz.live` | `Admin@123` | Full access + manual `POST /api/matches/{id}/simulate` |
| **FAN** | `fan@krikbuzz.live` | `Fan@123` | Predictions, live chat, Ask the Match, leaderboard |

New signups via `POST /api/auth/signup` are **always assigned `FAN`** regardless of any role sent in the request body.

---

## Quick Start (Local)

### 1. Start PostgreSQL & Backend
```bash
# Option A: Docker Compose (starts PostgreSQL 16 + Spring Boot backend)
docker compose up --build

# Option B: Run PostgreSQL via Docker, run Spring Boot with Maven
docker compose up -d postgres
cd backend
mvn spring-boot:run
```
Flyway automatically creates the schema (`V1__init_schema.sql`) and seeds the `demo` match (`V2__seed_demo_match.sql`). The centralized simulator begins bowling automatically every 3 seconds even when zero clients are connected.

### 2. Run the Next.js Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Open `http://localhost:3000`.

---

## Environment Variables

### Backend (`backend/.env.example`)
| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `jdbc:postgresql://localhost:5432/krikbuzz_live` | PostgreSQL / Neon JDBC URL |
| `DATABASE_USERNAME` | `postgres` | DB username |
| `DATABASE_PASSWORD` | `postgres` | DB password |
| `JWT_SECRET` | dev fallback | Secret key (32+ chars / 256-bit) |
| `JWT_EXPIRATION_MS` | `86400000` | JWT TTL (24h) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Comma-separated allowed origins |
| `SIMULATOR_ENABLED` | `true` | Enables centralized demo match scheduler |
| `SIMULATOR_INTERVAL_MS` | `3000` | Ball generation interval (ms) |
| `AI_PROVIDER` | `gemini` | `gemini`, `groq`, or `fallback` |
| `GEMINI_API_KEY` | empty | Google Gemini API key (uses Interactions API `v1beta/interactions`) |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Gemini model ID |
| `GROQ_API_KEY` | empty | Groq API key (OpenAI-compatible endpoint) |
| `GROQ_MODEL` | `llama-3.3-70b-versatile` | Groq model ID |
| `REDIS_ENABLED` | `false` | Optional Redis Pub/Sub horizontal WS fanout |

> **AI Fallback:** When neither `GEMINI_API_KEY` nor `GROQ_API_KEY` is set, the backend automatically uses a deterministic, strictly grounded development fallback for commentary, moderation (with profanity/spam pre-filter), and Ask the Match. Live ball broadcasting is **never** blocked by AI calls (commentary runs `@Async` after DB commit).

### Frontend (`frontend/.env.example`)
| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` | Spring Boot REST base URL |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:8080/ws` | Spring Boot WebSocket endpoint |
| `NEXT_PUBLIC_DEFAULT_MATCH_ID` | `demo` | Default match shown on load |

---

## REST API Contract

| Method | Endpoint | Auth | Response / Notes |
|---|---|---|---|
| `GET` | `/api/health` | Public | `{"status":"ok"}` |
| `POST` | `/api/auth/signup` | Public | `{"token":"...","user":{...}}` (always `FAN`) |
| `POST` | `/api/auth/login` | Public | `{"token":"...","user":{...}}` |
| `GET` | `/api/matches` | Public | `{"matches":[...]}` |
| `GET` | `/api/matches/{id}/scoreboard` | Public | Current scoreboard snapshot |
| `GET` | `/api/matches/{id}/balls?since=<seq>` | Public | `{"balls":[...]}` ordered ascending by `seq` |
| `POST` | `/api/matches/{id}/predictions` | JWT | `{innings, over, bucket}` (`0-5`, `6-10`, `11+`); unique per user/innings/over; locked once over begins |
| `GET` | `/api/matches/{id}/predictions/me` | JWT | Current user's predictions |
| `GET` | `/api/matches/{id}/leaderboard` | Public | Ranked standings (`+10` exact, `+3` adjacent, `0` miss) |
| `GET` | `/api/matches/{id}/chat` | Public | Recent approved fan chat messages |
| `POST` | `/api/matches/{id}/chat` | JWT | Rate limit `5/10s` (`429`), AI moderation (`422`), broadcasts approved messages via WS |
| `POST` | `/api/matches/{id}/ask` | Public | `{question}` → `{"answer":"..."}` grounded strictly in PostgreSQL match JSON |
| `POST` | `/api/matches/{id}/simulate` | `ADMIN` | Manually simulates 1–30 deliveries |

---

## WebSocket Reliability & Replay Strategy

Endpoint: `ws://localhost:8080/ws?matchId=demo&since=123`

1. Each delivery has a monotonically increasing `seq` persisted with `UNIQUE (match_id, seq)` and broadcast only inside a Spring `afterCommit` hook.
2. When a client connects, `MatchEventBroadcaster` registers it in `REPLAYING` mode with an attached `ConcurrentLinkedQueue` **before** querying PostgreSQL.
3. Missing deliveries (`seq > since`) are streamed in ascending order.
4. Under the session's lock, queued live deliveries are drained (deduplicating `seq <= lastSentSeq`) and the session atomically switches to `LIVE` mode.
5. `replay_complete` triggers the frontend's catch-up notification banner.

---

## Running Automated Tests

### Backend (JUnit 5, MockMvc, H2 PG-mode, 50-client WebSocket load test)
```bash
cd backend
mvn test
```
Tests cover:
- `AuthAndSecurityIntegrationTest` — signup role hardening, JWT validation, 401/403 RBAC, admin simulation
- `CricketLogicAndSequenceTest` — legal vs illegal deliveries, overs, run rate, sequence replay
- `PredictionEngineTest` — locking, duplicate constraint, exact/adjacent/miss scoring, leaderboard
- `ChatModerationAndRateLimitTest` — HTTP 422 moderation rejection, HTTP 429 5-in-10s rate limit
- `AskMatchGroundingTest` — strictly grounded answers + exact unavailable fallback message
- `WebSocketLoadAndReplayTest` — 50 concurrent WebSocket clients receiving every ball once in exact ascending order

### Frontend Type Check & Production Build
```bash
cd frontend
npm run type-check
npm run build
```

---

## Deployment Guide

### Database: Neon PostgreSQL
1. Create a Neon project and database named `krikbuzz_live`.
2. Copy the JDBC connection string: `jdbc:postgresql://<host>/krikbuzz_live?sslmode=require`.

### Backend: Render / Railway
1. Connect this repository using `render.yaml` (Docker build in `backend/`).
2. Set `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `CORS_ALLOWED_ORIGINS` (your Vercel URL), and `GEMINI_API_KEY` (or `GROQ_API_KEY`).
3. Health check path is `/api/health`.

### Frontend: Vercel
1. Import the repository with **Root Directory** set to `frontend`.
2. Set environment variables:
   - `NEXT_PUBLIC_API_URL=https://<your-backend>.onrender.com`
   - `NEXT_PUBLIC_WS_URL=wss://<your-backend>.onrender.com/ws`
   - `NEXT_PUBLIC_DEFAULT_MATCH_ID=demo`
3. Deploy!

---

## Cleanup Note
An accidental comment-only file exists at `backend/src/main/java/com/krikbuzz/live/dto/chat;ChatRequest.java` (it contains only a comment and compiles no classes; the active class is `dto/chat/ChatRequest.java`). You can safely remove it locally.
