"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  BarChart3,
  ClipboardList,
  Crosshair,
  Sparkles,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { AiSummaryDto, MatchAnalyticsDto, OverPointDto, ScoreboardDto, ScorecardDto } from "@/types/cricket";
import { getTeamFlag, getTeamFullName } from "@/lib/utils";
import { ScorecardPanel } from "./ScorecardPanel";
import { PitchAndWagon } from "./PitchAndWagon";
import { LeaderboardPanel } from "./LeaderboardPanel";

type PostMatchTab = "overview" | "scorecard" | "charts" | "shots" | "summary" | "leaderboard";

function buildPath(points: OverPointDto[], maxOvers: number, maxVal: number, key: "cumulativeRuns" | "runRate") {
  if (points.length === 0) return "";
  return points
    .map((p, idx) => {
      const x = 36 + ((p.overNumber - 0.5) / Math.max(1, maxOvers)) * 312;
      const y = 152 - (p[key] / Math.max(1, maxVal)) * 134;
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function CompletedMatchDashboard({
  matchId,
  scoreboard,
  onGoPredict,
}: {
  matchId: string;
  scoreboard: ScoreboardDto;
  onGoPredict?: () => void;
}) {
  const [tab, setTab] = useState<PostMatchTab>("overview");
  const [hoveredOver, setHoveredOver] = useState<{ inn: number; pt: OverPointDto } | null>(null);

  const { data: analytics, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["analytics", matchId],
    queryFn: () => apiFetch<MatchAnalyticsDto>(`/api/matches/${encodeURIComponent(matchId)}/analytics`),
  });

  const { data: scorecard } = useQuery({
    queryKey: ["scorecard", matchId],
    queryFn: () => apiFetch<ScorecardDto>(`/api/matches/${encodeURIComponent(matchId)}/scorecard`),
  });

  const { data: summaries = [] } = useQuery({
    queryKey: ["summaries", matchId],
    queryFn: () => apiFetch<AiSummaryDto[]>(`/api/matches/${encodeURIComponent(matchId)}/summaries`),
  });

  const inn1Card = scorecard?.innings.find((i) => i.innings === 1);
  const inn2Card = scorecard?.innings.find((i) => i.innings === 2);
  const team1Code = inn1Card?.battingTeam || scoreboard.teamA;
  const team2Code = inn2Card?.battingTeam || scoreboard.teamB;
  const team1ScoreLabel = inn1Card
    ? `${inn1Card.score}/${inn1Card.wickets}`
    : scoreboard.firstInningsScore !== null
    ? `${scoreboard.firstInningsScore}`
    : `${scoreboard.currentScore}/${scoreboard.wickets}`;
  const team1OversLabel = inn1Card ? `Innings 1 · ${inn1Card.overs} ov` : "Innings 1";
  const team2ScoreLabel = inn2Card
    ? `${inn2Card.score}/${inn2Card.wickets}`
    : `${scoreboard.currentScore}/${scoreboard.wickets}`;
  const team2OversLabel = inn2Card ? `(${inn2Card.overs} overs)` : `(${scoreboard.overs} overs)`;

  const TABS: { id: PostMatchTab; label: string; icon: typeof Trophy }[] = [
    { id: "overview", label: "Overview", icon: Trophy },
    { id: "scorecard", label: "Scorecard", icon: ClipboardList },
    { id: "charts", label: "Momentum & RR", icon: TrendingUp },
    { id: "shots", label: "Pitch & Wagon", icon: Crosshair },
    { id: "summary", label: "Highlights", icon: Sparkles },
    { id: "leaderboard", label: "Leaderboard", icon: Award },
  ];

  const inn1Overs = analytics?.inningsOneOvers ?? [];
  const inn2Overs = analytics?.inningsTwoOvers ?? [];
  const phaseStats = analytics?.phaseStats ?? [];
  const wicketTimeline = analytics?.wicketTimeline ?? [];
  const shotPoints = analytics?.shotPoints ?? [];
  const pitchAnalysis = analytics?.pitchAnalysis ?? [];
  const fieldZones = analytics?.fieldZones ?? [];

  const allOversCount = Math.max(6, inn1Overs.length, inn2Overs.length);
  const maxCum = Math.max(
    40,
    ...inn1Overs.map((o) => o.cumulativeRuns),
    ...inn2Overs.map((o) => o.cumulativeRuns)
  );
  const maxOverRuns = Math.max(
    12,
    ...inn1Overs.map((o) => o.runs),
    ...inn2Overs.map((o) => o.runs)
  );
  const maxRR = Math.max(
    10,
    ...inn1Overs.map((o) => o.runRate),
    ...inn2Overs.map((o) => o.runRate)
  );

  return (
    <div className="space-y-5">
      {/* 1. Prominent Post-Match Final Result Card */}
      <section className="overflow-hidden rounded-3xl border border-gold/45 bg-[#0F172A] shadow-glass">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#22C55E] via-gold to-[#8B5CF6]" />
        <div className="p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#22C55E]">
              COMPLETED · FINAL RESULT
            </span>
            <span className="text-xs text-cricket-muted">{scoreboard.venue || scoreboard.seriesName || "Krikbuzz Live"}</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-center">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{getTeamFlag(team1Code)}</span>
              <div>
                <div className="font-display text-lg font-bold text-cricket-text">{getTeamFullName(team1Code)}</div>
                <div className="font-display text-3xl font-bold text-gold tabular-score">
                  {team1ScoreLabel}
                </div>
                <div className="text-[11px] text-cricket-muted">{team1OversLabel}</div>
              </div>
            </div>

            <div className="text-center">
              <div className="rounded-2xl border border-gold/35 bg-gold/15 px-4 py-3">
                <div className="font-display text-lg font-bold text-gold">
                  {scoreboard.resultText || "Match Completed"}
                </div>
                {analytics?.playerOfTheMatch && (
                  <div className="mt-1 text-xs text-cricket-text">
                    Player of the Match:{" "}
                    <strong className="text-[#22C55E]">{analytics.playerOfTheMatch.name}</strong>{" "}
                    <span className="text-cricket-muted">({analytics.playerOfTheMatch.summary})</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 text-right">
              <div>
                <div className="font-display text-lg font-bold text-cricket-text">{getTeamFullName(team2Code)}</div>
                <div className="font-display text-3xl font-bold text-[#22C55E] tabular-score">
                  {team2ScoreLabel}
                </div>
                <div className="text-[11px] text-cricket-muted">{team2OversLabel}</div>
              </div>
              <span className="text-3xl">{getTeamFlag(team2Code)}</span>
            </div>
          </div>

          {/* Match Quick Totals */}
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-stadium-border pt-4 sm:grid-cols-4 text-center">
            <div className="rounded-xl bg-stadium-secondary/80 py-2.5">
              <div className="font-display text-2xl font-bold text-[#22C55E] tabular-score">
                {analytics?.totalBoundaries ?? 0}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-cricket-muted">Fours (4s)</div>
            </div>
            <div className="rounded-xl bg-stadium-secondary/80 py-2.5">
              <div className="font-display text-2xl font-bold text-[#8B5CF6] tabular-score">
                {analytics?.totalSixes ?? 0}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-cricket-muted">Sixes (6s)</div>
            </div>
            <div className="rounded-xl bg-stadium-secondary/80 py-2.5">
              <div className="font-display text-2xl font-bold text-gold tabular-score">
                {analytics?.totalExtras ?? 0}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-cricket-muted">Extras</div>
            </div>
            <div className="rounded-xl bg-stadium-secondary/80 py-2.5">
              <div className="font-display text-2xl font-bold text-cricket-text tabular-score">
                {(analytics?.averageRunRate ?? scoreboard.runRate).toFixed(2)}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-cricket-muted">Avg Run Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* Section Tabs */}
      <nav className="flex gap-1.5 overflow-x-auto rounded-xl border border-stadium-border bg-stadium-secondary p-1.5 no-scrollbar">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === id
                ? "bg-[#22C55E] text-[#0F172A]"
                : "text-cricket-muted hover:bg-stadium-card hover:text-cricket-text"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </nav>

      {isError && !analytics && (
        <div className="rounded-2xl border border-[#EF4444]/45 bg-[#EF4444]/15 p-6 text-center space-y-2">
          <p className="text-xs font-semibold text-[#EF4444]">Could not load completed match analytics</p>
          <p className="text-[11px] text-cricket-muted">
            {error instanceof Error ? error.message : "Backend may be waking up or unreachable."}
          </p>
          <button onClick={() => refetch()} className="rounded-lg bg-gold px-4 py-1.5 text-xs font-bold text-stadium-bg">
            Retry
          </button>
        </div>
      )}

      {isLoading && !analytics && (
        <div className="glass-card h-56 animate-pulse rounded-2xl" />
      )}

      {/* OVERVIEW / CHARTS */}
      {(tab === "overview" || tab === "charts") && analytics && (
        <div className="space-y-5">
          {/* High / Low Over Highlights + Phase Stats */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-[#22C55E]/35 bg-[#0F172A] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#22C55E]">Highest-Scoring Over</div>
              {analytics.highestOver ? (
                <div className="mt-1 font-display text-2xl font-bold text-cricket-text tabular-score">
                  {analytics.highestOver.runs} runs{" "}
                  <span className="text-sm font-medium text-cricket-muted">
                    (Inn {analytics.highestOver.innings}, Ov {analytics.highestOver.overNumber})
                  </span>
                </div>
              ) : (
                <div className="mt-1 text-xs text-cricket-muted">No over data recorded</div>
              )}
            </div>

            <div className="rounded-2xl border border-[#EF4444]/35 bg-[#0F172A] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#EF4444]">Lowest-Scoring Over</div>
              {analytics.lowestOver ? (
                <div className="mt-1 font-display text-2xl font-bold text-cricket-text tabular-score">
                  {analytics.lowestOver.runs} runs{" "}
                  <span className="text-sm font-medium text-cricket-muted">
                    (Inn {analytics.lowestOver.innings}, Ov {analytics.lowestOver.overNumber})
                  </span>
                </div>
              ) : (
                <div className="mt-1 text-xs text-cricket-muted">No over data recorded</div>
              )}
            </div>

            <div className="rounded-2xl border border-[#8B5CF6]/35 bg-[#0F172A] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8B5CF6]">Phase Breakdown (RR)</div>
              <div className="mt-1.5 flex justify-between text-xs">
                {phaseStats.length === 0 ? (
                  <span className="text-[11px] text-cricket-muted">No phase stats available yet</span>
                ) : (
                  phaseStats.map((ph) => (
                    <div key={ph.phase} className="text-center">
                      <div className="font-display text-base font-bold text-cricket-text tabular-score">
                        {ph.runRate.toFixed(1)}
                      </div>
                      <div className="text-[9px] text-cricket-muted">
                        {ph.phase} ({ph.oversRange})
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Interactive Run Progression */}
            <div className="rounded-2xl border border-stadium-border bg-[#0F172A] p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-cricket-text">
                  <TrendingUp className="h-4 w-4 text-[#22C55E]" /> Run Progression
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  <span className="inline-flex items-center gap-1 text-[#22C55E]">
                    <span className="h-2 w-2 rounded-full bg-[#22C55E]" /> {team1Code} (Inn 1)
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#8B5CF6]">
                    <span className="h-2 w-2 rounded-full bg-[#8B5CF6]" /> {team2Code} (Inn 2)
                  </span>
                  {hoveredOver ? (
                    <span className="rounded bg-stadium-card px-2 py-0.5 font-semibold text-gold tabular-score">
                      Inn {hoveredOver.inn} · Ov {hoveredOver.pt.overNumber}: {hoveredOver.pt.cumulativeRuns} runs ({hoveredOver.pt.runs} in over)
                    </span>
                  ) : (
                    <span className="text-cricket-muted">Hover points</span>
                  )}
                </div>
              </div>
              <svg viewBox="0 0 360 175" className="h-48 w-full">
                {[0, 0.5, 1].map((t) => {
                  const y = 152 - t * 134;
                  return (
                    <g key={t}>
                      <line x1="36" y1={y} x2="348" y2={y} stroke="#1E293B" strokeDasharray="3 3" />
                      <text x="4" y={y + 3} fill="#94A3B8" fontSize="9">{Math.round(maxCum * t)}</text>
                    </g>
                  );
                })}
                <path d={buildPath(inn1Overs, allOversCount, maxCum, "cumulativeRuns")} fill="none" stroke="#22C55E" strokeWidth="2.5" />
                <path d={buildPath(inn2Overs, allOversCount, maxCum, "cumulativeRuns")} fill="none" stroke="#8B5CF6" strokeWidth="2.5" />
                {inn1Overs.map((pt) => {
                  const cx = 36 + ((pt.overNumber - 0.5) / Math.max(1, allOversCount)) * 312;
                  const cy = 152 - (pt.cumulativeRuns / Math.max(1, maxCum)) * 134;
                  return <circle key={`i1-${pt.overNumber}`} cx={cx} cy={cy} r={pt.wickets > 0 ? 4.5 : 3} fill={pt.wickets > 0 ? "#EF4444" : "#22C55E"} className="cursor-pointer" onMouseEnter={() => setHoveredOver({ inn: 1, pt })} />;
                })}
                {inn2Overs.map((pt) => {
                  const cx = 36 + ((pt.overNumber - 0.5) / Math.max(1, allOversCount)) * 312;
                  const cy = 152 - (pt.cumulativeRuns / Math.max(1, maxCum)) * 134;
                  return <circle key={`i2-${pt.overNumber}`} cx={cx} cy={cy} r={pt.wickets > 0 ? 4.5 : 3} fill={pt.wickets > 0 ? "#EF4444" : "#8B5CF6"} className="cursor-pointer" onMouseEnter={() => setHoveredOver({ inn: 2, pt })} />;
                })}
              </svg>
            </div>

            {/* Over-by-Over Momentum Bar Chart */}
            <div className="rounded-2xl border border-stadium-border bg-[#0F172A] p-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-cricket-text">
                  <BarChart3 className="h-4 w-4 text-[#8B5CF6]" /> Over-by-Over Momentum
                </h3>
                <span className="text-[10px] text-cricket-muted">Red dot = Wicket</span>
              </div>
              <svg viewBox="0 0 360 175" className="h-48 w-full">
                <line x1="32" y1="152" x2="348" y2="152" stroke="#334155" />
                {Array.from({ length: allOversCount }).map((_, idx) => {
                  const ov = idx + 1;
                  const o1 = inn1Overs.find((x) => x.overNumber === ov);
                  const o2 = inn2Overs.find((x) => x.overNumber === ov);
                  const slotW = 310 / allOversCount;
                  const barW = Math.max(4, Math.min(12, slotW * 0.36));
                  const xBase = 36 + idx * slotW;
                  const h1 = o1 ? (o1.runs / maxOverRuns) * 124 : 0;
                  const h2 = o2 ? (o2.runs / maxOverRuns) * 124 : 0;
                  return (
                    <g key={ov}>
                      {o1 && <rect x={xBase} y={152 - h1} width={barW} height={Math.max(2, h1)} rx="2" fill="#22C55E" />}
                      {o1 && o1.wickets > 0 && <circle cx={xBase + barW / 2} cy={Math.max(10, 146 - h1)} r="3.2" fill="#EF4444" />}
                      {o2 && <rect x={xBase + barW + 2} y={152 - h2} width={barW} height={Math.max(2, h2)} rx="2" fill="#8B5CF6" />}
                      {o2 && o2.wickets > 0 && <circle cx={xBase + barW + 2 + barW / 2} cy={Math.max(10, 146 - h2)} r="3.2" fill="#EF4444" />}
                      <text x={xBase + barW} y="166" fill="#94A3B8" fontSize="8" textAnchor="middle">{ov}</text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Run Rate Curve + Wicket Timeline */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-stadium-border bg-[#0F172A] p-4 lg:col-span-6">
              <h3 className="mb-2 font-display text-base font-bold text-cricket-text">Run Rate Progression (RPO)</h3>
              <svg viewBox="0 0 360 170" className="h-44 w-full">
                {[0, 0.5, 1].map((t) => {
                  const y = 152 - t * 134;
                  return (
                    <g key={t}>
                      <line x1="36" y1={y} x2="348" y2={y} stroke="#1E293B" strokeDasharray="3 3" />
                      <text x="4" y={y + 3} fill="#94A3B8" fontSize="9">{(maxRR * t).toFixed(0)}</text>
                    </g>
                  );
                })}
                <path d={buildPath(inn1Overs, allOversCount, maxRR, "runRate")} fill="none" stroke="#22C55E" strokeWidth="2.5" />
                <path d={buildPath(inn2Overs, allOversCount, maxRR, "runRate")} fill="none" stroke="#F5B942" strokeWidth="2.5" strokeDasharray="4 2" />
              </svg>
            </div>

            <div className="rounded-2xl border border-stadium-border bg-[#0F172A] p-4 lg:col-span-6">
              <h3 className="mb-3 font-display text-base font-bold text-cricket-text">Wicket Timeline</h3>
              {wicketTimeline.length === 0 ? (
                <p className="py-10 text-center text-xs text-cricket-muted">No wickets archived for this match.</p>
              ) : (
                <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {wicketTimeline.map((w, idx) => (
                    <div key={w.seq} className="flex items-center justify-between rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 py-2 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EF4444] font-display text-xs font-bold text-white">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="font-bold text-cricket-text">{w.batsman} ({w.dismissalType})</div>
                          <div className="text-[10px] text-cricket-muted">b {w.bowler} · Inn {w.innings}</div>
                        </div>
                      </div>
                      <div className="text-right font-display tabular-score">
                        <div className="font-bold text-[#EF4444]">{w.scoreAtFall}</div>
                        <div className="text-[10px] text-cricket-muted">Ov {w.overBall}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SCORECARD */}
      {(tab === "overview" || tab === "scorecard") && <ScorecardPanel key={matchId} />}

      {/* SHOT ANALYSIS / PITCH MAP / WAGON WHEEL */}
      {(tab === "overview" || tab === "shots") && analytics && (
        <section className="rounded-2xl border border-stadium-border bg-[#0F172A] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-xl font-bold text-cricket-text">
              <Crosshair className="h-5 w-5 text-[#22C55E]" />
              Pitch Map, Shot Analysis &amp; Wagon Wheel
            </h3>
          </div>

          <PitchAndWagon shots={shotPoints} trackingSource={analytics.trackingSource} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Length Analysis */}
            <div className="rounded-xl border border-stadium-border bg-stadium-secondary/70 p-4">
              <h4 className="mb-2 font-display text-sm font-bold text-cricket-text">Pitch Length Analysis</h4>
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] uppercase text-cricket-muted border-b border-stadium-border">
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
                      <td className="py-1.5 text-right text-gold font-bold tabular-score">{row.runs}</td>
                      <td className="py-1.5 text-right text-[#EF4444] tabular-score">{row.wickets}</td>
                      <td className="py-1.5 text-right text-[#22C55E] tabular-score">{row.boundaries}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Field Zone Distribution */}
            <div className="rounded-xl border border-stadium-border bg-stadium-secondary/70 p-4">
              <h4 className="mb-2 font-display text-sm font-bold text-cricket-text">Field Zone Shot Distribution</h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {fieldZones.map((fz) => (
                  <div key={fz.zone} className="flex items-center justify-between rounded-lg bg-[#0F172A] px-2.5 py-2">
                    <div>
                      <div className="font-semibold text-cricket-text">{fz.zone}</div>
                      <div className="text-[10px] text-cricket-muted">{fz.shots} shots ({fz.fours}×4, {fz.sixes}×6)</div>
                    </div>
                    <span className="font-display text-base font-bold text-[#8B5CF6] tabular-score">{fz.runs}r</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* MATCH SUMMARY & HIGHLIGHTS */}
      {(tab === "overview" || tab === "summary") && (
        <section className="rounded-2xl border border-[#8B5CF6]/40 bg-[#0F172A] p-5 space-y-3">
          <h3 className="flex items-center gap-2 font-display text-xl font-bold text-cricket-text">
            <Sparkles className="h-5 w-5 text-[#8B5CF6]" />
            Match Summary &amp; Key Highlights
          </h3>
          {summaries.length === 0 ? (
            <p className="text-xs text-cricket-muted">
              No AI recap has been archived yet for this match. Completed matches generated through live play or the Scorer Panel automatically record highlights here.
            </p>
          ) : (
            <div className="space-y-4">
              {summaries.map((s) => (
                <div key={s.id} className="rounded-xl border border-[#8B5CF6]/30 bg-stadium-secondary/70 p-4 space-y-2">
                  <div className="font-display text-lg font-bold text-cricket-text">{s.headline}</div>
                  <p className="text-xs leading-relaxed text-cricket-muted">{s.summary}</p>
                  <ul className="space-y-1 text-xs text-cricket-text">
                    {s.highlights.map((h, i) => (
                      <li key={i}>• {h}</li>
                    ))}
                  </ul>
                  <div className="grid grid-cols-1 gap-2 pt-2 text-[11px] sm:grid-cols-2">
                    <div className="rounded-lg bg-[#0F172A] px-3 py-2">
                      <span className="text-cricket-muted">Top Batter:</span>{" "}
                      <strong className="text-[#22C55E]">{s.bestBatter}</strong>
                    </div>
                    <div className="rounded-lg bg-[#0F172A] px-3 py-2">
                      <span className="text-cricket-muted">Top Bowler:</span>{" "}
                      <strong className="text-gold">{s.bestBowler}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* UPDATED LEADERBOARD */}
      {(tab === "overview" || tab === "leaderboard") && (
        <LeaderboardPanel defaultScope="overall" matchStatus="COMPLETED" onGoPredict={onGoPredict} />
      )}
    </div>
  );
}
