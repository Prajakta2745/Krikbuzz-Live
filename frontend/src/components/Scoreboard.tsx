"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Gauge, MapPin, Shield } from "lucide-react";
import { useMatchStore } from "@/store/useMatchStore";
import { getTeamColor, getTeamFlag, getTeamFullName } from "@/lib/utils";

export function Scoreboard() {
  const scoreboard = useMatchStore((s) => s.scoreboard);
  const flashEvent = useMatchStore((s) => s.flashEvent);
  const [bannerImgOk, setBannerImgOk] = useState(true);

  const glowClass =
    flashEvent === "wicket"
      ? "border-cricket-error/80 shadow-neon-red"
      : flashEvent === "six"
      ? "border-gold/85 shadow-gold-glow"
      : flashEvent === "four"
      ? "border-mint/80 shadow-mint-glow"
      : "border-stadium-border";

  if (!scoreboard) {
    return (
      <div className="glass-card rounded-2xl p-5 animate-pulse">
        <div className="h-4 w-48 rounded bg-stadium-card" />
        <div className="mt-4 h-12 w-64 rounded bg-stadium-card" />
        <div className="mt-3 h-4 w-80 rounded bg-stadium-bg" />
      </div>
    );
  }

  return (
    <motion.section
      layout
      className={`relative overflow-hidden rounded-2xl border transition-all duration-300 shadow-glass ${glowClass}`}
    >
      {/* Moody Stadium Broadcast Backdrop */}
      {bannerImgOk && (
        <img
          src="/images/stadium-banner.jpg"
          alt=""
          aria-hidden="true"
          onError={() => setBannerImgOk(false)}
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
      )}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(125deg, rgba(16,29,50,0.95) 0%, rgba(23,43,69,0.88) 52%, rgba(33,61,89,0.84) 100%)",
        }}
      />

      {/* Top accent line */}
      <div
        className={`relative z-10 h-1 w-full bg-gradient-to-r ${
          flashEvent === "wicket"
            ? "from-cricket-error via-rose-400 to-cricket-error"
            : "from-gold via-amber-300 to-mint"
        }`}
      />

      <div className="relative z-10 p-4 sm:px-6 sm:py-4">
        {/* Top Meta Bar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2 text-cricket-muted">
            <span className="font-semibold text-cricket-text">{scoreboard.title}</span>
            {scoreboard.venue && (
              <span className="hidden items-center gap-1 sm:inline-flex">
                · <MapPin className="h-3 w-3 text-gold" /> {scoreboard.venue}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-stadium-border bg-stadium-bg/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cricket-muted">
              Innings {scoreboard.currentInnings}/2
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cricket-success/45 bg-cricket-success/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cricket-success">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-cricket-success" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-cricket-success" />
              </span>
              {scoreboard.status}
            </span>
          </div>
        </div>

        {/* Broadcast Score Row */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br ${getTeamColor(
                scoreboard.battingTeam
              )} shadow-lg ring-2 ring-gold/40`}
            >
              <span className="text-xl leading-none">{getTeamFlag(scoreboard.battingTeam)}</span>
              <span className="mt-0.5 font-display text-xs font-bold tracking-wider text-white">
                {scoreboard.battingTeam}
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <AnimatePresence mode="popLayout">
                  <motion.span
                    key={`${scoreboard.currentScore}-${scoreboard.wickets}`}
                    initial={{ y: -6, opacity: 0.4 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 360, damping: 24 }}
                    className="font-display tabular-score text-4xl font-bold leading-none tracking-tight text-cricket-text sm:text-5xl"
                  >
                    <span className="text-gold">{scoreboard.battingTeam}</span>{" "}
                    {scoreboard.currentScore}/{scoreboard.wickets}
                  </motion.span>
                </AnimatePresence>

                <span className="font-display text-xl font-semibold text-cricket-muted tabular-score">
                  ({scoreboard.overs} / {scoreboard.maxOvers} ov)
                </span>

                <AnimatePresence>
                  {flashEvent !== "none" && (
                    <motion.span
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.7, opacity: 0 }}
                      className={`rounded-lg px-2.5 py-0.5 font-display text-sm font-bold uppercase tracking-wider ${
                        flashEvent === "wicket"
                          ? "bg-cricket-error text-white shadow-neon-red"
                          : flashEvent === "six"
                          ? "bg-gold text-stadium-bg shadow-gold-glow"
                          : "bg-mint text-stadium-bg shadow-mint-glow"
                      }`}
                    >
                      {flashEvent === "wicket" ? "WICKET!" : flashEvent === "six" ? "SIX!" : "FOUR!"}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1 font-display text-sm font-semibold text-cricket-success tabular-score">
                  <Gauge className="h-3.5 w-3.5" />
                  CRR: {scoreboard.runRate.toFixed(2)}
                </span>
                {scoreboard.requiredRunRate !== null && (
                  <>
                    <span className="text-stadium-border">|</span>
                    <span className="font-display text-sm font-semibold text-mint tabular-score">
                      RRR: {scoreboard.requiredRunRate.toFixed(2)}
                    </span>
                  </>
                )}
                <span className="text-stadium-border">|</span>
                <span className="inline-flex items-center gap-1 text-cricket-muted">
                  <Shield className="h-3.5 w-3.5" />
                  vs {getTeamFlag(scoreboard.bowlingTeam)} {getTeamFullName(scoreboard.bowlingTeam)}
                </span>
                {scoreboard.currentStriker && (
                  <>
                    <span className="text-stadium-border">|</span>
                    <span className="text-cricket-text">
                      Bat: <strong className="text-gold">{scoreboard.currentStriker}*</strong>
                      {scoreboard.currentNonStriker ? `, ${scoreboard.currentNonStriker}` : ""}
                    </span>
                  </>
                )}
                {scoreboard.currentBowler && (
                  <>
                    <span className="text-stadium-border">|</span>
                    <span className="text-cricket-text">
                      Bowl: <strong className="text-mint">{scoreboard.currentBowler}</strong>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right Target / Result */}
          <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-end">
            {scoreboard.resultText ? (
              <div className="rounded-xl border border-cricket-success/45 bg-cricket-success/15 px-4 py-2 text-xs font-bold text-cricket-success">
                {scoreboard.resultText}
              </div>
            ) : scoreboard.target ? (
              <>
                <div className="rounded-xl border border-gold/45 bg-gold/15 px-4 py-1.5 text-right">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gold">
                    Target
                  </div>
                  <div className="font-display text-2xl font-bold leading-none text-cricket-text tabular-score">
                    {scoreboard.target}
                  </div>
                </div>
                {scoreboard.runsNeeded !== null && scoreboard.ballsRemaining !== null && (
                  <div className="flex items-center gap-1 text-xs font-semibold text-mint">
                    <Flame className="h-3.5 w-3.5 text-gold" />
                    Need {scoreboard.runsNeeded} off {scoreboard.ballsRemaining} balls
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-xl border border-stadium-border bg-stadium-bg/75 px-4 py-1.5 text-right">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-cricket-muted">
                  Format
                </div>
                <div className="font-display text-base font-bold text-cricket-text">
                  T20 · {scoreboard.maxOvers} Overs
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
