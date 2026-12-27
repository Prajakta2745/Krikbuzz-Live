"use client";

import { useQuery } from "@tanstack/react-query";
import { Award, Brain, MessageSquare, Sparkles, Trophy, TrendingUp } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useMatchStore } from "@/store/useMatchStore";
import { AiSummaryDto, LeaderboardEntryDto, MatchAnalyticsDto, MatchInsightsDto } from "@/types/cricket";
import { PredictionPanel } from "./PredictionPanel";

interface IntelligencePanelProps {
  onOpenAi: () => void;
  onJumpChat: () => void;
  onJumpLeaderboard: () => void;
}

export function IntelligencePanel({
  onOpenAi,
  onJumpChat,
  onJumpLeaderboard,
}: IntelligencePanelProps) {
  const matchId = useMatchStore((s) => s.matchId);
  const scoreboard = useMatchStore((s) => s.scoreboard);
  const leaderboardVersion = useMatchStore((s) => s.leaderboardVersion);
  const chatMessages = useMatchStore((s) => s.chatMessages);
  const isLive = scoreboard?.status === "LIVE";

  const { data: analytics } = useQuery({
    queryKey: ["analytics", matchId],
    queryFn: () =>
      apiFetch<MatchAnalyticsDto>(`/api/matches/${encodeURIComponent(matchId)}/analytics`),
    refetchInterval: isLive ? 8_000 : false,
  });

  const { data: insights } = useQuery({
    queryKey: ["insights", matchId],
    queryFn: () =>
      apiFetch<MatchInsightsDto>(`/api/matches/${encodeURIComponent(matchId)}/insights`),
    refetchInterval: isLive ? 15_000 : false,
  });

  const { data: summaries = [] } = useQuery({
    queryKey: ["summaries", matchId],
    queryFn: () =>
      apiFetch<AiSummaryDto[]>(`/api/matches/${encodeURIComponent(matchId)}/summaries`),
    refetchInterval: isLive ? 25_000 : false,
  });

  const { data: lb } = useQuery({
    queryKey: ["leaderboard", matchId, leaderboardVersion],
    queryFn: () =>
      apiFetch<{ matchId: string; leaderboard: LeaderboardEntryDto[] }>(
        `/api/matches/${encodeURIComponent(matchId)}/leaderboard`
      ),
    refetchInterval: isLive ? 15_000 : false,
  });

  const prob = analytics?.winProbability;
  const dist = analytics?.upcomingPredictionDistribution;

  return (
    <div className="space-y-4">
      {/* Win Probability Card */}
      {prob && (
        <section className="glass-card rounded-2xl p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-cricket-text">
              <TrendingUp className="h-4 w-4 text-gold" />
              Win Probability
            </h3>
            <span className="text-[9px] font-semibold uppercase tracking-wider text-cricket-muted">
              Estimate Only
            </span>
          </div>
          <div className="flex items-center justify-between font-display text-lg font-bold tabular-score">
            <span className="text-gold">
              {prob.teamA} {prob.teamAPercent.toFixed(1)}%
            </span>
            <span className="text-mint">
              {prob.teamBPercent.toFixed(1)}% {prob.teamB}
            </span>
          </div>
          <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-stadium-bg">
            <div
              className="h-full bg-gold transition-all duration-500"
              style={{ width: `${prob.teamAPercent}%` }}
            />
            <div
              className="h-full bg-mint transition-all duration-500"
              style={{ width: `${prob.teamBPercent}%` }}
            />
          </div>
          <p className="mt-2 text-[10px] text-cricket-muted">{prob.basis}</p>
        </section>
      )}

      {/* Next-Over Predictions + Fan Vote Distribution */}
      <PredictionPanel />

      {dist && dist.totalVotes > 0 && (
        <div className="glass-card rounded-2xl p-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-cricket-text">Fan Votes · Over {dist.over}</span>
            <span className="text-[11px] text-cricket-muted">{dist.totalVotes} vote(s)</span>
          </div>
          <div className="space-y-1.5 text-[11px]">
            {[
              { label: "0–5", pct: dist.percentLow, color: "bg-sky-400" },
              { label: "6–10", pct: dist.percentMedium, color: "bg-mint" },
              { label: "11+", pct: dist.percentHigh, color: "bg-gold" },
            ].map((row) => (
              <div key={row.label} className="flex items-center gap-2">
                <span className="w-10 font-display font-bold text-cricket-text">{row.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-stadium-bg">
                  <div className={`h-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                </div>
                <span className="w-10 text-right font-display text-cricket-muted tabular-score">{row.pct.toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Match Insights */}
      {insights && (
        <section className="glass-card-mint rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-cricket-text">
              <Brain className="h-4 w-4 text-mint" />
              AI Momentum Insights
            </h3>
            <button
              onClick={onOpenAi}
              className="inline-flex items-center gap-1 rounded-lg bg-mint/20 px-2 py-1 text-[10px] font-bold text-mint hover:bg-mint/30"
            >
              <Sparkles className="h-3 w-3" />
              Ask AI
            </button>
          </div>
          <div className="space-y-2">
            {insights.aiInterpretations.slice(0, 3).map((item) => (
              <div key={item.category} className="rounded-xl border border-mint/25 bg-stadium-bg/75 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-mint">
                  {item.title}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-cricket-text">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Latest AI Innings Summary / Match Recap */}
      {summaries.length > 0 && (
        <section className="glass-card-gold rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-1.5 font-display text-base font-bold text-cricket-text">
            <Award className="h-4 w-4 text-gold" />
            {summaries[0].headline}
          </div>
          <p className="text-[11px] leading-relaxed text-cricket-text">{summaries[0].summary}</p>
          <ul className="space-y-1 text-[11px] text-gold-soft">
            {summaries[0].highlights.slice(0, 3).map((h, i) => (
              <li key={i}>• {h}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Leaderboard Preview */}
      <section className="glass-card rounded-2xl p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-cricket-text">
            <Trophy className="h-4 w-4 text-gold" />
            Leaderboard
          </h3>
          <button onClick={onJumpLeaderboard} className="text-[11px] font-semibold text-gold hover:underline">
            View all
          </button>
        </div>
        {(lb?.leaderboard ?? []).length === 0 ? (
          <p className="py-3 text-xs text-cricket-muted">Make a prediction to top the board.</p>
        ) : (
          <div className="space-y-1.5">
            {(lb?.leaderboard ?? []).slice(0, 3).map((e) => (
              <div key={e.userId} className="flex items-center justify-between rounded-lg bg-stadium-bg/70 px-2.5 py-1.5 text-xs">
                <span className="font-semibold text-cricket-text">
                  #{e.rank} {e.userName}
                </span>
                <span className="font-display font-bold text-gold tabular-score">{e.totalPoints} pts</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Fan Chat Preview */}
      <section className="glass-card rounded-2xl p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-cricket-text">
            <MessageSquare className="h-4 w-4 text-mint" />
            Fan Chat Preview
          </h3>
          <button onClick={onJumpChat} className="text-[11px] font-semibold text-mint hover:underline">
            Open chat
          </button>
        </div>
        {chatMessages.length === 0 ? (
          <p className="py-2 text-xs text-cricket-muted">No messages yet. Join the live chat!</p>
        ) : (
          <div className="space-y-1.5">
            {chatMessages.slice(-3).map((m) => (
              <div key={m.id} className="rounded-lg bg-stadium-bg/65 px-2.5 py-1.5 text-[11px] text-cricket-muted truncate">
                <strong className="text-cricket-text">{m.userName}:</strong> {m.text}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
