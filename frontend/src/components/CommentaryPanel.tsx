"use client";

import { useState, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Radio, Sparkles } from "lucide-react";
import { useMatchStore } from "@/store/useMatchStore";
import { formatOverBall, getBallBadge } from "@/lib/utils";

type FilterMode = "all" | "wickets" | "fours" | "sixes" | "overs";

const TONE_STYLES = {
  wicket: {
    card: "border-cricket-error/45 bg-cricket-error/10",
    badge: "bg-cricket-error text-white",
    pill: "text-rose-200 bg-rose-950/60",
  },
  six: {
    card: "border-gold/50 bg-gold/10",
    badge: "bg-gold text-stadium-bg",
    pill: "text-amber-200 bg-amber-950/60",
  },
  four: {
    card: "border-mint/45 bg-mint/10",
    badge: "bg-mint text-stadium-bg",
    pill: "text-teal-100 bg-teal-950/60",
  },
  extra: {
    card: "border-sky-400/35 bg-sky-500/10",
    badge: "bg-sky-400 text-stadium-bg",
    pill: "text-sky-200 bg-sky-950/60",
  },
  run: {
    card: "border-stadium-border/75 bg-stadium-bg/55",
    badge: "bg-stadium-card text-cricket-text",
    pill: "text-cricket-muted bg-stadium-secondary",
  },
  dot: {
    card: "border-stadium-border/55 bg-stadium-bg/35",
    badge: "bg-stadium-secondary text-cricket-muted border border-stadium-border",
    pill: "text-cricket-muted bg-stadium-bg/60",
  },
} as const;

