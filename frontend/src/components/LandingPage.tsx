"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BellRing,
  Bot,
  Calendar,
  MapPin,
  MessageSquare,
  Mic,
  Radio,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  WifiOff,
  Zap,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useMatchStore } from "@/store/useMatchStore";
import { getTeamFlag, getTeamFullName } from "@/lib/utils";
import { LeaderboardEntryDto, MatchSummaryDto } from "@/types/cricket";

interface LandingPageProps {
  onExploreLive: (matchId?: string) => void;
  onOpenAi: () => void;
  onNavigate: (section: "predict" | "leaderboard" | "chat" | "fixtures" | "series") => void;
}

export function LandingPage({ onExploreLive, onOpenAi, onNavigate }: LandingPageProps) {
  const [heroImgOk, setHeroImgOk] = useState(true);
  const scoreboard = useMatchStore((s) => s.scoreboard);
  const matchId = useMatchStore((s) => s.matchId);

  const { data: matchesData } = useQuery({
    queryKey: ["matches"],
    queryFn: () => apiFetch<{ matches: MatchSummaryDto[] }>("/api/matches"),
    refetchInterval: 15_000,
  });

  const { data: lbData } = useQuery({
    queryKey: ["leaderboard", matchId],
    queryFn: () =>
      apiFetch<{ matchId: string; leaderboard: LeaderboardEntryDto[] }>(
        `/api/matches/${encodeURIComponent(matchId)}/leaderboard`
      ),
    refetchInterval: 20_000,
  });

  const matches = matchesData?.matches ?? [];
  const upcoming = matches.filter((m) => m.status === "UPCOMING").slice(0, 3);
  const topLeaders = (lbData?.leaderboard ?? []).slice(0, 3);

  return (
    <div className="space-y-8 pb-8">
      {/* CINEMATIC STADIUM HERO */}
      <section className="relative overflow-hidden rounded-3xl border border-gold/30 bg-stadium-secondary shadow-glass">
        {heroImgOk && (
          <img
            src="/images/stadium-ground.jpg"
            alt="Aerial view of illuminated cricket ground at night"
            onError={() => setHeroImgOk(false)}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(105deg, rgba(15,23,42,0.92) 0%, rgba(16,29,50,0.74) 50%, rgba(15,23,42,0.52) 100%)",
          }}
        />
        <div className="relative z-10 grid grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center lg:p-12">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
              <Sparkles className="h-3.5 w-3.5" />
              Every Ball. Every Fan. Every Insight.
            </div>

            <h1 className="font-display text-4xl font-bold leading-[1.03] tracking-tight text-cricket-text sm:text-5xl lg:text-6xl">
              Cricket Beyond the{" "}
              <span className="text-gold">Scoreboard.</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-cricket-muted sm:text-base">
              Experience broadcast-grade live ball-by-ball updates, grounded AI commentary
              and Q&amp;A, next-over fan predictions, competitive leaderboards, and a
              moderated real-time stadium chat — all synced with sub-second WebSockets.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onExploreLive(matchId)}
                className="inline-flex items-center gap-2 rounded-xl bg-gold px-6 py-3 text-sm font-bold text-stadium-bg transition hover:brightness-110 shadow-gold-glow"
              >
                Explore Live Matches
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={onOpenAi}
                className="inline-flex items-center gap-2 rounded-xl border border-mint/45 bg-mint/10 px-6 py-3 text-sm font-bold text-mint transition hover:bg-mint/20"
              >
                <Bot className="h-4 w-4" />
                Discover AI Features
              </button>
            </div>
          </div>

          {/* LIVE MATCH PREVIEW CARD */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-5"
          >
            <div className="glass-card-gold overflow-hidden rounded-2xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cricket-error/45 bg-cricket-error/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cricket-error">
                  <span className="h-1.5 w-1.5 rounded-full bg-cricket-error animate-pulse" />
                  Live Now
                </span>
                <span className="text-[11px] font-medium text-cricket-muted">
                  {scoreboard?.seriesName || "Neon Trophy T20 Series"}
                </span>
              </div>

              {scoreboard ? (
                <>
                  <div className="flex items-center justify-between gap-3 py-3">
                    <div className="text-center">
                      <div className="text-3xl">{getTeamFlag(scoreboard.battingTeam)}</div>
                      <div className="mt-1 font-display text-sm font-bold text-cricket-muted">
                        {getTeamFullName(scoreboard.battingTeam)}
                      </div>
                      <div className="font-display text-3xl font-bold text-cricket-text tabular-score">
                        {scoreboard.currentScore}/{scoreboard.wickets}
                      </div>
                      <div className="text-[11px] text-cricket-muted tabular-score">
                        ({scoreboard.overs} ov)
                      </div>
                    </div>

                    <span className="font-display text-lg font-bold text-gold">VS</span>

                    <div className="text-center">
                      <div className="text-3xl">{getTeamFlag(scoreboard.bowlingTeam)}</div>
                      <div className="mt-1 font-display text-sm font-bold text-cricket-muted">
                        {getTeamFullName(scoreboard.bowlingTeam)}
                      </div>
                      <div className="font-display text-2xl font-bold text-cricket-muted tabular-score">
                        {scoreboard.firstInningsScore !== null
                          ? scoreboard.firstInningsScore
                          : "Yet to bat"}
                      </div>
                      <div className="text-[11px] text-cricket-muted">
                        RR: {scoreboard.runRate.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <p className="mt-2 truncate rounded-xl border border-stadium-border bg-stadium-bg/75 px-3 py-2 text-xs text-cricket-text">
                    <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-mint" />
                    {scoreboard.lastCommentary}
                  </p>
                </>
              ) : (
                <div className="py-10 text-center text-xs text-cricket-muted">
                  Syncing live match feed...
                </div>
              )}

              <button
                onClick={() => onExploreLive(scoreboard?.matchId || "demo")}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-stadium-card py-2.5 text-xs font-bold text-gold border border-gold/30 hover:bg-stadium-elevated transition"
              >
                <Radio className="h-3.5 w-3.5" />
                Enter Broadcast Match Centre
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CORE PLATFORM FEATURE TILES */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            icon: Zap,
            title: "Real-Time Ball Feed",
            desc: "Spring Boot WebSocket streaming with sequence replay and zero lost deliveries.",
            accent: "text-gold bg-gold/15 border-gold/35",
            action: () => onExploreLive(matchId),
          },
          {
            icon: Target,
            title: "Predict & Win Points",
            desc: "Call the next over bucket (0–5, 6–10, 11+) and climb the live fan leaderboard.",
            accent: "text-cricket-success bg-cricket-success/15 border-cricket-success/35",
            action: () => onNavigate("predict"),
          },
          {
            icon: MessageSquare,
            title: "Moderated Fan Chat",
            desc: "Live stadium chat with AI toxicity filtering (HTTP 422) and 5/10s rate limits.",
            accent: "text-sky-300 bg-sky-500/15 border-sky-400/35",
            action: () => onNavigate("chat"),
          },
          {
            icon: Bot,
            title: "Grounded Ask the Match",
            desc: "Conversational AI strictly anchored to verified PostgreSQL match statistics.",
            accent: "text-mint bg-mint/15 border-mint/35",
            action: onOpenAi,
          },
        ].map((f) => (
          <button
            key={f.title}
            onClick={f.action}
            className="glass-card group flex flex-col items-start rounded-2xl p-5 text-left transition hover:-translate-y-0.5 hover:border-gold/45"
          >
            <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl border ${f.accent}`}>
              <f.icon className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-cricket-text group-hover:text-gold transition">
              {f.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-cricket-muted">{f.desc}</p>
          </button>
        ))}
      </section>

      {/* AI EXPERIENCE & LEADERBOARD PREVIEW */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* AI Experience Showcase */}
        <div className="glass-card-mint rounded-2xl p-6 lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/40 bg-mint/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-mint">
              <Sparkles className="h-3 w-3" />
              AI-Powered Intelligence
            </span>
            <h2 className="font-display text-2xl font-bold text-cricket-text sm:text-3xl">
              Krikbuzz AI — Your Intelligent Cricket Companion
            </h2>
            <p className="text-xs leading-relaxed text-cricket-muted sm:text-sm">
              Every delivery receives asynchronous AI commentary, every innings generates
              three data-grounded highlights, and every fan question is verified directly
              against PostgreSQL match records — never hallucinated numbers.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
            {[
              { label: "Async Ball Commentary", sub: "Non-blocking updates" },
              { label: "Chat Moderation", sub: "Blocks abuse before broadcast" },
              { label: "Momentum & Recap", sub: "Over-by-over insights" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-mint/25 bg-stadium-bg/70 p-3">
                <div className="font-bold text-cricket-text">{item.label}</div>
                <div className="mt-0.5 text-[11px] text-mint">{item.sub}</div>
              </div>
            ))}
          </div>
          <div>
            <button
              onClick={onOpenAi}
              className="inline-flex items-center gap-2 rounded-xl bg-mint px-5 py-2.5 text-xs font-bold text-stadium-bg transition hover:brightness-110"
            >
              Ask Krikbuzz AI Now
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Leaderboard Preview */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-cricket-text">
                <Trophy className="h-5 w-5 text-gold" />
                Top Fans Right Now
              </h2>
              <button
                onClick={() => onNavigate("leaderboard")}
                className="text-xs font-semibold text-gold hover:underline"
              >
                Full Rankings
              </button>
            </div>

            {topLeaders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stadium-border py-10 text-center text-xs text-cricket-muted">
                No scored predictions yet — predict the upcoming over to claim #1!
              </div>
            ) : (
              <div className="space-y-2.5">
                {topLeaders.map((entry) => (
                  <div
                    key={entry.userId}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                      entry.rank === 1
                        ? "border-gold/50 bg-gold/10"
                        : "border-stadium-border bg-stadium-bg/65"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-lg font-display text-sm font-bold ${
                          entry.rank === 1
                            ? "bg-gold text-stadium-bg"
                            : "bg-stadium-card text-cricket-text"
                        }`}
                      >
                        {entry.rank}
                      </span>
                      <div>
                        <div className="text-xs font-bold text-cricket-text">{entry.userName}</div>
                        <div className="text-[10px] text-cricket-muted">
                          {entry.exactHits} exact · {(entry.accuracy ?? 0).toFixed(0)}% accuracy
                        </div>
                      </div>
                    </div>
                    <span className="font-display text-lg font-bold text-gold tabular-score">
                      {entry.totalPoints} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => onNavigate("predict")}
            className="mt-4 w-full rounded-xl bg-gold/15 border border-gold/40 py-2.5 text-xs font-bold text-gold hover:bg-gold/25 transition"
          >
            Make Your Prediction
          </button>
        </div>
      </section>

      {/* UPCOMING MATCHES */}
      {upcoming.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-cricket-text">
              <Calendar className="h-5 w-5 text-gold" />
              Upcoming Matches
            </h2>
            <button
              onClick={() => onNavigate("fixtures")}
              className="text-xs font-semibold text-mint hover:underline"
            >
              View All Fixtures →
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {upcoming.map((m) => (
              <div key={m.id} className="glass-card rounded-2xl p-4 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-mint">
                    {m.seriesName || "Upcoming T20"}
                  </span>
                  <h3 className="mt-1 font-display text-lg font-bold text-cricket-text">{m.title}</h3>
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-stadium-bg/70 px-3 py-2 text-sm font-bold text-cricket-text">
                    <span>{getTeamFlag(m.teamA)} {m.teamA}</span>
                    <span className="text-xs text-gold">VS</span>
                    <span>{m.teamB} {getTeamFlag(m.teamB)}</span>
                  </div>
                  {m.venue && (
                    <p className="mt-2 flex items-center gap-1 text-[11px] text-cricket-muted">
                      <MapPin className="h-3.5 w-3.5" /> {m.venue}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => onExploreLive(m.id)}
                  className="mt-3 w-full rounded-xl border border-stadium-border bg-stadium-card py-2 text-xs font-semibold text-cricket-text hover:border-gold/45"
                >
                  Open Match Centre
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* BONUS FEATURES SHOWCASE */}
      <section className="glass-card rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-cricket-text">
              Built to Stand Out
            </h2>
            <p className="text-xs text-cricket-muted">
              Broadcast engineering plus advanced fan-experience extras.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cricket-success/40 bg-cricket-success/10 px-3 py-1 text-[11px] font-bold text-cricket-success">
            <ShieldCheck className="h-3.5 w-3.5" />
            Production Ready Architecture
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: WifiOff, label: "Offline Cricket Mode", desc: "Installable PWA caching the latest scorecard & replaying missed balls." },
            { icon: Mic, label: "Voice Ask the Match", desc: "Speak cricket questions with speech-to-text & optional read-aloud replies." },
            { icon: BellRing, label: "Smart Wicket Alerts", desc: "Instant browser notifications for wickets, innings breaks & results." },
            { icon: Activity, label: "Momentum Tracker", desc: "Over-by-over run/wicket curves with AI-explained turning points." },
          ].map((b) => (
            <div key={b.label} className="rounded-xl border border-stadium-border bg-stadium-bg/65 p-4">
              <b.icon className="mb-2 h-5 w-5 text-gold" />
              <div className="font-display text-base font-bold text-cricket-text">{b.label}</div>
              <p className="mt-1 text-[11px] leading-relaxed text-cricket-muted">{b.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-stadium-border pt-5 text-xs text-cricket-muted">
        <div className="flex items-center gap-2">
          <span className="font-display text-base font-bold text-cricket-text">
            KRIKBUZZ <span className="text-gold">LIVE</span>
          </span>
          <span>— Every Ball. Every Fan. Every Insight.</span>
        </div>
        <div className="flex gap-4">
          <button onClick={() => onExploreLive(matchId)} className="hover:text-gold">Live Match</button>
          <button onClick={() => onNavigate("predict")} className="hover:text-gold">Predictions</button>
          <button onClick={() => onNavigate("leaderboard")} className="hover:text-gold">Leaderboard</button>
          <button onClick={onOpenAi} className="hover:text-mint">Krikbuzz AI</button>
        </div>
      </footer>
    </div>
  );
}
