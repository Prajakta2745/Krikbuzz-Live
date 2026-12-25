"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, Lock, Target } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { useMatchStore } from "@/store/useMatchStore";
import { PredictionBucket, PredictionResponse } from "@/types/cricket";

const BUCKETS: {
  id: PredictionBucket;
  title: string;
  subtitle: string;
  accent: string;
}[] = [
  {
    id: "0-5",
    title: "0 – 5",
    subtitle: "Tight over / wicket",
    accent: "from-sky-500/20 to-slate-800",
  },
  {
    id: "6-10",
    title: "6 – 10",
    subtitle: "Steady strike rotation",
    accent: "from-neon-green/20 to-slate-800",
  },
  {
    id: "11+",
    title: "11+",
    subtitle: "Big boundary over",
    accent: "from-neon-purple/25 to-slate-800",
  },
];

export function PredictionPanel() {
  const matchId = useMatchStore((s) => s.matchId);
  const scoreboard = useMatchStore((s) => s.scoreboard);
  const leaderboardVersion = useMatchStore((s) => s.leaderboardVersion);
  const { user, openAuthModal } = useAuthStore();
  const queryClient = useQueryClient();

  const [selected, setSelected] = useState<PredictionBucket>("6-10");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [countdown, setCountdown] = useState(18);

  const upcomingInnings = scoreboard?.currentInnings ?? 1;
  const upcomingOver = Math.min(
    scoreboard?.maxOvers ?? 20,
    scoreboard?.upcomingOver ?? 1
  );

  // Estimate seconds remaining until upcoming over locks (6 legal balls * 3s = 18s cycle)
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

  const { data: myPredictions = [] } = useQuery({
    queryKey: ["my-predictions", matchId, user?.id, leaderboardVersion],
    queryFn: () =>
      apiFetch<PredictionResponse[]>(
        `/api/matches/${encodeURIComponent(matchId)}/predictions/me`
      ),
    enabled: Boolean(user),
  });

  const existingForUpcoming = myPredictions.find(
    (p) => p.innings === upcomingInnings && p.over === upcomingOver
  );

  const submitMutation = useMutation({
    mutationFn: (bucket: PredictionBucket) =>
      apiFetch<PredictionResponse>(
        `/api/matches/${encodeURIComponent(matchId)}/predictions`,
        {
          method: "POST",
          body: JSON.stringify({
            innings: upcomingInnings,
            over: upcomingOver,
            bucket,
          }),
        }
      ),
    onSuccess: (data) => {
      setFeedback({
        type: "ok",
        msg: `Locked in "${data.bucket}" for Innings ${data.innings}, Over ${data.over}!`,
      });
      queryClient.invalidateQueries({
        queryKey: ["my-predictions", matchId, user?.id],
      });
    },
    onError: (err) => {
      setFeedback({
        type: "err",
        msg: err instanceof ApiError ? err.message : "Could not submit prediction",
      });
    },
  });

  const handleSubmit = () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    setFeedback(null);
    submitMutation.mutate(selected);
  };

  return (
    <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-wide text-white">
            <Target className="h-4 w-4 text-neon-green" />
            Over Prediction Engine
          </h2>
          <p className="text-xs text-neon-muted">
            Predict total runs in upcoming Over{" "}
            <span className="font-semibold text-white">{upcomingOver}</span>{" "}
            (Innings {upcomingInnings}). Exact: <span className="text-neon-green font-semibold">+10</span> · Adjacent:{" "}
            <span className="text-purple-300 font-semibold">+3</span>
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-neon-purple/40 bg-neon-purple/15 px-3 py-1.5 text-xs font-bold text-purple-200 tabular-score">
          <Clock className="h-3.5 w-3.5 text-neon-purple" />
          Locks in ~{countdown}s
        </div>
      </div>

      {/* Three Selectable Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        {BUCKETS.map((b) => {
          const isSelected = existingForUpcoming
            ? existingForUpcoming.bucket === b.id
            : selected === b.id;
          return (
            <motion.button
              key={b.id}
              whileTap={{ scale: 0.97 }}
              disabled={Boolean(existingForUpcoming)}
              onClick={() => setSelected(b.id)}
              className={`rounded-xl border bg-gradient-to-b p-3 text-center transition ${b.accent} ${
                isSelected
                  ? "border-neon-green shadow-neon-green ring-1 ring-neon-green/60"
                  : "border-stadium-border hover:border-slate-500"
              } disabled:cursor-not-allowed`}
            >
              <div className="font-display text-2xl font-bold text-white leading-none">
                {b.title}
              </div>
              <div className="mt-1.5 text-[10px] font-medium text-neon-muted leading-tight">
                {b.subtitle}
              </div>
            </motion.button>
          );
        })}
      </div>

      {existingForUpcoming ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-neon-green/40 bg-neon-green/15 px-4 py-2.5 text-xs font-semibold text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-neon-green" />
          Prediction submitted for Over {upcomingOver}:{" "}
          <span className="font-display text-sm font-bold text-white">
            {existingForUpcoming.bucket}
          </span>
        </div>
      ) : (
        <button
          onClick={handleSubmit}
          disabled={submitMutation.isPending}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-neon-green py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-60 shadow-neon-green"
        >
          {user ? (
            <>
              <Lock className="h-4 w-4" />
              {submitMutation.isPending
                ? "Locking Prediction..."
                : `Submit "${selected}" for Over ${upcomingOver}`}
            </>
          ) : (
            "Sign In to Submit Prediction"
          )}
        </button>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs font-medium ${
            feedback.type === "ok"
              ? "border-neon-green/40 bg-neon-green/10 text-emerald-200"
              : "border-neon-red/40 bg-neon-red/15 text-red-200"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Recent predictions history */}
      {user && myPredictions.length > 0 && (
        <div className="border-t border-stadium-border/70 pt-3">
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-neon-muted">
            Your Recent Picks
          </h3>
          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {myPredictions.slice(0, 6).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-stadium-border/60 bg-stadium-bg/70 px-3 py-1.5 text-xs"
              >
                <span className="text-slate-200 font-medium">
                  Inn {p.innings} · Over {p.over}{" "}
                  <span className="ml-1 rounded bg-slate-700 px-1.5 py-0.5 font-display text-[11px] font-bold text-white">
                    {p.bucket}
                  </span>
                </span>
                <span
                  className={`font-display text-xs font-bold uppercase ${
                    p.status === "EXACT"
                      ? "text-neon-green"
                      : p.status === "ADJACENT"
                      ? "text-purple-300"
                      : p.status === "MISS"
                      ? "text-neon-red"
                      : "text-neon-muted"
                  }`}
                >
                  {p.points !== null ? `+${p.points} pts` : "PENDING"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
