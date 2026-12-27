"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Award, Bell, Calendar, Layers, MapPin, Settings, ShieldCheck, Trophy, User } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { getTeamFlag } from "@/lib/utils";
import { MatchSummaryDto, PredictionResponse, SeriesDto } from "@/types/cricket";

export function MatchesListView({
  mode,
  onSelectMatch,
}: {
  mode: "home" | "fixtures";
  onSelectMatch: (matchId: string) => void;
}) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["matches"],
    queryFn: () => apiFetch<{ matches: MatchSummaryDto[] }>("/api/matches"),
    refetchInterval: 15_000,
  });

  const all = data?.matches ?? [];
  const filtered =
    mode === "fixtures"
      ? all.filter((m) => m.status === "UPCOMING" || m.status === "COMPLETED")
      : all;

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-cricket-text">
          {mode === "fixtures" ? "Upcoming Fixtures & Results" : "Live Matches & Schedule"}
        </h2>
        <p className="text-xs text-cricket-muted">
          Synced directly from PostgreSQL — live matches update continuously over WebSocket.
        </p>
      </div>

      {isError && !data ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-cricket-error">Failed to load matches</p>
          <p className="text-xs text-cricket-muted">{error instanceof Error ? error.message : "Backend unavailable"}</p>
          <button onClick={() => refetch()} className="rounded-xl bg-gold px-4 py-2 text-xs font-bold text-stadium-bg">
            Retry
          </button>
        </div>
      ) : isLoading && !data ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((k) => (
            <div key={k} className="glass-card h-44 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-cricket-muted">
          No matches found in this view.
        </div>
      ) : (

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((m) => (
          <div key={m.id} className="glass-card flex flex-col justify-between rounded-2xl p-4">
            <div>
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="truncate font-medium text-cricket-muted">
                  {m.seriesName || "Krikbuzz Live"}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-bold uppercase ${
                    m.status === "LIVE"
                      ? "bg-cricket-success/15 text-cricket-success border border-cricket-success/40"
                      : m.status === "UPCOMING"
                      ? "bg-mint/15 text-mint border border-mint/40"
                      : "bg-stadium-card text-cricket-muted"
                  }`}
                >
                  {m.status}
                </span>
              </div>
              <h3 className="mt-2 font-display text-lg font-bold text-cricket-text">{m.title}</h3>
              <div className="mt-3 flex items-center justify-between rounded-xl bg-stadium-bg/75 px-3 py-2">
                <span className="font-display text-lg font-bold text-cricket-text">
                  {getTeamFlag(m.teamA)} {m.teamA} vs {m.teamB} {getTeamFlag(m.teamB)}
                </span>
                <span className="font-display text-base font-bold text-gold tabular-score">
                  {m.currentScore}/{m.wickets} ({m.overs})
                </span>
              </div>
              {m.venue && (
                <div className="mt-2 flex items-center gap-1.5 text-[11px] text-cricket-muted">
                  <MapPin className="h-3.5 w-3.5 text-gold" /> {m.venue}
                </div>
              )}
              {m.resultText && (
                <p className="mt-2 text-xs font-semibold text-cricket-success">{m.resultText}</p>
              )}
            </div>

            <button
              onClick={() => onSelectMatch(m.id)}
              className="mt-4 w-full rounded-xl border border-gold/40 bg-gold/15 py-2 text-xs font-bold text-gold transition hover:bg-gold/25"
            >
              {m.status === "LIVE"
                ? "Open Live Match Centre"
                : m.status === "COMPLETED"
                ? "View Post-Match Analytics"
                : "View Match Details"}
            </button>
          </div>
        ))}
      </div>
      )}
    </section>
  );
}

export function SeriesView({ onSelectMatch }: { onSelectMatch: (id: string) => void }) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["series"],
    queryFn: () => apiFetch<{ series: SeriesDto[] }>("/api/series"),
  });

  const series = data?.series ?? [];

  return (
    <section className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-cricket-text">
          <Layers className="h-5 w-5 text-gold" />
          Series &amp; Tournaments
        </h2>
        <p className="text-xs text-cricket-muted">Grouped live tournaments backed by stored match records.</p>
      </div>

      {isError && !data ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-cricket-error">Failed to load series</p>
          <p className="text-xs text-cricket-muted">{error instanceof Error ? error.message : "Backend unavailable"}</p>
          <button onClick={() => refetch()} className="rounded-xl bg-gold px-4 py-2 text-xs font-bold text-stadium-bg">
            Retry
          </button>
        </div>
      ) : isLoading && !data ? (
        <div className="space-y-4">
          {[1, 2].map((k) => (
            <div key={k} className="glass-card h-36 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (

      <div className="space-y-4">
        {series.map((s) => (
          <div key={s.name} className="glass-card rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stadium-border pb-3">
              <h3 className="font-display text-xl font-bold text-cricket-text">{s.name}</h3>
              <div className="flex gap-2 text-[10px] font-bold uppercase">
                <span className="rounded-full bg-cricket-success/15 px-2.5 py-0.5 text-cricket-success">
                  {s.liveCount} Live
                </span>
                <span className="rounded-full bg-mint/15 px-2.5 py-0.5 text-mint">
                  {s.upcomingCount} Upcoming
                </span>
                <span className="rounded-full bg-stadium-card px-2.5 py-0.5 text-cricket-muted">
                  {s.completedCount} Done
                </span>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {s.matches.map((m) => (
                <button
                  key={m.id}
                  onClick={() => onSelectMatch(m.id)}
                  className="flex items-center justify-between rounded-xl border border-stadium-border bg-stadium-bg/65 px-3.5 py-2.5 text-left transition hover:border-gold/45"
                >
                  <div>
                    <div className="text-xs font-bold text-cricket-text">{m.title}</div>
                    <div className="text-[11px] text-cricket-muted flex items-center gap-1 mt-0.5">
                      <Calendar className="h-3 w-3" /> {m.status}
                    </div>
                  </div>
                  <span className="font-display text-base font-bold text-gold tabular-score">
                    {m.currentScore}/{m.wickets}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      )}
    </section>
  );
}

export function ProfileView({ matchId }: { matchId: string }) {
  const { user, openAuthModal, logout } = useAuthStore();
  const [tab, setTab] = useState<"activity" | "settings" | "notifications">("activity");
  const { data: picks = [] } = useQuery({
    queryKey: ["my-all-predictions", user?.id],
    queryFn: () => apiFetch<PredictionResponse[]>("/api/predictions/me"),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <section className="glass-card mx-auto max-w-lg rounded-2xl p-8 text-center">
        <User className="mx-auto mb-3 h-10 w-10 text-gold" />
        <h2 className="font-display text-2xl font-bold text-cricket-text">My Krikbuzz Profile</h2>
        <p className="mt-1 text-xs text-cricket-muted">
          Sign in to track your prediction points, accuracy, badges, and activity history.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            onClick={() => openAuthModal("login")}
            className="rounded-xl bg-gold px-5 py-2.5 text-xs font-bold text-stadium-bg shadow-gold-glow"
          >
            Login
          </button>
          <button
            onClick={() => openAuthModal("signup")}
            className="rounded-xl border border-stadium-border bg-stadium-card px-5 py-2.5 text-xs font-bold text-cricket-text"
          >
            Sign Up
          </button>
        </div>
      </section>
    );
  }

  const totalPts = picks.reduce((sum, p) => sum + (p.points ?? 0), 0);
  const scored = picks.filter((p) => p.points !== null);
  const exact = picks.filter((p) => p.points === 10).length;
  const accuracy = scored.length > 0 ? ((exact / scored.length) * 100).toFixed(1) : "0.0";

  const badges = [
    { label: "First Call", earned: picks.length >= 1, desc: "Submitted at least 1 over prediction" },
    { label: "Bullseye", earned: exact >= 1, desc: "Scored a +10 exact prediction" },
    { label: "Golden Predictor", earned: totalPts >= 20, desc: "Reached 20+ match points" },
    { label: "Official Scorer", earned: user.role === "ADMIN", desc: "Authorized Admin/Scorer access" },
  ];

  return (
    <section className="mx-auto max-w-4xl space-y-5">
      {/* Header Card */}
      <div className="glass-card-gold flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-gold/60 bg-gold/20 font-display text-3xl font-bold text-gold">
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-cricket-text">{user.name}</h2>
            <p className="text-xs text-cricket-muted">{user.email}</p>
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-mint/45 bg-mint/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-mint">
              <ShieldCheck className="h-3 w-3" /> {user.role}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="rounded-xl border border-gold/50 bg-gold/15 px-4 py-2 text-xs font-bold text-gold hover:bg-gold/25"
            >
              Admin Dashboard
            </Link>
          )}
          <button
            onClick={logout}
            className="rounded-xl border border-cricket-error/45 bg-cricket-error/15 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-cricket-error/25"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="glass-card rounded-2xl p-4 text-center">
          <div className="font-display text-3xl font-bold text-gold tabular-score">{totalPts}</div>
          <div className="text-[11px] text-cricket-muted">Total Points</div>
        </div>
        <div className="glass-card rounded-2xl p-4 text-center">
          <div className="font-display text-3xl font-bold text-cricket-text tabular-score">{picks.length}</div>
          <div className="text-[11px] text-cricket-muted">Predictions</div>
        </div>
        <div className="glass-card rounded-2xl p-4 text-center">
          <div className="font-display text-3xl font-bold text-cricket-success tabular-score">{exact}</div>
          <div className="text-[11px] text-cricket-muted">Exact Hits</div>
        </div>
        <div className="glass-card rounded-2xl p-4 text-center">
          <div className="font-display text-3xl font-bold text-mint tabular-score">{accuracy}%</div>
          <div className="text-[11px] text-cricket-muted">Accuracy</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 rounded-xl border border-stadium-border bg-stadium-secondary p-1 text-xs font-semibold">
        {[
          { id: "activity" as const, label: "My Activity", icon: Trophy },
          { id: "notifications" as const, label: "Notifications", icon: Bell },
          { id: "settings" as const, label: "Account Settings", icon: Settings },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 transition ${
              tab === id ? "bg-gold text-stadium-bg" : "text-cricket-muted hover:text-cricket-text"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "activity" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="glass-card rounded-2xl p-5 lg:col-span-7">
            <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-cricket-text">
              <Trophy className="h-4 w-4 text-gold" />
              Recent Prediction Activity
            </h3>
            {picks.length === 0 ? (
              <p className="py-6 text-center text-xs text-cricket-muted">
                No predictions yet. Predict an upcoming over to build your history!
              </p>
            ) : (
              <div className="space-y-2">
                {picks.map((p) => (
                  <div key={p.id} className="rounded-xl bg-stadium-bg/70 px-3.5 py-2.5 text-xs space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-cricket-text">
                        {p.matchTitle ? `${p.matchTitle} · ` : ""}Innings {p.innings} · Over {p.over} — <strong className="text-gold">{p.bucket}</strong>
                        {p.actualRuns !== null && (
                          <span className="text-cricket-muted"> (Actual: {p.actualRuns}r)</span>
                        )}
                      </span>
                      <span
                        className={`font-display font-bold ${
                          p.status === "CORRECT" || p.status === "EXACT"
                            ? "text-[#22C55E]"
                            : p.status === "ADJACENT"
                            ? "text-gold"
                            : p.status === "MISSED" || p.status === "MISS"
                            ? "text-[#EF4444]"
                            : "text-cricket-muted"
                        }`}
                      >
                        {p.points !== null ? `+${p.points} pts (${p.status})` : "PENDING"}
                      </span>
                    </div>
                    {p.resultMessage && (
                      <p className="text-[10px] text-cricket-muted">{p.resultMessage}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card rounded-2xl p-5 lg:col-span-5">
            <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-cricket-text">
              <Award className="h-4 w-4 text-mint" />
              Achievement Badges
            </h3>
            <div className="space-y-2">
              {badges.map((b) => (
                <div
                  key={b.label}
                  className={`rounded-xl border px-3 py-2.5 text-xs ${
                    b.earned
                      ? "border-gold/45 bg-gold/15 text-cricket-text"
                      : "border-stadium-border bg-stadium-bg/50 text-cricket-muted opacity-65"
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>{b.label}</span>
                    <span className={`text-[10px] uppercase ${b.earned ? "text-gold" : "text-cricket-muted"}`}>
                      {b.earned ? "Earned" : "Locked"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px]">{b.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "notifications" && (
        <div className="glass-card rounded-2xl p-5 text-xs text-cricket-muted space-y-2">
          <h3 className="font-display text-lg font-bold text-cricket-text">Notification Preferences</h3>
          <p>
            Manage wicket and match-event browser push alerts from the{" "}
            <strong className="text-gold">Bell Icon</strong> in the top navigation bar.
            Alert events are deduplicated server-side in PostgreSQL.
          </p>
        </div>
      )}

      {tab === "settings" && (
        <div className="glass-card rounded-2xl p-5 text-xs space-y-3">
          <h3 className="font-display text-lg font-bold text-cricket-text">Account Summary</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-stadium-bg/70 p-3">
              <div className="text-[10px] uppercase text-cricket-muted">Display Name</div>
              <div className="mt-0.5 font-semibold text-cricket-text">{user.name}</div>
            </div>
            <div className="rounded-xl bg-stadium-bg/70 p-3">
              <div className="text-[10px] uppercase text-cricket-muted">Role</div>
              <div className="mt-0.5 font-semibold text-gold">{user.role}</div>
            </div>
          </div>
          <p className="text-[11px] text-cricket-muted">
            Roles are strictly enforced server-side via signed JWT and PostgreSQL user records.
          </p>
        </div>
      )}
    </section>
  );
}
