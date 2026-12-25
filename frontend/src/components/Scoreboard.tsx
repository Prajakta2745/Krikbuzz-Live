"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Flame, Gauge, Shield } from "lucide-react";
import { useMatchStore } from "@/store/useMatchStore";
import { getTeamColor } from "@/lib/utils";

export function Scoreboard() {
  const scoreboard = useMatchStore((s) => s.scoreboard);
  const flashEvent = useMatchStore((s) => s.flashEvent);

  const glowClass =
    flashEvent === "wicket"
      ? "border-neon-red/80 shadow-neon-red"
      : flashEvent === "six" || flashEvent === "four"
      ? "border-neon-green/80 shadow-neon-green"
      : "border-stadium-border/90";

  if (!scoreboard) {
    return (
      <div className="glass-card rounded-2xl p-5 animate-pulse">
        <div className="h-4 w-40 rounded bg-slate-700/70" />
        <div className="mt-4 h-12 w-56 rounded bg-slate-700/70" />
        <div className="mt-3 h-4 w-72 rounded bg-slate-700/50" />
      </div>
    );
  }

  return (
    <motion.section
      layout
      className={`sticky top-[68px] z-30 glass-card overflow-hidden rounded-2xl transition-all duration-300 ${glowClass}`}
    >
      {/* Top gradient bar */}
      <div
        className={`h-1 w-full bg-gradient-to-r ${
          flashEvent === "wicket"
            ? "from-neon-red via-rose-400 to-neon-red"
            : "from-neon-green via-emerald-400 to-neon-purple"
        }`}
      />

      <div className="p-4 sm:p-5">
        {/* Match Title & Status Row */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tracking-wide text-neon-muted">
              {scoreboard.title}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-stadium-border bg-stadium-bg/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Innings {scoreboard.currentInnings} / 2
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-neon-green/40 bg-neon-green/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neon-green">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neon-green" />
              {scoreboard.status}
            </span>
          </div>
        </div>

        {/* Main Score Row */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex items-center gap-4">
            {/* Batting Team Logo Badge */}
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${getTeamColor(
                scoreboard.battingTeam
              )} shadow-lg ring-1 ring-white/20`}
            >
              <span className="font-display text-xl font-bold tracking-wider text-white">
                {scoreboard.battingTeam}
              </span>
            </div>

            <div>
              <div className="flex items-baseline gap-2.5">
                <AnimatePresence mode="popLayout">
                  <motion.span
                    key={`${scoreboard.currentScore}-${scoreboard.wickets}`}
                    initial={{ y: -8, opacity: 0.4, scale: 0.96 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 360, damping: 24 }}
                    className="font-display tabular-score text-4xl font-bold leading-none tracking-tight text-white sm:text-5xl"
                  >
                    {scoreboard.battingTeam} {scoreboard.currentScore}/{scoreboard.wickets}
                  </motion.span>
                </AnimatePresence>

                <AnimatePresence>
                  {flashEvent !== "none" && (
                    <motion.span
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.7, opacity: 0 }}
                      className={`rounded-lg px-2 py-0.5 font-display text-sm font-bold uppercase tracking-wider ${
                        flashEvent === "wicket"
                          ? "bg-neon-red text-white shadow-neon-red"
                          : "bg-neon-green text-slate-950 shadow-neon-green"
                      }`}
                    >
                      {flashEvent === "wicket"
                        ? "WICKET!"
                        : flashEvent === "six"
                        ? "SIX!"
                        : "FOUR!"}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neon-muted">
                <span className="font-display text-sm font-semibold text-slate-200 tabular-score">
                  {scoreboard.overs} Overs
                </span>
                <span className="text-slate-600">|</span>
                <span className="inline-flex items-center gap-1 font-display text-sm font-semibold text-neon-green tabular-score">
                  <Gauge className="h-3.5 w-3.5" />
                  Run Rate: {scoreboard.runRate.toFixed(2)}
                </span>
                <span className="text-slate-600">|</span>
                <span className="inline-flex items-center gap-1">
                  <Shield className="h-3.5 w-3.5 text-slate-400" />
                  vs {scoreboard.bowlingTeam}
                </span>
              </div>
            </div>
          </div>

          {/* Right side: Target / Chase or First Innings info */}
          <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
            {scoreboard.target ? (
              <>
                <div className="rounded-xl border border-neon-purple/40 bg-neon-purple/15 px-3 py-1.5 text-right">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-purple-300">
                    Target
                  </div>
                  <div className="font-display text-xl font-bold leading-none text-white tabular-score">
                    {scoreboard.target}
                  </div>
                </div>
                {scoreboard.runsNeeded !== null && scoreboard.ballsRemaining !== null && (
                  <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                    <Flame className="h-3.5 w-3.5 text-neon-green" />
                    Need {scoreboard.runsNeeded} off {scoreboard.ballsRemaining} balls
                    {scoreboard.requiredRunRate !== null && (
                      <span className="text-neon-muted">
                        {" "}
                        (RRR {scoreboard.requiredRunRate.toFixed(2)})
                      </span>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-stadium-border bg-stadium-bg/70 px-3 py-1.5">
                <div className="text-right">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-neon-muted">
                    Match Format
                  </div>
                  <div className="font-display text-sm font-bold text-white">
                    T20 · {scoreboard.maxOvers} Overs
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
