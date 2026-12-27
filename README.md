# 🏏 Krikbuzz Live — Every Ball. Every Fan. Every Insight.

A full-stack, AI-powered, real-time cricket match centre that brings live scores, ball-by-ball commentary, match analytics, AI insights, predictions, and fan engagement together in one platform.

🌐 **Live Website:** [https://krikbuzz-live-virid-nu.vercel.app/](https://krikbuzz-live-virid-nu.vercel.app/)

**Tech Stack:** Java 21 · Spring Boot 3.4 · PostgreSQL · Flyway · Spring WebSocket · Next.js 15 · TypeScript · AI Integration

---

## 🚀 Live Deployment

| Component | Technology | Deployment |
|---|---|---|
| Frontend | Next.js 15 | Vercel |
| Backend | Spring Boot 3.4 | Render |
| Database | PostgreSQL | Render |
| Real-time communication | Spring WebSocket | Render |
| Database migrations | Flyway | Backend startup |

- **Frontend:** [Krikbuzz Live](https://krikbuzz-live-virid-nu.vercel.app/)
- **Backend:** [Render API](https://krikbuzz-live-q2sx.onrender.com)
- **Health Check:** [Backend Health](https://krikbuzz-live-q2sx.onrender.com/actuator/health)

> Note: The backend runs on Render's free instance, which may spin down after inactivity. The first request after inactivity can take longer.

---

## ✨ Key Features

### 1. Fan-Facing Live Match Centre (`/`)

- Three-column desktop layout:
  - **Left:** Live ball-by-ball commentary timeline with filters (All, Wickets, Fours, Sixes, Overs).
  - **Center:** Complete live scorecard with batting, bowling, extras, partnerships, Fall of Wickets, previous overs, and innings switcher.
  - **Right:** Win probability, next-over predictions, fan voting, leaderboard preview, AI match insights, innings summaries, and fan chat.
- Responsive SVG analytics:
  - Run progression chart
  - Over-by-over comparison
  - Run rate curve
  - Wicket timeline
  - Pitch Map
  - Wagon Wheel
- Navigation includes Home, Live Matches, Fixtures, Series, Scorecard, Predictions, Leaderboard, Fan Chat, Ask AI, Statistics, Profile, and Scorer Panel.

### 2. Protected Scorer / Admin Panel (`/admin`)

- Role-based access with `ROLE_ADMIN` authorization.
- Interactive scoring pad:
  - Wicket with dismissal selection
  - 0, 1, 2, 3, 4, 6
  - Wide, No Ball, Bye, Leg Bye
- Striker, non-striker, and bowler selection.
- One-click Swap Strike.
- Innings controls: Start 2nd Innings, End Match, Reset.
- Undo last delivery with automatic score recalculation.
- Persistent scoring audit logs.
- Interactive Pitch Map and Wagon Wheel saved with deliveries.

### 3. Real-Time Cricket Engine

- Automated `demo` match simulation.
- Scheduled ball generation every 3 seconds.
- Database-backed simulator lease to prevent duplicate simulation.
- Spring WebSocket live score streaming.
- Replay-safe connection and delivery synchronization.
- Supports events including:
  - `scoreboard_update`
  - `commentary_update`
  - `ball_undone`
  - `chat`
  - `leaderboard_updated`
  - `notification`
  - `summary_ready`

### 4. AI-Powered Features

Multi-provider AI integration:

- Google Gemini
- Groq
- OpenRouter
- Grounded fallback responses

Features include:

1. **AI Ball-by-Ball Commentary:** Asynchronous AI-generated match commentary.
2. **Ask the Match:** Cricket-focused chatbot with player lookup and last-five-overs summaries.
3. **Voice Interaction:** Voice input and text-to-speech responses.
4. **AI Chat Moderation:** Spam and abusive-message detection with rate limiting.
5. **AI Innings Summary:** Automatically generated innings summaries and match recaps.
6. **AI Match Insights:** Separates calculated statistics from AI interpretations.

### 5. Bonus Features

- **PWA & Offline Scorecard:** Service worker, manifest, offline page, cached scoreboard, and offline indicators.
- **Push Notifications:** Wicket alerts and notification subscriptions.
- **Voice Ask the Match:** Web Speech API and speech synthesis.
- **Fan Chat:** Real-time match discussion.
- **Predictions & Leaderboard:** Fan predictions, scoring, rankings, and accuracy tracking.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 15, React, TypeScript |
| Backend | Java 21, Spring Boot 3.4 |
| Security | Spring Security, JWT, Role-Based Access |
| Database | PostgreSQL |
| ORM | Spring Data JPA, Hibernate |
| Migrations | Flyway |
| Real-time | Spring WebSocket |
| AI | Gemini, Groq, OpenRouter |
| Charts | Responsive SVG Analytics |
| PWA | Service Worker, Web App Manifest |
| Build Tools | Maven, npm |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

---

## 🗄️ Database Migrations (Flyway)

| Migration | Description |
|---|---|
| `V1__init_schema.sql` | Core tables: users, matches, balls, predictions, chat messages, simulator locks. |
| `V2__seed_demo_match.sql` | Seeds the demo match and simulator lease. |
| `V3__upgrade_scorecard_admin_push_ai.sql` | Adds series, venue, player tracking, scoring audit logs, AI summaries, push subscriptions, and notification events. |

---

## 👤 Pre-Seeded Demo Accounts

| Role | Email | Password |
|---|---|---|
| ADMIN (Scorer) | `admin@krikbuzz.live` | `Admin@123` |
| FAN | `fan@krikbuzz.live` | `Fan@123` |

> These are development/demo credentials. Do not use default credentials in production. Change or disable them before exposing an administrator account publicly.

---

## ⚙️ Environment Variables

Configure environment variables locally using `.env` files and configure production variables through your hosting providers.

### Backend

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL JDBC connection URL |
| `DATABASE_USERNAME` | Database username |
| `DATABASE_PASSWORD` | Database password |
| `SPRING_PROFILES_ACTIVE` | Spring profile (`prod` for production) |
| `JWT_SECRET` | Secure JWT signing secret |
| `JWT_EXPIRATION_MS` | JWT expiration duration |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origin |
| `SIMULATOR_ENABLED` | Enable or disable match simulation |
| `SIMULATOR_INTERVAL_MS` | Simulator interval |
| `SIMULATOR_MATCH_ID` | Match ID for simulation |
| `SIMULATOR_LEASE_SECONDS` | Simulator lease duration |
| `AI_PROVIDER` | `gemini`, `groq`, `openrouter`, or `fallback` |
| `GEMINI_API_KEY` | Gemini API key |
| `GEMINI_MODEL` | Gemini model |
| `GROQ_API_KEY` | Groq API key |
| `GROQ_MODEL` | Groq model |
| `OPENROUTER_API_KEY` | OpenRouter API key |
| `OPENROUTER_MODEL` | OpenRouter model |
| `REDIS_ENABLED` | Enable Redis Pub/Sub (default: false) |

### Frontend

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API base URL |
| `NEXT_PUBLIC_WS_URL` | WebSocket connection URL |
| `NEXT_PUBLIC_DEFAULT_MATCH_ID` | Default match ID (`demo`) |

> Never commit real API keys, database passwords, or JWT secrets to GitHub.

---

## 🔌 API Endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/signup` | Public | Register fan account |
| POST | `/api/auth/login` | Public | JWT authentication |
| GET | `/api/matches` | Public | List matches |
| GET | `/api/series` | Public | List series |
| GET | `/api/matches/{id}/scoreboard` | Public | Live scoreboard |
| GET | `/api/matches/{id}/scorecard` | Public | Full scorecard |
| GET | `/api/matches/{id}/analytics` | Public | Match analytics |
| GET | `/api/matches/{id}/insights` | Public | AI insights |
| GET | `/api/matches/{id}/summaries` | Public | AI summaries and recaps |
| GET | `/api/matches/{id}/balls` | Public | Ball-by-ball deliveries |
| POST | `/api/matches/{id}/predictions` | JWT | Submit prediction |
| GET | `/api/matches/{id}/leaderboard` | Public | Leaderboard |
| GET / POST | `/api/matches/{id}/chat` | Public / JWT | Match chat |
| POST | `/api/matches/{id}/ask` | Public | Ask the Match AI |
| POST | `/api/matches/{id}/simulate` | ADMIN | Trigger simulation |
| POST | `/api/matches/{id}/scorer/ball` | ADMIN | Record delivery |
| POST | `/api/matches/{id}/scorer/undo` | ADMIN | Undo delivery |
| POST | `/api/matches/{id}/scorer/swap-strike` | ADMIN | Swap strike |
| POST | `/api/matches/{id}/scorer/players` | ADMIN | Select players |
| POST | `/api/matches/{id}/scorer/innings` | ADMIN | Manage innings |
| GET | `/api/matches/{id}/scorer/roster` | ADMIN | Team rosters |
| GET | `/api/matches/{id}/scorer/audit` | ADMIN | Scoring audit trail |
| POST | `/api/notifications/subscribe` | Public / JWT | Subscribe to notifications |
| POST | `/api/notifications/unsubscribe` | Public / JWT | Unsubscribe |
| GET | `/api/matches/{id}/notifications` | Public | Match notifications |
| GET | `/api/admin/overview` | ADMIN | Admin dashboard overview |
| GET | `/api/admin/users` | ADMIN | Manage users |
| PATCH | `/api/admin/users/{userId}/role` | ADMIN | Update user role |
| GET | `/api/admin/moderation` | ADMIN | Moderation events |

---

## 💻 How to Run Locally

### Prerequisites

- Java 21
- Node.js and npm
- PostgreSQL
- Maven
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Prajakta2745/Krikbuzz-Live.git
cd Krikbuzz-Live
```

### 2. Start the backend

Configure your PostgreSQL database and backend environment variables, then run:

```bash
cd backend
mvn clean install
mvn spring-boot:run
```

Backend runs at:

`http://localhost:8080`

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create `.env.local` and configure:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_WS_URL=ws://localhost:8080/ws
NEXT_PUBLIC_DEFAULT_MATCH_ID=demo
```

Run the frontend:

```bash
npm run type-check
npm run build
npm run dev
```

Frontend runs at:

`http://localhost:3000`

### 4. Run backend tests

```bash
cd backend
mvn clean test
```

---

## 📈 Future Improvements

- Support for multiple concurrent live matches.
- Enhanced real-world cricket data integrations.
- Advanced player performance analytics.
- Improved scalability for large fan audiences.
- Expanded AI-powered match predictions.
- Additional notification and fan engagement features.

---

## 👩‍💻 Author

**Prajakta Patil**

- GitHub: [Prajakta2745](https://github.com/Prajakta2745)
- Project: [Krikbuzz Live](https://github.com/Prajakta2745/Krikbuzz-Live)
- Live Demo: [Krikbuzz Live Website](https://krikbuzz-live-virid-nu.vercel.app/)

---

## ⭐ Support

If you like this project, consider giving it a ⭐ on GitHub!

**Krikbuzz Live — Every Ball. Every Fan. Every Insight.**
