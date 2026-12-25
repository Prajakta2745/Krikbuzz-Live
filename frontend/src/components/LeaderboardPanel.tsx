"use client";

import { useQuery } from "@tanstack/react-query";
import { Award, Trophy } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useMatchStore } from "@/store/useMatchStore";
import { useAuthStore } from "@/store/useAuthStore";
import { LeaderboardEntryDto } from "@/types/cricket";

export function LeaderboardPanel() {
  const matchId = useMatchStore((s) => s.matchId);
  const leaderboardVersion = useMatchStore((s) => s.leaderboardVersion);
  const currentUser = useAuthStore((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard", matchId, leaderboardVersion],
    queryFn: () =>
      apiFetch<{ matchId: string; leaderboard: LeaderboardEntryDto[] }>(
        `/api/matches/${encodeURIComponent(matchId)}/leaderboard`
      ),
    refetchInterval: 15_000,
  });

  const rows = data?.leaderboard ?? [];

  return (
    <section className="glass-card rounded-2xl p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-wide text-white">
          <Trophy className="h-4 w-4 text-amber-400" />
          Live Leaderboard
        </h2>
        <span className="text-[11px] font-medium text-neon-muted">
          Updates every over
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <div className="h-11 animate-pulse rounded-xl bg-slate-700/50" />
          <div className="h-11 animate-pulse rounded-xl bg-slate-700/40" />
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-stadium-border py-8 text-center">
          <Award className="mb-2 h-7 w-7 text-slate-600" />
          <p className="text-xs font-semibold text-slate-300">
            No predictions scored yet
          </p>
          <p className="mt-1 text-[11px] text-neon-muted">
            Predict the next over to claim the #1 Neon Stadium crown!
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((entry) => {
            const isMe = currentUser?.id === entry.userId;
            return (
              <div
                key={entry.userId}
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition ${
                  isMe
                    ? "border-neon-green/50 bg-neon-green/10"
                    : entry.rank === 1
                    ? "border-amber-400/40 bg-amber-500/10"
                    : "border-stadium-border/70 bg-stadium-bg/70"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg font-display text-sm font-bold ${
                      entry.rank === 1
                        ? "bg-amber-400 text-slate-950"
                        : entry.rank === 2
                        ? "bg-slate-300 text-slate-950"
                        : entry.rank === 3
                        ? "bg-orange-400/80 text-slate-950"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {entry.rank}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-white">
                      {entry.userName} {isMe && <span className="text-neon-green">(You)</span>}
                    </div>
                    <div className="text-[10px] text-neon-muted">
                      {entry.exactHits} exact · {entry.adjacentHits} close ·{" "}
                      {entry.totalPredictions} picks
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-display text-xl font-bold leading-none text-neon-green tabular-score">
                    {entry.totalPoints}
                  </div>
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-neon-muted">
                    PTS
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