export function CommentaryPanel({ maxHeightClass = "lg:max-h-[760px]" }: { maxHeightClass?: string }) {
  const balls = useMatchStore((s) => s.balls);
  const scoreboard = useMatchStore((s) => s.scoreboard);
  const [filter, setFilter] = useState<FilterMode>("all");

  const filtered = useMemo(() => {
    switch (filter) {
      case "wickets":
        return balls.filter((b) => b.isWicket);
      case "fours":
        return balls.filter((b) => b.runs === 4 && !b.isWicket);
      case "sixes":
        return balls.filter((b) => b.runs === 6 && !b.isWicket);
      default:
        return balls;
    }
  }, [balls, filter]);

  const overGroups = useMemo(() => {
    if (filter !== "overs") return [];
    const map = new Map<string, { key: string; innings: number; over: number; bowler: string; runs: number; wickets: number; balls: typeof balls }>();
    for (const b of balls) {
      const key = `${b.innings}-${b.over}`;
      const existing = map.get(key) || {
        key,
        innings: b.innings,
        over: b.over,
        bowler: b.bowler,
        runs: 0,
        wickets: 0,
        balls: [],
      };
      existing.runs += b.runs + b.extras;
      if (b.isWicket) existing.wickets += 1;
      existing.balls.push(b);
      map.set(key, existing);
    }
    return Array.from(map.values());
  }, [balls, filter]);

  const FILTERS: { id: FilterMode; label: string }[] = [
    { id: "all", label: "All" },
    { id: "wickets", label: "Wickets" },
    { id: "fours", label: "Fours" },
    { id: "sixes", label: "Sixes" },
    { id: "overs", label: "Overs" },
  ];

  return (
    <section className="glass-card flex flex-col overflow-hidden rounded-2xl">
      <div className="border-b border-stadium-border px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-wide text-cricket-text">
            <Radio className="h-4 w-4 text-gold" />
            Live Commentary
          </h2>
          <span className="rounded-full border border-stadium-border bg-stadium-bg px-2 py-0.5 text-[10px] font-semibold text-cricket-muted tabular-score">
            {balls.length} balls
          </span>
        </div>

        {/* Crickiz-inspired recent balls strip */}
        {balls.length > 0 && (
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {balls.slice(0, 12).map((b) => {
              const { label, tone } = getBallBadge(b);
              return (
                <span
                  key={`strip-${b.seq}`}
                  className={`flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-1.5 font-display text-xs font-bold ${TONE_STYLES[tone].badge}`}
                  title={`Over ${formatOverBall(b.over, b.ball)} · Seq #${b.seq}`}
                >
                  {label}
                </span>
              );
            })}
          </div>
        )}

        <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                filter === f.id
                  ? "bg-gold text-stadium-bg"
                  : "border border-stadium-border bg-stadium-bg/70 text-cricket-muted hover:border-gold/40 hover:text-cricket-text"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`flex-1 space-y-2 overflow-y-auto p-3 ${maxHeightClass}`}>
        {balls.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center px-4">
            <Radio className={`mb-2 h-7 w-7 ${scoreboard?.status === "LIVE" ? "animate-pulse text-gold" : "text-cricket-muted"}`} />
            <p className="text-xs font-semibold text-cricket-text">
              {scoreboard?.status === "UPCOMING"
                ? "Match hasn't started yet"
                : scoreboard?.status === "COMPLETED"
                ? "No ball-by-ball log archived for this match"
                : "Waiting for live deliveries..."}
            </p>
            <p className="mt-1 text-[11px] text-cricket-muted">
              {scoreboard?.status === "UPCOMING"
                ? "Live commentary will stream here automatically at first ball."
                : scoreboard?.status === "COMPLETED"
                ? scoreboard.resultText || "Final summary is shown in the header above."
                : "Centralized simulator bowls every 3 seconds automatically."}
            </p>
          </div>
        ) : filter === "overs" ? (
          overGroups.map((og) => (
            <div key={og.key} className="rounded-xl border border-gold/30 bg-stadium-bg/70 p-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-display text-sm font-bold text-gold">
                    END OF OVER {og.over} <span className="text-xs font-medium text-cricket-muted">(Inn {og.innings})</span>
                  </span>
                  <div className="text-[11px] text-cricket-muted">Bowler: {og.bowler}</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-lg font-bold leading-none text-mint tabular-score">
                    {og.runs} runs
                  </div>
                  {og.wickets > 0 && (
                    <span className="text-[10px] font-bold text-cricket-error">{og.wickets} wkt</span>
                  )}
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[...og.balls].reverse().map((b) => {
                  const { label, tone } = getBallBadge(b);
                  return (
                    <span
                      key={b.seq}
                      className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 font-display text-[11px] font-bold ${TONE_STYLES[tone].badge}`}
                    >
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          ))
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-xs text-cricket-muted">
            No deliveries match the &ldquo;{filter}&rdquo; filter yet.
          </p>
        ) : (
          <AnimatePresence initial={false}>
            {filtered.slice(0, 45).map((b) => {
              const { label, tone } = getBallBadge(b);
              const style = TONE_STYLES[tone];
              const total = b.runs + b.extras;

              return (
                <motion.article
                  key={b.seq}
                  layout
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`rounded-xl border p-2.5 transition ${style.card}`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="flex shrink-0 flex-col items-center gap-0.5">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg font-display text-sm font-bold ${style.badge}`}
                      >
                        {label}
                      </span>
                      <span className="font-display text-[10px] font-semibold text-cricket-muted tabular-score">
                        {formatOverBall(b.over, b.ball)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                        <span className="font-semibold text-cricket-text truncate">
                          {b.bowler} <span className="text-cricket-muted">→</span> {b.batsman}
                        </span>
                        <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${style.pill}`}>
                          {b.isWicket
                            ? "OUT"
                            : b.extraType
                            ? b.extraType.replace("_", " ")
                            : `${total}r`}
                        </span>
                      </div>
                      <p className="mt-1 flex items-start gap-1 text-[11px] leading-relaxed text-cricket-text/95">
                        <Sparkles
                          className={`mt-0.5 h-3 w-3 shrink-0 ${
                            b.commentarySource === "AI" ? "text-mint" : "text-cricket-muted"
                          }`}
                        />
                        <span>{b.commentary}</span>
                      </p>
                      <div className="mt-1 flex items-center justify-between text-[9px] text-cricket-muted">
                        <span>Seq #{b.seq} · Inn {b.innings}</span>
                        {b.commentarySource === "AI" && (
                          <span className="font-semibold text-mint">AI Generated</span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </section>
  );
}
