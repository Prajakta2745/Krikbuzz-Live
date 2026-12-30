"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Award, Crown, Target, Trophy } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useMatchStore } from "@/store/useMatchStore";
import { useAuthStore } from "@/store/useAuthStore";
import { initials } from "@/lib/utils";
import { LeaderboardEntryDto } from "@/types/cricket";

type Scope = "current" | "overall";

export function LeaderboardPanel({
  onGoPredict,
  defaultScope = "current",
  matchStatus,
}: {
  onGoPredict?: () => void;
  defaultScope?: Scope;
  matchStatus?: string;
}) {
  const matchId = useMatchStore((s) => s.matchId);
  const leaderboardVersion = useMatchStore((s) => s.leaderboardVersion);
  const currentUser = useAuthStore((s) => s.user);
  const [scope, setScope] = useState<Scope>(defaultScope);

  const endpoint =
    scope === "overall"
      ? "/api/leaderboard"
      : `/api/matches/${encodeURIComponent(matchId)}/leaderboard`;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["leaderboard", scope === "overall" ? "overall" : matchId, leaderboardVersion],
    queryFn: async () => {
      try {
        return await apiFetch<{ matchId: string; leaderboard: LeaderboardEntryDto[] }>(endpoint);
      } catch (err) {
        // Fallback cleanly if an older deployed backend does not yet expose GET /api/leaderboard
        if (
          scope === "overall" &&
          err instanceof ApiError &&
          (err.status === 404 || err.status === 401 || err.status === 403)
        ) {
          return apiFetch<{ matchId: string; leaderboard: LeaderboardEntryDto[] }>(
            `/api/matches/${encodeURIComponent(matchId)}/leaderboard`
          );
        }
        throw err;
      }
    },
    refetchInterval: 15_000,
  });

  const rows = data?.leaderboard ?? [];
  const top3 = rows.slice(0, 3);
  const myEntry = currentUser ? rows.find((r) => r.userId === currentUser.id) : null;

  return (
    <section className="glass-card rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold tracking-wide text-cricket-text">
            <Trophy className="h-5 w-5 text-gold" />
            Leaderboard — Top Fans
          </h2>
          <p className="text-xs text-cricket-muted">
            Correct +10 pts · Adjacent +3 pts · Ranked by Points → Correct → Accuracy
          </p>
        </div>

        <div className="flex rounded-xl border border-stadium-border bg-stadium-bg p-1 text-xs font-semibold">
          <button
            onClick={() => setScope("overall")}
            className={`rounded-lg px-3 py-1.5 transition ${
              scope === "overall"
                ? "bg-gold text-stadium-bg"
                : "text-cricket-muted hover:text-cricket-text"
            }`}
          >
            Overall
          </button>
          <button
            onClick={() => setScope("current")}
            className={`rounded-lg px-3 py-1.5 transition ${
              scope === "current"
                ? "bg-gold text-stadium-bg"
                : "text-cricket-muted hover:text-cricket-text"
            }`}
          >
            Current Match
          </button>
        </div>
      </div>

      {/* TOP FAN HIGHLIGHT */}
      {top3.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/55 bg-gradient-to-r from-gold/20 via-stadium-card to-mint/10 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold font-display text-sm font-bold text-stadium-bg shadow-gold-glow">
              <Crown className="h-5 w-5" />
            </span>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-gold">
                {scope === "overall" ? "Overall Top Fan" : "Top Fan of the Match"}
              </div>
              <div className="font-display text-lg font-bold text-cricket-text">
                {top3[0].userName}
              </div>
            </div>
          </div>
          <div className="text-right font-display tabular-score">
            <div className="text-xl font-bold text-gold">{top3[0].totalPoints} pts</div>
            <div className="text-[10px] text-cricket-muted">
              {top3[0].exactHits} exact · {(top3[0].accuracy ?? 0).toFixed(1)}% accuracy
            </div>
          </div>
        </div>
      )}

      {/* TOP 3 PODIUM */}
      {top3.length > 0 && (
        <div className="grid grid-cols-3 gap-3 items-end pt-2">
          {[top3[1], top3[0], top3[2]].map((entry, idx) => {
            if (!entry) return <div key={`empty-${idx}`} />;
            const isFirst = entry.rank === 1;
            return (
              <div
                key={entry.userId}
                className={`flex flex-col items-center rounded-2xl border p-3 text-center transition ${
                  isFirst
                    ? "border-gold/60 bg-gradient-to-b from-gold/25 to-stadium-card shadow-gold-glow pb-5 pt-4"
                    : entry.rank === 2
                    ? "border-slate-300/35 bg-stadium-bg/75"
                    : "border-amber-600/40 bg-stadium-bg/75"
                }`}
              >
                {isFirst ? (
                  <Crown className="mb-1 h-5 w-5 text-gold" />
                ) : (
                  <Award className={`mb-1 h-4 w-4 ${entry.rank === 2 ? "text-slate-300" : "text-amber-500"}`} />
                )}
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-bold ${
                    isFirst ? "bg-gold text-stadium-bg" : "bg-stadium-card text-cricket-text"
                  }`}
                >
                  {initials(entry.userName)}
                </div>
                <div className="mt-1.5 w-full truncate text-xs font-bold text-cricket-text">
                  {entry.userName}
                </div>
                <div className="font-display text-xl font-bold text-gold tabular-score">
                  {entry.totalPoints}
                </div>
                <div className="text-[10px] text-cricket-muted">
                  #{entry.rank} · {(entry.accuracy ?? 0).toFixed(0)}%
                </div>
              </div>
            );
          })}
        </div>
      )}

      {myEntry && (
        <div className="flex items-center justify-between rounded-xl border border-mint/45 bg-mint/15 px-4 py-2.5 text-xs">
          <span className="font-semibold text-cricket-text">
            Your Rank: <strong className="text-mint">#{myEntry.rank}</strong> ({myEntry.userName})
          </span>
          <span className="font-display text-base font-bold text-gold tabular-score">
            {myEntry.totalPoints} pts
          </span>
        </div>
      )}

      {isError && !data ? (
        <div className="rounded-xl border border-cricket-error/45 bg-cricket-error/15 p-6 text-center space-y-2">
          <p className="text-xs font-semibold text-cricket-error">Could not load leaderboard</p>
          <p className="text-[11px] text-cricket-muted">{error instanceof Error ? error.message : "Backend unavailable"}</p>
          <button onClick={() => refetch()} className="rounded-lg bg-gold px-3.5 py-1.5 text-xs font-bold text-stadium-bg">
            Retry
          </button>
        </div>
      ) : isLoading ? (
        <div className="space-y-2">
          <div className="h-11 animate-pulse rounded-xl bg-stadium-bg/70" />
          <div className="h-11 animate-pulse rounded-xl bg-stadium-bg/50" />
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stadium-border py-10 px-4 text-center space-y-3">
          <Award className="h-9 w-9 text-gold/80" />
          <p className="max-w-sm text-sm font-semibold text-cricket-text">
            {matchStatus === "COMPLETED" && scope === "current"
              ? "No fan predictions were recorded for this completed match."
              : "No leaderboard rankings yet. Make your first prediction and compete with other fans!"}
          </p>
          {matchStatus === "COMPLETED" && scope === "current" ? (
            <button
              onClick={() => setScope("overall")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-stadium-bg shadow-gold-glow hover:brightness-110"
            >
              <Trophy className="h-3.5 w-3.5" />
              View Overall Top Fans
            </button>
          ) : (
            onGoPredict && (
              <button
                onClick={onGoPredict}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-stadium-bg shadow-gold-glow hover:brightness-110"
              >
                <Target className="h-3.5 w-3.5" />
                Make a Prediction
              </button>
            )
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stadium-border">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="bg-stadium-bg/90 text-[10px] uppercase tracking-wider text-cricket-muted">
              <tr>
                <th className="px-3 py-2.5">Rank</th>
                <th className="px-3 py-2.5">User</th>
                <th className="px-2 py-2.5 text-right">Correct</th>
                <th className="px-2 py-2.5 text-right">Adjacent</th>
                <th className="px-2 py-2.5 text-right">Missed</th>
                <th className="px-2 py-2.5 text-right">Total</th>
                <th className="px-2 py-2.5 text-right">Accuracy</th>
                <th className="px-3 py-2.5 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stadium-border/60">
              {rows.map((entry) => {
                const isMe = currentUser?.id === entry.userId;
                return (
                  <tr
                    key={entry.userId}
                    className={isMe ? "bg-gold/15" : "hover:bg-stadium-bg/45"}
                  >
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-lg font-display text-xs font-bold ${
                          entry.rank === 1
                            ? "bg-gold text-stadium-bg"
                            : entry.rank === 2
                            ? "bg-slate-300 text-stadium-bg"
                            : entry.rank === 3
                            ? "bg-amber-600 text-white"
                            : "bg-stadium-card text-cricket-muted"
                        }`}
                      >
                        {entry.rank}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-stadium-card text-[10px] font-bold text-cricket-text">
                          {initials(entry.userName)}
                        </span>
                        <span className="font-semibold text-cricket-text">
                          {entry.userName} {isMe && <span className="text-gold">(You)</span>}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-right font-semibold text-[#22C55E] tabular-score">{entry.exactHits}</td>
                    <td className="px-2 py-2.5 text-right text-gold tabular-score">{entry.adjacentHits}</td>
                    <td className="px-2 py-2.5 text-right text-[#EF4444] tabular-score">{entry.missedPredictions ?? 0}</td>
                    <td className="px-2 py-2.5 text-right text-cricket-muted tabular-score">{entry.totalPredictions}</td>
                    <td className="px-2 py-2.5 text-right font-display font-semibold text-mint tabular-score">
                      {(entry.accuracy ?? 0).toFixed(1)}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-display text-base font-bold text-gold tabular-score">
                      {entry.totalPoints}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
