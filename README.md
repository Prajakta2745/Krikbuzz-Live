# Krikbuzz Live — Every Ball. Every Fan. Every Insight.

A full-stack, production-quality AI-powered real-time cricket match centre redesigned with the **Midnight Stadium × Golden Scoreboard** theme (`#101D32`, `#172B45`, `#213D59`, `#F5B942`, `#63D7C0`). Powered by **Java 21 / Spring Boot 3.4**, **PostgreSQL + Flyway**, **Spring WebSocket** replay-safe streaming, multi-provider AI (**Gemini / Groq / OpenRouter** + grounded fallback), and a **Next.js 15** App Router frontend.

---

## Key Features

### 1. Fan-Facing Live Match Centre (`/`)
- **Three-column desktop layout**:
  - **Left:** Live ball-by-ball commentary timeline with filters (`All`, `Wickets`, `Fours`, `Sixes`, `Overs`) and AI badge.
  - **Center:** Full live scorecard (batting R/B/4s/6s/SR, bowling O/M/R/W/ECON, extras, partnership, Fall of Wickets, previous overs, innings switcher).
  - **Right:** Win probability meter, next-over prediction engine + live fan vote distribution, leaderboard preview, AI match insights, AI innings summary/recap, and fan chat preview.
- **Bottom responsive SVG analytics:** Run progression line chart, Over-by-over comparison bars, Run rate curve, Wicket timeline, **Pitch Map**, and **Wagon Wheel**.
- **Full working navigation** (sidebar + top bar + mobile drawer/bottom nav): Home, Live Matches, Fixtures, Series, Scorecard, Predictions, Leaderboard, Fan Chat, Ask AI, Statistics, Profile, and Scorer Panel.

### 2. Protected Scorer / Admin Panel (`/admin`)
- Strictly guarded by server-side `ROLE_ADMIN` checks (`/api/matches/{id}/scorer/**` and `/api/matches/{id}/simulate`).
- Orangefield-style scoring pad: `Wicket` (with dismissal selector), `0`, `1`, `2`, `3`, `4`, `6`, `Wide`, `No Ball`, `Bye`, `Leg Bye`.
- Active striker / non-striker / bowler selectors + one-click **Swap Strike**.
- Innings controls (`Start 2nd Inn`, `End Match`, `Reset`).
- **Undo last delivery** with automatic innings score recalculation and persistent `scoring_audit_logs` trail.
- Interactive **click-to-mark Pitch Map & Wagon Wheel** saved with each delivery.

### 3. Real-Time Engine & AI Suite
- Always-live `demo` match scheduler (`@Scheduled`, every 3s, DB-backed lease in `simulator_locks`).
- Race-free WebSocket `/ws?matchId=demo&since=<seq>` replay/live transition + `afterCommit` broadcast + `ball_undone`, `scoreboard_update`, `commentary_update`, `chat`, `leaderboard_updated`, `notification`, and `summary_ready` events.
- **Multi-provider AI abstraction:** Gemini (`v1beta/interactions`), Groq, OpenRouter, and strictly grounded fallback.
  1. Async **AI ball-by-ball commentary** (never blocks live score updates).
  2. Grounded **Ask the Match** chatbot with prompt-injection guard, player lookup, last-5-overs summary, and **Bonus Voice input / TTS read-aloud**.
  3. **AI Fan Chat Moderation** (HTTP 422 on abuse/spam + `5 msgs / 10s` HTTP 429 rate limit).
  4. **AI Innings Summary & Match Recap** generated asynchronously on innings/match completion.
  5. **AI Match Insights** separating calculated stats from interpretations.

### 4. Bonus Features
- **PWA & Offline Scorecard:** `manifest.json`, `sw.js` (caches shell + scoreboard/scorecard/balls + handles push events), `offline.html`, stale/offline indicator, catch-up banner.
- **Wicket Push Notifications:** `NotificationBell` permission/subscription flow persisted in `push_subscriptions`, deduplicated `notification_events` table.
- **Voice Ask the Match:** Web Speech API microphone capture + optional `speechSynthesis` voice reply.
- **AI Match Recap:** Generated automatically when an innings or match completes.

---

## Database Migrations (Flyway)
- `V1__init_schema.sql` — Core tables (`users`, `matches`, `balls`, `predictions`, `chat_messages`, `simulator_locks`).
- `V2__seed_demo_match.sql` — Seeds `demo` match and simulator lease.
- `V3__upgrade_scorecard_admin_push_ai.sql` — Adds series/venue/player tracking on `matches`, pitch/wagon/undo/commentarySource columns on `balls`, new tables (`scoring_audit_logs`, `ai_summaries`, `push_subscriptions`, `notification_events`), and seeds fixtures/series/completed match.

---

