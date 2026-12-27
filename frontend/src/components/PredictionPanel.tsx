"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Clock, Lock, Target, Trophy, X } from "lucide-react";
import { apiFetch, ApiError, clearStoredAuth } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { useMatchStore } from "@/store/useMatchStore";
import { formatTime } from "@/lib/utils";
import { PredictionBucket, PredictionResponse } from "@/types/cricket";

const BUCKETS: {
  id: PredictionBucket;
  title: string;
  subtitle: string;
}[] = [
  { id: "0-5", title: "0 – 5", subtitle: "Tight over / wicket" },
  { id: "6-10", title: "6 – 10", subtitle: "Steady rotation" },
  { id: "11+", title: "11+", subtitle: "Boundary blitz" },
];

export function PredictionPanel() {
  const matchId = useMatchStore((s) => s.matchId);
  const scoreboard = useMatchStore((s) => s.scoreboard);
  const leaderboardVersion = useMatchStore((s) => s.leaderboardVersion);
  const { user, token, openAuthModal, logout } = useAuthStore();
  const queryClient = useQueryClient();

  const [selected, setSelected] = useState<PredictionBucket>("6-10");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [countdown, setCountdown] = useState(18);
  const [popupResult, setPopupResult] = useState<PredictionResponse | null>(null);
  const seenScoredIdsRef = useRef<Set<string>>(new Set());
  const initializedScoredRef = useRef(false);

  const maxOvers = scoreboard?.maxOvers ?? 20;
  const upcomingInnings = scoreboard?.currentInnings ?? 1;
  const rawUpcomingOver = scoreboard?.upcomingOver ?? 1;
  const finalOverInProgress = rawUpcomingOver > maxOvers;
  const upcomingOver = Math.min(maxOvers, rawUpcomingOver);

  useEffect(() => {
    const ballsInCurrentOver = (scoreboard?.legalBalls ?? 0) % 6;
    const remainingBalls = ballsInCurrentOver === 0 ? 1 : 6 - ballsInCurrentOver;
    setCountdown(remainingBalls * 3);
  }, [scoreboard?.legalBalls]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const { data: myPredictions = [], error: predictionsError } = useQuery({
    queryKey: ["my-predictions", matchId, user?.id, leaderboardVersion],
    queryFn: () =>
      apiFetch<PredictionResponse[]>(
        `/api/matches/${encodeURIComponent(matchId)}/predictions/me`
      ),
    enabled: Boolean(user && token),
    retry: false,
  });

  // Reset seen prediction tracker when user or match changes
  useEffect(() => {
    seenScoredIdsRef.current = new Set();
    initializedScoredRef.current = false;
    setPopupResult(null);
  }, [matchId, user?.id]);

  // If the stored JWT is invalid/expired on fetch, clear stale session cleanly
  useEffect(() => {
    if (predictionsError instanceof ApiError && predictionsError.status === 401 && user) {
      clearStoredAuth();
      logout();
      setFeedback({
        type: "err",
        msg: "Your login session expired. Please sign in again to predict and earn points.",
      });
    }
  }, [predictionsError, user, logout]);

  // Show a small pop-up message the moment a newly scored prediction result arrives
  useEffect(() => {
    if (myPredictions.length === 0) return;

    const scoredList = myPredictions.filter((p) => p.points !== null);
    if (!initializedScoredRef.current) {
      for (const p of scoredList) seenScoredIdsRef.current.add(p.id);
      initializedScoredRef.current = true;
      return;
    }

    const newlyScored = scoredList.find((p) => !seenScoredIdsRef.current.has(p.id));
    if (newlyScored) {
      seenScoredIdsRef.current.add(newlyScored.id);
      setPopupResult(newlyScored);
    }
  }, [myPredictions]);

  useEffect(() => {
    if (!popupResult) return;
    const t = setTimeout(() => setPopupResult(null), 7000);
    return () => clearTimeout(t);
  }, [popupResult]);

  const existingForUpcoming = myPredictions.find(
    (p) => p.innings === upcomingInnings && p.over === upcomingOver
  );

  // Latest scored result message to show prominently after an over completes
  const latestScored = myPredictions.find((p) => p.points !== null && p.resultMessage);

  const submitMutation = useMutation({
    mutationFn: (bucket: PredictionBucket) =>
      apiFetch<PredictionResponse>(
        `/api/matches/${encodeURIComponent(matchId)}/predictions`,
        {
          method: "POST",
          body: JSON.stringify({ innings: upcomingInnings, over: upcomingOver, bucket }),
        }
      ),
    onSuccess: (data) => {
      setFeedback({
        type: "ok",
        msg: `Prediction saved! "${data.bucket}" locked for Innings ${data.innings}, Over ${data.over} (Status: PENDING).`,
      });
      queryClient.invalidateQueries({ queryKey: ["my-predictions", matchId, user?.id] });
      queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 401) {
        clearStoredAuth();
        logout();
        openAuthModal("login");
        setFeedback({
          type: "err",
          msg: "Your login session expired. Please sign in again to submit your prediction.",
        });
        return;
      }
      setFeedback({
        type: "err",
        msg: err instanceof ApiError ? err.message : "Could not submit prediction",
      });
    },
  });

  const handleSubmit = () => {
    if (!user || !token) {
      openAuthModal("login");
      return;
    }
    setFeedback(null);
    submitMutation.mutate(selected);
  };

  const totalEarned = myPredictions.reduce((sum, p) => sum + (p.points ?? 0), 0);
  const exactHits = myPredictions.filter((p) => p.points === 10).length;

  return (
    <>
      <AnimatePresence>
        {popupResult && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            role="status"
            aria-live="polite"
            className={`fixed bottom-24 right-4 z-50 w-[min(92vw,340px)] rounded-2xl border p-4 shadow-2xl backdrop-blur-xl lg:bottom-20 lg:right-6 ${
              popupResult.points === 10
                ? "border-[#22C55E]/70 bg-[#0F172A]/95 text-emerald-100"
                : popupResult.points === 3
                ? "border-gold/70 bg-[#0F172A]/95 text-amber-100"
                : "border-[#EF4444]/70 bg-[#0F172A]/95 text-rose-100"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                  Over {popupResult.over} Prediction Result
                </div>
                <p className="text-sm font-bold leading-snug">
                  {popupResult.resultMessage ||
                    (popupResult.points === 10
                      ? "🎉 Excellent prediction! You earned 10 points."
                      : popupResult.points === 3
                      ? "👏 Close prediction! You earned 3 points."
                      : "Oops! Missed this one. Better luck on the next over!")}
                </p>
                <p className="text-[11px] opacity-85">
                  Your pick: <strong>{popupResult.bucket}</strong>
                  {popupResult.actualRuns !== null ? ` · Actual: ${popupResult.actualRuns} runs` : ""}
                  {" · "}
                  <strong className="font-display">+{popupResult.points ?? 0} pts</strong>
                </p>
              </div>
              <button
                onClick={() => setPopupResult(null)}
                aria-label="Dismiss prediction result popup"
                className="rounded-lg p-1 opacity-75 transition hover:bg-white/10 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-wide text-cricket-text">
            <Trophy className="h-4 w-4 text-gold" />
            Next-Over Predictions
          </h2>
          <p className="text-xs text-cricket-muted">
            Predict runs in Over <span className="font-bold text-cricket-text">{upcomingOver}</span>{" "}
            (Innings {upcomingInnings}). Correct <span className="font-bold text-gold">+10</span> ·
            Adjacent <span className="font-bold text-mint">+3</span>
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-gold/40 bg-gold/15 px-3 py-1.5 text-xs font-bold text-gold tabular-score">
          <Clock className="h-3.5 w-3.5" />
          Locks in ~{countdown}s
        </div>
      </div>

      {/* Three Interactive Bucket Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        {BUCKETS.map((b) => {
          const isSelected = existingForUpcoming
            ? existingForUpcoming.bucket === b.id
            : selected === b.id;
          return (
            <motion.button
              key={b.id}
              whileTap={{ scale: 0.96 }}
              disabled={Boolean(existingForUpcoming)}
              onClick={() => setSelected(b.id)}
              className={`rounded-xl border p-3.5 text-center transition ${
                isSelected
                  ? "border-gold bg-gradient-to-b from-gold/25 to-stadium-card shadow-gold-glow ring-1 ring-gold/60"
                  : "border-stadium-border bg-stadium-bg/70 hover:border-mint/50"
              } disabled:cursor-not-allowed`}
            >
              <div className="font-display text-2xl font-bold leading-none text-cricket-text">
                {b.title}
              </div>
              <div className="mt-1.5 text-[10px] font-medium text-cricket-muted leading-tight">
                {b.subtitle}
              </div>
            </motion.button>
          );
        })}
      </div>

      {finalOverInProgress ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-gold/40 bg-gold/15 px-4 py-2.5 text-xs font-semibold text-gold">
          <Clock className="h-4 w-4" />
          Final over in progress — next innings predictions open shortly!
        </div>
      ) : existingForUpcoming ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-cricket-success/45 bg-cricket-success/15 px-4 py-2.5 text-xs font-semibold text-cricket-success">
          <CheckCircle2 className="h-4 w-4" />
          Submitted: <span className="font-display text-sm font-bold text-cricket-text">{existingForUpcoming.bucket}</span>
          <span>· Status: {existingForUpcoming.status}</span>
        </div>
      ) : (
        <button
          onClick={handleSubmit}
          disabled={submitMutation.isPending}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold py-3 text-sm font-bold text-stadium-bg transition hover:brightness-110 disabled:opacity-60 shadow-gold-glow"
        >
          {user ? (
            <>
              <Lock className="h-4 w-4" />
              {submitMutation.isPending
                ? "Saving to Server..."
                : `Submit Prediction (${selected})`}
            </>
          ) : (
            <>
              <Target className="h-4 w-4" />
              Sign In to Submit Prediction
            </>
          )}
        </button>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs font-medium ${
            feedback.type === "ok"
              ? "border-cricket-success/45 bg-cricket-success/15 text-cricket-success"
              : "border-cricket-error/45 bg-cricket-error/15 text-rose-200"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {user && latestScored && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
            latestScored.points === 10
              ? "border-[#22C55E]/50 bg-[#22C55E]/15 text-emerald-200"
              : latestScored.points === 3
              ? "border-gold/50 bg-gold/15 text-amber-100"
              : "border-[#EF4444]/40 bg-[#EF4444]/15 text-rose-100"
          }`}
        >
          <div>{latestScored.resultMessage}</div>
          <div className="mt-0.5 text-[10px] opacity-85">
            Inn {latestScored.innings}, Over {latestScored.over} · Pick: {latestScored.bucket}
            {latestScored.actualRuns !== null ? ` · Actual: ${latestScored.actualRuns} runs` : ""}
          </div>
        </div>
      )}

      {user && (
        <div className="grid grid-cols-3 gap-2 border-t border-stadium-border pt-3 text-center">
          <div className="rounded-lg bg-stadium-bg/70 py-2">
            <div className="font-display text-lg font-bold text-gold tabular-score">{totalEarned}</div>
            <div className="text-[10px] text-cricket-muted">Earned Pts</div>
          </div>
          <div className="rounded-lg bg-stadium-bg/70 py-2">
            <div className="font-display text-lg font-bold text-cricket-text tabular-score">{myPredictions.length}</div>
            <div className="text-[10px] text-cricket-muted">Total Picks</div>
          </div>
          <div className="rounded-lg bg-stadium-bg/70 py-2">
            <div className="font-display text-lg font-bold text-mint tabular-score">{exactHits}</div>
            <div className="text-[10px] text-cricket-muted">Correct Hits</div>
          </div>
        </div>
      )}

      {/* Prediction History */}
      {user && myPredictions.length > 0 && (
        <div className="space-y-2 border-t border-stadium-border pt-3">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-cricket-muted">
            Prediction History
          </h3>
          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {myPredictions.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-stadium-border/75 bg-stadium-bg/70 px-3 py-2 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-cricket-text">
                    {p.matchTitle ? `${p.matchTitle} · ` : ""}Inn {p.innings}, Ov {p.over}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      p.status === "CORRECT" || p.status === "EXACT"
                        ? "bg-[#22C55E]/20 text-[#22C55E]"
                        : p.status === "ADJACENT"
                        ? "bg-gold/20 text-gold"
                        : p.status === "MISSED" || p.status === "MISS"
                        ? "bg-[#EF4444]/20 text-[#EF4444]"
                        : "bg-stadium-card text-cricket-muted"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-cricket-muted">
                  <span>
                    Pick: <strong className="text-gold">{p.bucket}</strong>
                    {p.actualRuns !== null && (
                      <> · Actual: <strong className="text-cricket-text">{p.actualRuns} runs</strong></>
                    )}
                    {" "}· {formatTime(p.createdAt)}
                  </span>
                  <span className="font-display font-bold text-cricket-text tabular-score">
                    {p.points !== null ? `+${p.points} pts` : "—"}
                  </span>
                </div>
                {p.resultMessage && (
                  <p className="text-[10px] text-cricket-text/90">{p.resultMessage}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
    </>
  );
}
