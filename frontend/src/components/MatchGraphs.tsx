"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, TrendingUp } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useMatchStore } from "@/store/useMatchStore";
import { MatchAnalyticsDto, OverPointDto } from "@/types/cricket";
import { PitchAndWagon } from "./PitchAndWagon";

function getCoord(p: OverPointDto, maxOvers: number, maxVal: number, w: number, h: number, key: "cumulativeRuns" | "runRate") {
  const safeOvers = Math.max(1, maxOvers);
  const safeMax = Math.max(1, maxVal);
  const rawX = 32 + ((Number(p.overNumber || 1) - 0.5) / safeOvers) * (w - 44);
  const rawVal = Number(p[key] ?? 0);
  const rawY = h - 22 - (Math.max(0, rawVal) / safeMax) * (h - 36);
  return {
    x: Number.isFinite(rawX) ? rawX : 32,
    y: Number.isFinite(rawY) ? rawY : h - 22,
  };
}

function buildLinePath(points: OverPointDto[], maxOvers: number, maxVal: number, w: number, h: number, key: "cumulativeRuns" | "runRate") {
  if (points.length < 2) return "";
  return points
    .map((p, idx) => {
      const { x, y } = getCoord(p, maxOvers, maxVal, w, h, key);
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function MatchGraphs() {
  const matchId = useMatchStore((s) => s.matchId);
  const scoreboard = useMatchStore((s) => s.scoreboard);
  const [hovered, setHovered] = useState<{ inn: number; pt: OverPointDto } | null>(null);

  const { data, isError, error, refetch } = useQuery({
    queryKey: ["analytics", matchId],
    queryFn: () =>
      apiFetch<MatchAnalyticsDto>(`/api/matches/${encodeURIComponent(matchId)}/analytics`),
    refetchInterval: scoreboard?.status === "LIVE" ? 8_000 : false,
  });

  if (isError && !data) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center space-y-2">
        <p className="text-xs font-semibold text-cricket-error">Could not load statistics &amp; momentum graphs</p>
        <p className="text-[11px] text-cricket-muted">
          {error instanceof Error ? error.message : "Backend may be waking up or unreachable."}
        </p>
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
        Loading match statistics, momentum &amp; analytics graphs...
      </div>
    );
  }

  const inn1Overs = data.inningsOneOvers ?? [];
  const inn2Overs = data.inningsTwoOvers ?? [];
  const phaseStats = data.phaseStats ?? [];
  const wicketTimeline = data.wicketTimeline ?? [];
  const shotPoints = data.shotPoints ?? [];
  const pitchAnalysis = data.pitchAnalysis ?? [];
  const fieldZones = data.fieldZones ?? [];

  const hasOverData = inn1Overs.length > 0 || inn2Overs.length > 0;
  const allOversCount = Math.max(
    6,
    ...inn1Overs.map((o) => o.overNumber || 0),
    ...inn2Overs.map((o) => o.overNumber || 0),
    inn1Overs.length,
    inn2Overs.length
  );
  const maxCum = Math.max(
    40,
    ...inn1Overs.map((o) => o.cumulativeRuns || 0),
    ...inn2Overs.map((o) => o.cumulativeRuns || 0)
  );
  const maxOverRuns = Math.max(
    12,
    ...inn1Overs.map((o) => o.runs || 0),
    ...inn2Overs.map((o) => o.runs || 0)
  );
  const maxRR = Math.max(
    10,
    ...inn1Overs.map((o) => o.runRate || 0),
    ...inn2Overs.map((o) => o.runRate || 0)
  );

  return (
    <section className="space-y-4">
      {/* Compact Stats KPI + Phase Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        <div className="glass-card rounded-xl p-3 text-center">
          <div className="font-display text-xl font-bold text-gold tabular-score">
            {(data.averageRunRate ?? scoreboard?.runRate ?? 0).toFixed(2)}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-cricket-muted">Avg RR</div>
        </div>
        <div className="glass-card rounded-xl p-3 text-center">
          <div className="font-display text-xl font-bold text-[#22C55E] tabular-score">
            {data.totalBoundaries ?? 0}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-cricket-muted">Fours (4s)</div>
        </div>
        <div className="glass-card rounded-xl p-3 text-center">
          <div className="font-display text-xl font-bold text-[#8B5CF6] tabular-score">
            {data.totalSixes ?? 0}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-cricket-muted">Sixes (6s)</div>
        </div>
        <div className="glass-card rounded-xl p-3 text-center">
          <div className="font-display text-xl font-bold text-mint tabular-score">
            {data.totalExtras ?? 0}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-cricket-muted">Extras</div>
        </div>
        {phaseStats.map((ph) => (
          <div key={ph.phase} className="glass-card rounded-xl p-3 text-center">
            <div className="font-display text-xl font-bold text-cricket-text tabular-score">
              {ph.runRate.toFixed(1)}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-cricket-muted">
              {ph.phase} ({ph.oversRange})
            </div>
          </div>
        ))}
      </div>

      {/* Hover Tooltip Bar */}
      {hovered && (
        <div className="rounded-xl border border-gold/40 bg-gold/10 px-3.5 py-2 text-xs text-cricket-text flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Innings {hovered.inn} · Over {hovered.pt.overNumber}</strong>
          </span>
          <span className="font-display tabular-score">
            Over Runs: <strong className="text-gold">{hovered.pt.runs}</strong> · Cumulative:{" "}
            <strong className="text-mint">{hovered.pt.cumulativeRuns}</strong> · Wickets:{" "}
            <strong className="text-cricket-error">{hovered.pt.wickets}</strong> · RR:{" "}
            <strong>{hovered.pt.runRate.toFixed(2)}</strong>
          </span>
        </div>
      )}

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
          {!hasOverData ? (
            <div className="flex h-44 items-center justify-center text-center text-xs text-cricket-muted">
              Waiting for deliveries to plot run progression...
            </div>
          ) : (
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
              <path d={buildLinePath(inn1Overs, allOversCount, maxCum, 360, 170, "cumulativeRuns")} fill="none" stroke="#F5B942" strokeWidth="2.5" strokeLinecap="round" />
              <path d={buildLinePath(inn2Overs, allOversCount, maxCum, 360, 170, "cumulativeRuns")} fill="none" stroke="#63D7C0" strokeWidth="2.5" strokeLinecap="round" />
              {inn1Overs.map((pt) => {
                const { x, y } = getCoord(pt, allOversCount, maxCum, 360, 170, "cumulativeRuns");
                return (
                  <circle
                    key={`rp1-${pt.overNumber}`}
                    cx={x}
                    cy={y}
                    r={pt.wickets > 0 ? 4.5 : 3.2}
                    fill={pt.wickets > 0 ? "#F05D6D" : "#F5B942"}
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered({ inn: 1, pt })}
                  />
                );
              })}
              {inn2Overs.map((pt) => {
                const { x, y } = getCoord(pt, allOversCount, maxCum, 360, 170, "cumulativeRuns");
                return (
                  <circle
                    key={`rp2-${pt.overNumber}`}
                    cx={x}
                    cy={y}
                    r={pt.wickets > 0 ? 4.5 : 3.2}
                    fill={pt.wickets > 0 ? "#F05D6D" : "#63D7C0"}
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered({ inn: 2, pt })}
                  />
                );
              })}
            </svg>
          )}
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
          {!hasOverData ? (
            <div className="flex h-44 items-center justify-center text-center text-xs text-cricket-muted">
              Waiting for deliveries to plot momentum bars...
            </div>
          ) : (
            <svg viewBox="0 0 360 170" className="h-44 w-full" role="img" aria-label="Over by over momentum chart">
              <line x1="28" y1="148" x2="348" y2="148" stroke="#2E4E6E" strokeWidth="1" />
              {Array.from({ length: allOversCount }).map((_, idx) => {
                const ov = idx + 1;
                const o1 = inn1Overs.find((x) => x.overNumber === ov);
                const o2 = inn2Overs.find((x) => x.overNumber === ov);
                const slotW = 312 / allOversCount;
                const barW = Math.max(4, Math.min(12, slotW * 0.36));
                const xBase = 34 + idx * slotW;
                const h1 = o1 ? (o1.runs / maxOverRuns) * 124 : 0;
                const h2 = o2 ? (o2.runs / maxOverRuns) * 124 : 0;
                return (
                  <g key={ov}>
                    {o1 && (
                      <rect
                        x={xBase}
                        y={148 - h1}
                        width={barW}
                        height={Math.max(2, h1)}
                        rx="2"
                        fill="#F5B942"
                        className="cursor-pointer"
                        onMouseEnter={() => setHovered({ inn: 1, pt: o1 })}
                      />
                    )}
                    {o1 && o1.wickets > 0 && <circle cx={xBase + barW / 2} cy={Math.max(10, 142 - h1)} r="3" fill="#F05D6D" />}
                    {o2 && (
                      <rect
                        x={xBase + barW + 2}
                        y={148 - h2}
                        width={barW}
                        height={Math.max(2, h2)}
                        rx="2"
                        fill="#63D7C0"
                        className="cursor-pointer"
                        onMouseEnter={() => setHovered({ inn: 2, pt: o2 })}
                      />
                    )}
                    {o2 && o2.wickets > 0 && <circle cx={xBase + barW + 2 + barW / 2} cy={Math.max(10, 142 - h2)} r="3" fill="#F05D6D" />}
                    <text x={xBase + barW} y="162" fill="#AABBD0" fontSize="8" textAnchor="middle">{ov}</text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Run Rate Trend */}
        <div className="glass-card rounded-2xl p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-cricket-text">
              <TrendingUp className="h-4 w-4 text-cricket-success" />
              Run Rate Curve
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
          {!hasOverData ? (
            <div className="flex h-44 items-center justify-center text-center text-xs text-cricket-muted">
              Waiting for deliveries to plot run rate...
            </div>
          ) : (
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
              <path d={buildLinePath(inn1Overs, allOversCount, maxRR, 360, 170, "runRate")} fill="none" stroke="#F5B942" strokeWidth="2.5" strokeLinecap="round" />
              <path d={buildLinePath(inn2Overs, allOversCount, maxRR, 360, 170, "runRate")} fill="none" stroke="#63D7C0" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 2" />
              {inn1Overs.map((pt) => {
                const { x, y } = getCoord(pt, allOversCount, maxRR, 360, 170, "runRate");
                return (
                  <circle
                    key={`rr1-${pt.overNumber}`}
                    cx={x}
                    cy={y}
                    r={3.2}
                    fill="#F5B942"
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered({ inn: 1, pt })}
                  />
                );
              })}
              {inn2Overs.map((pt) => {
                const { x, y } = getCoord(pt, allOversCount, maxRR, 360, 170, "runRate");
                return (
                  <circle
                    key={`rr2-${pt.overNumber}`}
                    cx={x}
                    cy={y}
                    r={3.2}
                    fill="#63D7C0"
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered({ inn: 2, pt })}
                  />
                );
              })}
            </svg>
          )}
        </div>
      </div>

      {/* Wicket Timeline + Pitch Map / Wagon Wheel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="glass-card rounded-2xl p-4 lg:col-span-5">
          <h3 className="mb-3 font-display text-base font-bold text-cricket-text">Wicket Timeline</h3>
          {wicketTimeline.length === 0 ? (
            <p className="py-10 text-center text-xs text-cricket-muted">No wickets fallen yet.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {wicketTimeline.map((w) => (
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
          <PitchAndWagon shots={shotPoints} trackingSource={data.trackingSource} />
        </div>
      </div>

      {/* Pitch Length & Field Zone Tables (when returned by backend) */}
      {(pitchAnalysis.length > 0 || fieldZones.length > 0) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {pitchAnalysis.length > 0 && (
            <div className="glass-card rounded-2xl p-4">
              <h3 className="mb-2 font-display text-base font-bold text-cricket-text">Pitch Length Analysis</h3>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stadium-border text-[10px] uppercase text-cricket-muted">
                  <tr>
                    <th className="py-1.5">Length</th>
                    <th className="py-1.5 text-right">Balls</th>
                    <th className="py-1.5 text-right">Runs</th>
                    <th className="py-1.5 text-right">Wkts</th>
                    <th className="py-1.5 text-right">4s/6s</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stadium-border/50">
                  {pitchAnalysis.map((row) => (
                    <tr key={row.length}>
                      <td className="py-1.5 font-semibold text-cricket-text">{row.length}</td>
                      <td className="py-1.5 text-right text-cricket-muted tabular-score">{row.balls}</td>
                      <td className="py-1.5 text-right font-bold text-gold tabular-score">{row.runs}</td>
                      <td className="py-1.5 text-right text-cricket-error tabular-score">{row.wickets}</td>
                      <td className="py-1.5 text-right text-[#22C55E] tabular-score">{row.boundaries}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {fieldZones.length > 0 && (
            <div className="glass-card rounded-2xl p-4">
              <h3 className="mb-2 font-display text-base font-bold text-cricket-text">Field Zone Shot Distribution</h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {fieldZones.map((fz) => (
                  <div key={fz.zone} className="flex items-center justify-between rounded-lg bg-stadium-bg/70 px-2.5 py-2">
                    <div>
                      <div className="font-semibold text-cricket-text">{fz.zone}</div>
                      <div className="text-[10px] text-cricket-muted">
                        {fz.shots} shots ({fz.fours}×4, {fz.sixes}×6)
                      </div>
                    </div>
                    <span className="font-display text-base font-bold text-[#8B5CF6] tabular-score">{fz.runs}r</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