## Pre-Seeded Demo Accounts
| Role | Email | Password |
|---|---|---|
| **ADMIN** (Scorer) | `admin@krikbuzz.live` | `Admin@123` |
| **FAN** | `fan@krikbuzz.live` | `Fan@123` |

---

## Environment Variables (`backend/.env.example`)
- `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`
- `JWT_SECRET`, `JWT_EXPIRATION_MS`, `CORS_ALLOWED_ORIGINS`
- `SIMULATOR_ENABLED`, `SIMULATOR_INTERVAL_MS`, `SIMULATOR_MATCH_ID`, `SIMULATOR_LEASE_SECONDS`
- `AI_PROVIDER` (`gemini` | `groq` | `openrouter` | `fallback`)
- `GEMINI_API_KEY`, `GEMINI_MODEL` (`gemini-3.8-flash`)
- `GROQ_API_KEY`, `GROQ_MODEL` (`llama-3.3-70b-versatile`)
- `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` (`meta-llama/llama-3.3-70b-instruct`)
- `REDIS_ENABLED` (`false` by default; `true` enables Redis Pub/Sub fan-out)

---

## API Endpoints
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/signup` / `/login` | Public | JWT auth (signup always assigns `FAN`) |
| `GET` | `/api/matches` / `/api/series` | Public | Matches & grouped series |
| `GET` | `/api/matches/{id}/scoreboard` | Public | Compact live header snapshot |
| `GET` | `/api/matches/{id}/scorecard` | Public | Full batting/bowling scorecard, partnership, FoW |
| `GET` | `/api/matches/{id}/analytics` | Public | Win probability, graphs, wicket timeline, shot points, fan vote split |
| `GET` | `/api/matches/{id}/insights` | Public | Calculated stats + AI interpretations |
| `GET` | `/api/matches/{id}/summaries` | Public | Stored AI innings summaries & match recaps |
| `GET` | `/api/matches/{id}/balls?since=<seq>` | Public | Active deliveries with `seq > since` |
| `POST` | `/api/matches/{id}/predictions` | JWT | Submit over prediction (`0-5`, `6-10`, `11+`) |
| `GET` | `/api/matches/{id}/leaderboard` | Public | Ranked points & accuracy table |
| `GET` / `POST` | `/api/matches/{id}/chat` | Public / JWT | Match chat with AI moderation (422) & rate limit (429) |
| `POST` | `/api/matches/{id}/ask` | Public | Grounded Ask the Match AI |
| `POST` | `/api/matches/{id}/simulate` | `ADMIN` | Manual simulation trigger |
| `POST` | `/api/matches/{id}/scorer/ball` | `ADMIN` | Record manual delivery with pitch/wagon coords |
| `POST` | `/api/matches/{id}/scorer/undo` | `ADMIN` | Undo last delivery + audit log |
| `POST` | `/api/matches/{id}/scorer/swap-strike` | `ADMIN` | Swap striker / non-striker |
| `POST` | `/api/matches/{id}/scorer/players` | `ADMIN` | Select striker, non-striker, bowler |
| `POST` | `/api/matches/{id}/scorer/innings` | `ADMIN` | Start 2nd innings / Complete / Reset |
| `GET` | `/api/matches/{id}/scorer/roster` & `/audit` | `ADMIN` | Team rosters & scoring audit trail |
| `POST` | `/api/notifications/subscribe` / `/unsubscribe` | Public/JWT | Push alert subscription |
| `GET` | `/api/matches/{id}/notifications` | Public | Recent match alert events |
| `GET` | `/api/admin/overview` | `ADMIN` | Users, matches, WS clients, deliveries, chat, moderation, AI & DB health |
| `GET` | `/api/admin/users` | `ADMIN` | List registered users & roles |
| `PATCH` | `/api/admin/users/{userId}/role` | `ADMIN` | Promote/demote `FAN` ↔ `ADMIN` |
| `GET` | `/api/admin/moderation` | `ADMIN` | Blocked chat & rate-limit telemetry events |

---

## How to Run & Test

```powershell
# 1. Start PostgreSQL + Spring Boot backend (Docker Compose)
cd C:\Users\Dell\.gemini\antigravity\scratch\krikbuzz-live
docker compose up --build

# 2. Run backend tests (using Docker Maven if mvn isn't installed locally)
cd C:\Users\Dell\.gemini\antigravity\scratch\krikbuzz-live\backend
docker run --rm -v "${PWD}:/app" -w /app maven:3.9.9-eclipse-temurin-21-alpine mvn test

# 3. Start Next.js frontend
cd C:\Users\Dell\.gemini\antigravity\scratch\krikbuzz-live\frontend
Copy-Item .env.example .env.local
npm install
npm run type-check
npm run build
npm run dev
```

See [SCALING.md](SCALING.md) for the 100,000-concurrent-fan architecture plan.
