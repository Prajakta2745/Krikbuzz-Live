"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useMatchStore } from "@/store/useMatchStore";
import { ScorecardDto } from "@/types/cricket";

export function ScorecardPanel() {
  const matchId = useMatchStore((s) => s.matchId);
  const scoreboard = useMatchStore((s) => s.scoreboard);
  const [selectedInnings, setSelectedInnings] = useState<number | null>(null);

  useEffect(() => {
    setSelectedInnings(null);
  }, [matchId]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["scorecard", matchId],
    queryFn: () =>
      apiFetch<ScorecardDto>(`/api/matches/${encodeURIComponent(matchId)}/scorecard`),
    refetchInterval: scoreboard?.status === "LIVE" ? 6_000 : false,
  });

  if (isError && !data) {
    return (
      <section className="glass-card rounded-2xl p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-cricket-error">Could not load scorecard</p>
        <p className="text-xs text-cricket-muted">{error instanceof Error ? error.message : "Backend unavailable"}</p>
        <button
          onClick={() => refetch()}
          className="rounded-xl bg-gold px-4 py-2 text-xs font-bold text-stadium-bg hover:brightness-110"
        >
          Retry
        </button>
      </section>
    );
  }

  if (isLoading || !data) {
    return (
      <section className="glass-card rounded-2xl p-5 space-y-3 animate-pulse">
        <div className="h-5 w-48 rounded bg-stadium-card" />
        <div className="h-32 w-full rounded-xl bg-stadium-bg/70" />
        <div className="h-28 w-full rounded-xl bg-stadium-bg/60" />
      </section>
    );
  }

  const activeInnNum = selectedInnings ?? data.currentInnings;
  const inn =
    data.innings.find((i) => i.innings === activeInnNum) ?? data.innings[data.innings.length - 1];

  return (
    <section className="glass-card overflow-hidden rounded-2xl">
      {/* Header + Innings Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stadium-border px-4 py-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-wide text-cricket-text">
          <ClipboardList className="h-4 w-4 text-gold" />
          {scoreboard?.status === "COMPLETED" ? "Full Match Scorecard" : "Live Scorecard"}
        </h2>
        <div className="flex gap-1.5">
          {data.innings.map((item) => (
            <button
              key={item.innings}
              onClick={() => setSelectedInnings(item.innings)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition tabular-score ${
                item.innings === inn.innings
                  ? "bg-gold/20 border border-gold/50 text-gold"
                  : "border border-stadium-border bg-stadium-bg/60 text-cricket-muted hover:text-cricket-text"
              }`}
            >
              {item.battingTeam} {item.score}/{item.wickets} ({item.overs})
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* Current Partnership Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold/25 bg-stadium-bg/65 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-cricket-muted">
            <Users className="h-4 w-4 text-mint" />
            <span>
              Partnership:{" "}
              <strong className="text-cricket-text">
                {inn.currentPartnership.batterOne || "—"} &amp; {inn.currentPartnership.batterTwo || "—"}
              </strong>
            </span>
          </div>
          <span className="font-display text-sm font-bold text-gold tabular-score">
            {inn.currentPartnership.runs} runs ({inn.currentPartnership.balls} balls)
          </span>
        </div>

        {/* Batting Table */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-cricket-muted">
            <span>Batting — {inn.battingTeam}</span>
            <span className="text-mint">RR: {inn.runRate.toFixed(2)}</span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-stadium-border">
            <table className="w-full min-w-[440px] text-left text-xs">
              <thead className="bg-stadium-bg/90 text-[10px] uppercase tracking-wider text-cricket-muted">
                <tr>
                  <th className="px-3 py-2 font-semibold">Batter</th>
                  <th className="px-2 py-2 text-right font-semibold">R</th>
                  <th className="px-2 py-2 text-right font-semibold">B</th>
                  <th className="px-2 py-2 text-right font-semibold">4s</th>
                  <th className="px-2 py-2 text-right font-semibold">6s</th>
                  <th className="px-3 py-2 text-right font-semibold">SR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stadium-border/60">
                {inn.batting.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-5 text-center text-cricket-muted">
                      No batting data recorded yet.
                    </td>
                  </tr>
                ) : (
                  inn.batting.map((b) => (
                    <tr
                      key={b.name}
                      className={`transition ${
                        !b.out ? "bg-stadium-card/55 hover:bg-stadium-card/80" : "hover:bg-stadium-bg/40"
                      }`}
                    >
                      <td className="px-3 py-2">
                        <div className="font-semibold text-cricket-text">
                          {b.name}
                          {b.onStrike && <span className="ml-1 text-gold">*</span>}
                        </div>
                        <div className="text-[10px] text-cricket-muted">{b.dismissal}</div>
                      </td>
                      <td className="px-2 py-2 text-right font-display text-sm font-bold text-gold tabular-score">
                        {b.runs}
                      </td>
                      <td className="px-2 py-2 text-right text-cricket-muted tabular-score">{b.balls}</td>
                      <td className="px-2 py-2 text-right text-cricket-muted tabular-score">{b.fours}</td>
                      <td className="px-2 py-2 text-right text-cricket-muted tabular-score">{b.sixes}</td>
                      <td className="px-3 py-2 text-right font-display font-semibold text-mint tabular-score">
                        {b.strikeRate.toFixed(1)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-cricket-muted">
            <span>
              Extras: <strong className="text-cricket-text">{inn.extrasTotal}</strong> (wd {inn.wides}, nb {inn.noBalls}, b {inn.byes}, lb {inn.legByes})
            </span>
            <span className="font-display font-bold text-gold">
              Total: {inn.score}/{inn.wickets} ({inn.overs} ov)
            </span>
          </div>
        </div>

        {/* Bowling Table */}
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-cricket-muted">
            Bowling — {inn.bowlingTeam}
          </div>
          <div className="overflow-x-auto rounded-xl border border-stadium-border">
            <table className="w-full min-w-[400px] text-left text-xs">
              <thead className="bg-stadium-bg/90 text-[10px] uppercase tracking-wider text-cricket-muted">
                <tr>
                  <th className="px-3 py-2 font-semibold">Bowler</th>
                  <th className="px-2 py-2 text-right font-semibold">O</th>
                  <th className="px-2 py-2 text-right font-semibold">M</th>
                  <th className="px-2 py-2 text-right font-semibold">R</th>
                  <th className="px-2 py-2 text-right font-semibold">W</th>
                  <th className="px-3 py-2 text-right font-semibold">ECON</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stadium-border/60">
                {inn.bowling.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-4 text-center text-cricket-muted">
                      No bowling data recorded yet.
                    </td>
                  </tr>
                ) : (
                  inn.bowling.map((bw) => (
                    <tr key={bw.name} className="hover:bg-stadium-bg/40">
                      <td className="px-3 py-2 font-semibold text-cricket-text">{bw.name}</td>
                      <td className="px-2 py-2 text-right text-cricket-muted tabular-score">{bw.overs}</td>
                      <td className="px-2 py-2 text-right text-cricket-muted tabular-score">{bw.maidens}</td>
                      <td className="px-2 py-2 text-right text-cricket-muted tabular-score">{bw.runsConceded}</td>
                      <td className="px-2 py-2 text-right font-display text-sm font-bold text-cricket-success tabular-score">
                        {bw.wickets}
                      </td>
                      <td className="px-3 py-2 text-right font-display font-semibold text-cricket-text tabular-score">
                        {bw.economy.toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Fall of Wickets */}
        {inn.fallOfWickets.length > 0 && (
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-cricket-muted">
              Fall of Wickets
            </div>
            <div className="flex flex-wrap gap-1.5">
              {inn.fallOfWickets.map((f) => (
                <span
                  key={f.wicketNumber}
                  className="rounded-lg border border-cricket-error/35 bg-cricket-error/15 px-2.5 py-1 text-[11px] text-rose-100 tabular-score"
                >
                  <strong>{f.scoreAtFall}-{f.wicketNumber}</strong> {f.batsman} ({f.overBall})
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Previous Overs */}
        {inn.previousOvers.length > 0 && (
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-cricket-muted">
              Previous Overs
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {inn.previousOvers.map((ov) => (
                <div
                  key={ov.overNumber}
                  className="shrink-0 rounded-xl border border-stadium-border bg-stadium-bg/70 px-3 py-2"
                >
                  <div className="mb-1 flex items-center justify-between gap-3 text-[10px]">
                    <span className="font-bold text-cricket-text">Ov {ov.overNumber}</span>
                    <span className="font-display font-bold text-gold tabular-score">{ov.runs}r</span>
                  </div>
                  <div className="flex gap-1">
                    {ov.balls.map((sym, idx) => (
                      <span
                        key={idx}
                        className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[9px] font-bold ${
                          sym === "W"
                            ? "bg-cricket-error text-white"
                            : sym === "6"
                            ? "bg-gold text-stadium-bg"
                            : sym === "4"
                            ? "bg-mint text-stadium-bg"
                            : "bg-stadium-card text-cricket-muted"
                        }`}
                      >
                        {sym}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
