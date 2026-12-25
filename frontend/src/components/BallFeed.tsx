"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Activity, Sparkles } from "lucide-react";
import { useMatchStore } from "@/store/useMatchStore";
import { formatOverBall, getBallBadge } from "@/lib/utils";

const TONE_STYLES = {
  wicket: {
    ring: "border-neon-red/50 bg-neon-red/10",
    badge: "bg-neon-red text-white shadow-neon-red",
    label: "WICKET",
    labelText: "text-neon-red",
  },
  six: {
    ring: "border-neon-green/50 bg-neon-green/10",
    badge: "bg-neon-green text-slate-950 shadow-neon-green",
    label: "SIX",
    labelText: "text-neon-green",
  },
  four: {
    ring: "border-emerald-400/40 bg-emerald-500/10",
    badge: "bg-emerald-400 text-slate-950",
    label: "FOUR",
    labelText: "text-emerald-300",
  },
  extra: {
    ring: "border-amber-400/40 bg-amber-500/10",
    badge: "bg-amber-400 text-slate-950",
    label: "EXTRA",
    labelText: "text-amber-300",
  },
  run: {
    ring: "border-stadium-border/80 bg-stadium-card/65",
    badge: "bg-slate-700 text-white",
    label: "RUNS",
    labelText: "text-slate-300",
  },
  dot: {
    ring: "border-stadium-border/60 bg-stadium-card/45",
    badge: "bg-slate-800 text-slate-300 border border-slate-600",
    label: "DOT",
    labelText: "text-neon-muted",
  },
} as const;

export function BallFeed() {
  const balls = useMatchStore((s) => s.balls);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-wide text-white">
          <Activity className="h-4 w-4 text-neon-green" />
          Ball-by-Ball Feed
        </h2>
        <span className="rounded-full border border-stadium-border bg-stadium-card/70 px-2.5 py-0.5 text-[11px] font-medium text-neon-muted tabular-score">
          {balls.length} deliveries
        </span>
      </div>

      {/* Quick recent balls pill strip */}
      {balls.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {balls.slice(0, 12).map((b) => {
            const { label, tone } = getBallBadge(b);
            return (
              <span
                key={`pill-${b.seq}`}
                className={`flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full px-2 font-display text-xs font-bold ${TONE_STYLES[tone].badge}`}
                title={`Seq #${b.seq} · Over ${formatOverBall(b.over, b.ball)}`}
              >
                {label}
              </span>
            );
          })}
        </div>
      )}

      {balls.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-neon-green/15 text-neon-green">
            <Activity className="h-6 w-6 animate-pulse" />
          </div>
          <p className="text-sm font-semibold text-white">
            Waiting for the next delivery...
          </p>
          <p className="mt-1 max-w-xs text-xs text-neon-muted">
            The centralized Spring Boot simulator bowls automatically every 3 seconds.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <AnimatePresence initial={false}>
            {balls.slice(0, 30).map((b) => {
              const { label, tone } = getBallBadge(b);
              const style = TONE_STYLES[tone];
              const total = b.runs + b.extras;

              return (
                <motion.article
                  key={b.seq}
                  layout
                  initial={{ opacity: 0, y: -14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 28 }}
                  className={`rounded-2xl border p-3.5 backdrop-blur-md transition ${style.ring}`}
                >
                  <div className="flex items-start gap-3">
                    {/* Result Circle */}
                    <div className="flex flex-col items-center gap-1 pt-0.5">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-base font-bold ${style.badge}`}
                      >
                        {label}
                      </span>
                      <span className="font-display text-[11px] font-semibold text-neon-muted tabular-score">
                        {formatOverBall(b.over, b.ball)}
                      </span>
                    </div>

                    {/* Details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-white">
                            {b.bowler} <span className="text-slate-500">to</span>{" "}
                            {b.batsman}
                          </span>
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-slate-900/60 ${style.labelText}`}
                          >
                            {b.isWicket
                              ? `OUT${b.dismissalType ? ` · ${b.dismissalType}` : ""}`
                              : b.extraType
                              ? `${b.extraType.replace("_", " ")} (+${b.extras})`
                              : `${total} ${total === 1 ? "run" : "runs"}`}
                          </span>
                        </div>
                        <span className="font-display text-[11px] font-semibold text-slate-400 tabular-score">
                          #{b.seq} · Inn {b.innings}
                        </span>
                      </div>

                      {/* AI Commentary */}
                      <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-slate-200">
                        <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-neon-purple" />
                        <span>{b.commentary}</span>
                      </p>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
