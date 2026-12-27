# Scaling Architecture Plan — 100,000 Concurrent Fans

> **Honesty Note:** The repository currently includes an automated **50-client WebSocket load & replay test** (`WebSocketLoadAndReplayTest.java`). It has **not** yet been load-tested at 100,000 concurrent connections; this document defines the architectural plan and expected bottlenecks to reach that scale.

---

## 1. What Happens at 100,000 Concurrent Connections?
- A single Spring Boot JVM instance typically handles **10k–25k** idle/low-churn WebSocket connections comfortably (memory per TCP/WS buffer, epoll descriptors, heap overhead for session maps).
- At **100,000 concurrent fans**, a single node risks running out of OS file descriptors (`ulimit -n`), heap memory for per-session send buffers, and GC pauses during fan-out loops.
- **Solution:** Horizontally scale **8–12 stateless WebSocket gateway pods** behind an L7 load balancer (ALB / Envoy / NGINX) with sticky-free routing (`matchId` + `since` replay works on any node).

## 2. WebSocket Scaling Strategy
- Each pod keeps only its own local `sessionsByMatch` map inside `MatchEventBroadcaster`.
- Use Java 21 **virtual threads** or async non-blocking Netty/WebSocket buffers with bounded per-session send queues so one slow 3G mobile client cannot stall broadcasts to other clients.
- Use a single **writer/simulator leader** guarded by PostgreSQL `simulator_locks` (already implemented) so replicas never generate duplicate balls.

## 3. Redis Pub/Sub Event Distribution
- Enable `REDIS_ENABLED=true` (`RedisPubSubConfig.java`).
- When the scoring/simulator transaction commits (`afterCommit`), the writer publishes the JSON ball event once to Redis channel `krikbuzz:match:{matchId}`.
- Every backend pod subscribed to `krikbuzz:match:*` receives the message in ~1–3 ms and fans it out locally to its connected sessions.
- This keeps DB read load flat regardless of how many fans are connected (1 write per ball instead of 100k DB queries).

## 4. Replaying Missed Balls Safely
- Every ball has a monotonically increasing `seq` enforced by `UNIQUE (match_id, seq)`.
- On reconnect, the client connects to `/ws?matchId=demo&since=<lastSeq>`.
- `MatchEventBroadcaster` registers the session in `REPLAYING` mode with an in-memory queue **before** reading PostgreSQL (`seq > since` ordered ascending), streams missed rows, then atomically drains queued live events while deduplicating `seq <= lastSentSeq`.
- To protect PostgreSQL during a mass reconnect storm (e.g., transient network blip), add:
  - A **Redis Stream / ring buffer** storing the latest 500 balls per match (`XREVRANGE`/`LRANGE`) so 99% of reconnect replays never hit PostgreSQL.
  - Client-side **exponential backoff + random jitter** (already partially implemented).

## 5. Keeping AI Outside the Critical Path
- Live scoring writes the ball with **instant deterministic commentary** and commits the transaction.
- WebSocket broadcast runs immediately in `TransactionSynchronization.afterCommit()`.
- AI commentary (`@Async("aiCommentaryExecutor")`), innings summaries, and match recaps execute asynchronously on a bounded worker pool with timeouts (6s) and retry (2 attempts).
- If Gemini / Groq / OpenRouter is slow or rate-limited (HTTP 429), live scores still reach fans in < 100 ms; the ball simply keeps its grounded fallback commentary.

## 6. First Infrastructure Bottlenecks (In Order)
1. **OS File Descriptors & Load Balancer Connection Limits** (`nofile`, TCP ephemeral ports).
2. **Database Connection Pool Saturation** during reconnect storms if replay hits PostgreSQL directly (mitigate with Redis ring buffer + read replicas).
3. **Slow-Consumer Fan-Out Backpressure** on WebSocket send locks (mitigate with per-session bounded ring buffer + drop/force-reconnect on overflow).
4. **LLM Provider Rate Limits** (mitigate with async worker pool + caching + deterministic fallback).
5. **Chat Write Amplification** during wickets (mitigate with rate limit `5/10s`, already enforced, plus Kafka/Redis stream buffering if chat volume exceeds DB write IOPS).
