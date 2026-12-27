"use client";

import { useQuery } from "@tanstack/react-query";
import { BarChart3, TrendingUp } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useMatchStore } from "@/store/useMatchStore";
import { MatchAnalyticsDto, OverPointDto } from "@/types/cricket";
import { PitchAndWagon } from "./PitchAndWagon";

function buildLinePath(points: OverPointDto[], maxOvers: number, maxVal: number, w: number, h: number, key: "cumulativeRuns" | "runRate") {
  if (points.length === 0) return "";
  return points
    .map((p, idx) => {
      const x = 32 + ((p.overNumber - 0.5) / Math.max(1, maxOvers)) * (w - 44);
      const y = h - 22 - (p[key] / Math.max(1, maxVal)) * (h - 36);
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function MatchGraphs() {
  const matchId = useMatchStore((s) => s.matchId);
  const scoreboard = useMatchStore((s) => s.scoreboard);

  const { data, isError, error, refetch } = useQuery({
    queryKey: ["analytics", matchId],
    queryFn: () =>
      apiFetch<MatchAnalyticsDto>(`/api/matches/${encodeURIComponent(matchId)}/analytics`),
    refetchInterval: scoreboard?.status === "LIVE" ? 8_000 : false,
  });

  if (isError && !data) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center space-y-2">
        <p className="text-xs font-semibold text-cricket-error">Could not load momentum graphs</p>
        <p className="text-[11px] text-cricket-muted">{error instanceof Error ? error.message : "Backend unavailable"}</p>
        <button
          onClick={() => refetch()}
          className="rounded-lg bg-gold px-3.5 py-1.5 text-xs font-bold text-stadium-bg"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center text-xs text-cricket-muted">
        Loading match momentum &amp; analytics graphs...
      </div>
    );
  }

  const allOversCount = Math.max(
    6,
    data.inningsOneOvers.length,
    data.inningsTwoOvers.length
  );
  const maxCum = Math.max(
    40,
    ...data.inningsOneOvers.map((o) => o.cumulativeRuns),
    ...data.inningsTwoOvers.map((o) => o.cumulativeRuns)
  );
  const maxOverRuns = Math.max(
    12,
    ...data.inningsOneOvers.map((o) => o.runs),
    ...data.inningsTwoOvers.map((o) => o.runs)
  );
  const maxRR = Math.max(
    10,
    ...data.inningsOneOvers.map((o) => o.runRate),
    ...data.inningsTwoOvers.map((o) => o.runRate)
  );

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Run Progression Graph */}
        <div className="glass-card rounded-2xl p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-cricket-text">
              <TrendingUp className="h-4 w-4 text-gold" />
              Run Progression
            </h3>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="flex items-center gap-1 text-gold">
                <span className="h-2 w-2 rounded-full bg-gold" /> Inn 1
              </span>
              <span className="flex items-center gap-1 text-mint">
                <span className="h-2 w-2 rounded-full bg-mint" /> Inn 2
              </span>
            </div>
          </div>
          <svg viewBox="0 0 360 170" className="h-44 w-full" role="img" aria-label="Run progression graph">
            {[0, 0.5, 1].map((t) => {
              const y = 148 - t * 134;
              return (
                <g key={t}>
                  <line x1="32" y1={y} x2="348" y2={y} stroke="#2E4E6E" strokeDasharray="3 3" strokeWidth="1" />
                  <text x="4" y={y + 3} fill="#AABBD0" fontSize="9">{Math.round(maxCum * t)}</text>
                </g>
              );
            })}
            <path d={buildLinePath(data.inningsOneOvers, allOversCount, maxCum, 360, 170, "cumulativeRuns")} fill="none" stroke="#F5B942" strokeWidth="2.5" strokeLinecap="round" />
            <path d={buildLinePath(data.inningsTwoOvers, allOversCount, maxCum, 360, 170, "cumulativeRuns")} fill="none" stroke="#63D7C0" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>

        {/* Over-by-Over Comparison / Momentum Bar Chart */}
        <div className="glass-card rounded-2xl p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-cricket-text">
              <BarChart3 className="h-4 w-4 text-mint" />
              Over-by-Over Momentum
            </h3>
            <span className="text-[10px] text-cricket-muted">Max {maxOverRuns}r</span>
          </div>
          <svg viewBox="0 0 360 170" className="h-44 w-full" role="img" aria-label="Over by over momentum chart">
            <line x1="28" y1="148" x2="348" y2="148" stroke="#2E4E6E" strokeWidth="1" />
            {Array.from({ length: allOversCount }).map((_, idx) => {
              const ov = idx + 1;
              const o1 = data.inningsOneOvers.find((x) => x.overNumber === ov);
              const o2 = data.inningsTwoOvers.find((x) => x.overNumber === ov);
              const slotW = 312 / allOversCount;
              const barW = Math.max(4, Math.min(12, slotW * 0.36));
              const xBase = 34 + idx * slotW;
              const h1 = o1 ? (o1.runs / maxOverRuns) * 124 : 0;
              const h2 = o2 ? (o2.runs / maxOverRuns) * 124 : 0;
              return (
                <g key={ov}>
                  {o1 && <rect x={xBase} y={148 - h1} width={barW} height={Math.max(2, h1)} rx="2" fill="#F5B942" />}
                  {o1 && o1.wickets > 0 && <circle cx={xBase + barW / 2} cy={Math.max(10, 142 - h1)} r="3" fill="#F05D6D" />}
                  {o2 && <rect x={xBase + barW + 2} y={148 - h2} width={barW} height={Math.max(2, h2)} rx="2" fill="#63D7C0" />}
                  {o2 && o2.wickets > 0 && <circle cx={xBase + barW + 2 + barW / 2} cy={Math.max(10, 142 - h2)} r="3" fill="#F05D6D" />}
                  <text x={xBase + barW} y="162" fill="#AABBD0" fontSize="8" textAnchor="middle">{ov}</text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Run Rate Trend */}
        <div className="glass-card rounded-2xl p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-cricket-text">
              <TrendingUp className="h-4 w-4 text-cricket-success" />
              Run Rate Curve
            </h3>
            <span className="text-[10px] font-semibold text-mint">RPO</span>
          </div>
          <svg viewBox="0 0 360 170" className="h-44 w-full" role="img" aria-label="Run rate curve">
            {[0, 0.5, 1].map((t) => {
              const y = 148 - t * 134;
              return (
                <g key={t}>
                  <line x1="32" y1={y} x2="348" y2={y} stroke="#2E4E6E" strokeDasharray="3 3" strokeWidth="1" />
                  <text x="4" y={y + 3} fill="#AABBD0" fontSize="9">{(maxRR * t).toFixed(0)}</text>
                </g>
              );
            })}
            <path d={buildLinePath(data.inningsOneOvers, allOversCount, maxRR, 360, 170, "runRate")} fill="none" stroke="#63D7C0" strokeWidth="2.5" strokeLinecap="round" />
            <path d={buildLinePath(data.inningsTwoOvers, allOversCount, maxRR, 360, 170, "runRate")} fill="none" stroke="#F5B942" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 2" />
          </svg>
        </div>
      </div>

      {/* Wicket Timeline + Pitch Map / Wagon Wheel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="glass-card rounded-2xl p-4 lg:col-span-5">
          <h3 className="mb-3 font-display text-base font-bold text-cricket-text">Wicket Timeline</h3>
          {data.wicketTimeline.length === 0 ? (
            <p className="py-10 text-center text-xs text-cricket-muted">No wickets fallen yet.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {data.wicketTimeline.map((w) => (
                <div key={w.seq} className="flex items-center justify-between rounded-xl border border-cricket-error/35 bg-cricket-error/15 px-3 py-2 text-xs">
                  <div>
                    <div className="font-bold text-cricket-text">
                      {w.batsman} <span className="text-[10px] font-normal text-rose-200">({w.dismissalType})</span>
                    </div>
                    <div className="text-[10px] text-cricket-muted">b {w.bowler} · Inn {w.innings}</div>
                  </div>
                  <div className="text-right font-display tabular-score">
                    <div className="font-bold text-cricket-error">{w.scoreAtFall}</div>
                    <div className="text-[10px] text-cricket-muted">Ov {w.overBall}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-4 lg:col-span-7">
          <h3 className="mb-3 font-display text-base font-bold text-cricket-text">Shot Analysis — Pitch Map &amp; Wagon Wheel</h3>
          <PitchAndWagon shots={data.shotPoints} trackingSource={data.trackingSource} />
        </div>
      </div>
    </section>
  );
}
