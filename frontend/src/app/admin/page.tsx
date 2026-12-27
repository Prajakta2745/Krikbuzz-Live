"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowLeft,
  ArrowLeftRight,
  Bot,
  Database,
  History,
  LayoutDashboard,
  Lock,
  MessageSquareWarning,
  Play,
  RotateCcw,
  Server,
  Shield,
  Undo2,
  Users,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { DEFAULT_MATCH_ID } from "@/lib/config";
import { useAuthStore } from "@/store/useAuthStore";
import { AuditLogDto, MatchAnalyticsDto, RosterDto, ScoreboardDto } from "@/types/cricket";
import { PitchAndWagon } from "@/components/PitchAndWagon";
import { ScorecardPanel } from "@/components/ScorecardPanel";
import { AuthModal } from "@/components/AuthModal";
import { formatTime } from "@/lib/utils";

type AdminTab = "overview" | "scorer" | "users" | "moderation" | "ai" | "system";
const DISMISSALS = ["bowled", "caught behind", "caught at mid-on", "lbw", "run out", "stumped"];

interface AdminOverview {
  totalUsers: number;
  totalMatches: number;
  activeMatches: number;
  websocketConnections: number;
  totalDeliveries: number;
  chatMessages: number;
  totalPredictions: number;
  moderationBlocked: number;
  rateLimitViolations: number;
  simulatorEnabled: boolean;
  redisEnabled: boolean;
  aiProvider: string;
  aiExternalEnabled: boolean;
  aiTotalCalls: number;
  aiTotalErrors: number;
  aiLastError: string;
  databaseStatus: string;
  serverStatus: string;
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "FAN" | "ADMIN";
  createdAt: string;
}

interface ModerationResp {
  blockedCount: number;
  rateLimitCount: number;
  events: {
    type: string;
    matchId: string;
    userId: string;
    reason: string;
    snippet: string;
    timestamp: string;
  }[];
}

export default function AdminDashboardPage() {
  const { user, openAuthModal } = useAuthStore();
  const queryClient = useQueryClient();
  const matchId = DEFAULT_MATCH_ID;
  const isAdmin = user?.role === "ADMIN";

  const [tab, setTab] = useState<AdminTab>("overview");
  const [striker, setStriker] = useState("");
  const [nonStriker, setNonStriker] = useState("");
  const [bowler, setBowler] = useState("");
  const [wicketMode, setWicketMode] = useState(false);
  const [dismissalType, setDismissalType] = useState(DISMISSALS[0]);
  const [pitchPt, setPitchPt] = useState<{ x: number; y: number } | null>(null);
  const [wagonPt, setWagonPt] = useState<{ angle: number; distance: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const { data: overview, refetch: refetchOverview } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => apiFetch<AdminOverview>("/api/admin/overview"),
    refetchInterval: 8000,
    enabled: isAdmin,
  });

  const { data: usersList = [], refetch: refetchUsers } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => apiFetch<AdminUserRow[]>("/api/admin/users"),
    enabled: isAdmin && tab === "users",
  });

  const { data: moderation } = useQuery({
    queryKey: ["admin-moderation"],
    queryFn: () => apiFetch<ModerationResp>("/api/admin/moderation"),
    refetchInterval: 6000,
    enabled: isAdmin && tab === "moderation",
  });

  const { data: scoreboard, refetch: refetchScoreboard } = useQuery({
    queryKey: ["admin-scoreboard", matchId],
    queryFn: () => apiFetch<ScoreboardDto>(`/api/matches/${encodeURIComponent(matchId)}/scoreboard`),
    refetchInterval: 5000,
    enabled: isAdmin,
  });

  const { data: roster } = useQuery({
    queryKey: ["admin-roster", matchId, scoreboard?.currentInnings],
    queryFn: () => apiFetch<RosterDto>(`/api/matches/${encodeURIComponent(matchId)}/scorer/roster`),
    enabled: isAdmin,
  });

  const { data: analytics, refetch: refetchAnalytics } = useQuery({
    queryKey: ["analytics", matchId],
    queryFn: () => apiFetch<MatchAnalyticsDto>(`/api/matches/${encodeURIComponent(matchId)}/analytics`),
    enabled: isAdmin,
  });

  const { data: auditLogs = [], refetch: refetchAudit } = useQuery({
    queryKey: ["admin-audit", matchId],
    queryFn: () => apiFetch<AuditLogDto[]>(`/api/matches/${encodeURIComponent(matchId)}/scorer/audit`),
    enabled: isAdmin,
  });

  useEffect(() => {
    if (scoreboard) {
      if (!striker && scoreboard.currentStriker) setStriker(scoreboard.currentStriker);
      if (!nonStriker && scoreboard.currentNonStriker) setNonStriker(scoreboard.currentNonStriker);
      if (!bowler && scoreboard.currentBowler) setBowler(scoreboard.currentBowler);
    }
  }, [scoreboard, striker, nonStriker, bowler]);

  const refreshAll = async () => {
    await Promise.all([
      refetchOverview(),
      refetchScoreboard(),
      refetchAnalytics(),
      refetchAudit(),
      queryClient.invalidateQueries({ queryKey: ["scorecard", matchId] }),
    ]);
  };

  const recordBall = async (payload: { runs: number; extras: number; extraType: string | null; isWicket: boolean }) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await apiFetch(`/api/matches/${encodeURIComponent(matchId)}/scorer/ball`, {
        method: "POST",
        body: JSON.stringify({
          runs: payload.runs,
          extras: payload.extras,
          extraType: payload.extraType,
          isWicket: payload.isWicket,
          dismissalType: payload.isWicket ? dismissalType : null,
          batsman: striker || undefined,
          nonStriker: nonStriker || undefined,
          bowler: bowler || undefined,
          pitchX: pitchPt?.x ?? null,
          pitchY: pitchPt?.y ?? null,
          wagonAngle: wagonPt?.angle ?? null,
          wagonDistance: wagonPt?.distance ?? null,
        }),
      });
      setWicketMode(false);
      setPitchPt(null);
      setWagonPt(null);
      setStatusMsg({ type: "ok", text: "Delivery recorded & broadcast live to all fans." });
      await refreshAll();
    } catch (err) {
      setStatusMsg({ type: "err", text: err instanceof ApiError ? err.message : "Scoring error" });
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (path: string, body?: object, okText?: string) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await apiFetch(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
      setStatusMsg({ type: "ok", text: okText || "Action completed." });
      await refreshAll();
    } catch (err) {
      setStatusMsg({ type: "err", text: err instanceof ApiError ? err.message : "Action failed" });
    } finally {
      setBusy(false);
    }
  };

  const toggleRole = async (row: AdminUserRow) => {
    const nextRole = row.role === "ADMIN" ? "FAN" : "ADMIN";
    try {
      await apiFetch(`/api/admin/users/${encodeURIComponent(row.id)}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: nextRole }),
      });
      setStatusMsg({ type: "ok", text: `Updated ${row.name} to ${nextRole}.` });
      await refetchUsers();
    } catch (err) {
      setStatusMsg({ type: "err", text: err instanceof ApiError ? err.message : "Role update failed" });
    }
  };

  if (!user || !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4 bg-stadium-bg">
        <div className="glass-card-gold max-w-md rounded-3xl p-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/50 bg-gold/15 text-gold">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-cricket-text">Admin Access Required</h1>
          <p className="mt-2 text-xs text-cricket-muted">
            This protected console is reserved for authorized <strong className="text-gold">ADMIN</strong> accounts.
          </p>
          <p className="mt-2 text-[11px] text-cricket-muted">
            Demo Admin: <code className="text-cricket-text">admin@krikbuzz.live</code> / <code className="text-cricket-text">Admin@123</code>
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/" className="rounded-xl border border-stadium-border px-4 py-2 text-xs font-semibold text-cricket-text">
              Back to Match Centre
            </Link>
            <button
              onClick={() => openAuthModal("login")}
              className="rounded-xl bg-gold px-4 py-2 text-xs font-bold text-stadium-bg shadow-gold-glow"
            >
              Sign In as Admin
            </button>
          </div>
        </div>
        <AuthModal />
      </main>
    );
  }

  const TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "scorer", label: "Match & Scorer", icon: Activity },
    { id: "users", label: "Users", icon: Users },
    { id: "moderation", label: "Moderation", icon: MessageSquareWarning },
    { id: "ai", label: "AI Monitoring", icon: Bot },
    { id: "system", label: "System", icon: Server },
  ];

  return (
    <div className="min-h-screen bg-stadium-bg pb-12">
      <header className="sticky top-0 z-30 border-b border-stadium-border bg-stadium-bg/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1 rounded-xl border border-stadium-border bg-stadium-secondary px-3 py-1.5 text-xs font-semibold text-cricket-text hover:border-gold/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Match Centre
            </Link>
            <div>
              <h1 className="flex items-center gap-2 font-display text-xl font-bold text-cricket-text">
                <Shield className="h-4 w-4 text-gold" />
                Krikbuzz Admin Dashboard
              </h1>
              <p className="text-[10px] uppercase tracking-wider text-cricket-muted">
                Operations, Official Scoring &amp; AI Monitoring
              </p>
            </div>
          </div>

          {scoreboard && (
            <div className="text-right">
              <div className="font-display text-2xl font-bold leading-none text-gold tabular-score">
                {scoreboard.battingTeam} {scoreboard.currentScore}/{scoreboard.wickets}
              </div>
              <div className="text-[11px] text-cricket-muted tabular-score">
                {scoreboard.overs} ov · Seq #{scoreboard.latestSeq} · Inn {scoreboard.currentInnings}
              </div>
            </div>
          )}
        </div>

        {/* Tab Strip */}
        <div className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 pb-2.5 no-scrollbar">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === id
                  ? "bg-gold text-stadium-bg"
                  : "border border-stadium-border bg-stadium-secondary text-cricket-muted hover:text-cricket-text"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5">
        {statusMsg && (
          <div
            className={`rounded-xl border px-4 py-2 text-xs font-medium ${
              statusMsg.type === "ok"
                ? "border-cricket-success/45 bg-cricket-success/15 text-cricket-success"
                : "border-cricket-error/45 bg-cricket-error/15 text-rose-100"
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* OVERVIEW */}
        {tab === "overview" && overview && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {[
                { label: "Registered Users", value: overview.totalUsers, color: "text-cricket-text" },
                { label: "Active Matches", value: overview.activeMatches, color: "text-cricket-success" },
                { label: "WebSocket Clients", value: overview.websocketConnections, color: "text-mint" },
                { label: "Total Deliveries", value: overview.totalDeliveries, color: "text-gold" },
                { label: "Fan Chat Messages", value: overview.chatMessages, color: "text-cricket-text" },
                { label: "Total Predictions", value: overview.totalPredictions, color: "text-gold" },
                { label: "Moderation Blocks", value: overview.moderationBlocked, color: "text-cricket-error" },
                { label: "Rate-Limit Hits", value: overview.rateLimitViolations, color: "text-amber-300" },
              ].map((stat) => (
                <div key={stat.label} className="glass-card rounded-2xl p-4">
                  <div className="text-[11px] font-medium text-cricket-muted">{stat.label}</div>
                  <div className={`mt-1 font-display text-3xl font-bold tabular-score ${stat.color}`}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <button onClick={() => setTab("scorer")} className="glass-card-gold rounded-2xl p-5 text-left hover:brightness-105">
                <Activity className="mb-2 h-6 w-6 text-gold" />
                <div className="font-display text-xl font-bold text-cricket-text">Open Scorer Pad</div>
                <p className="mt-1 text-xs text-cricket-muted">Record balls, wickets, extras, pitch maps &amp; undo with audit trail.</p>
              </button>
              <button onClick={() => setTab("moderation")} className="glass-card rounded-2xl p-5 text-left hover:border-mint/45">
                <MessageSquareWarning className="mb-2 h-6 w-6 text-cricket-error" />
                <div className="font-display text-xl font-bold text-cricket-text">Chat Moderation</div>
                <p className="mt-1 text-xs text-cricket-muted">Review blocked abusive messages and 5/10s rate-limit events.</p>
              </button>
              <button onClick={() => setTab("ai")} className="glass-card-mint rounded-2xl p-5 text-left">
                <Bot className="mb-2 h-6 w-6 text-mint" />
                <div className="font-display text-xl font-bold text-cricket-text">AI Provider: {overview.aiProvider.toUpperCase()}</div>
                <p className="mt-1 text-xs text-cricket-muted">{overview.aiTotalCalls} calls · {overview.aiTotalErrors} errors</p>
              </button>
            </div>
          </div>
        )}

        {/* SCORER PAD & MATCH MANAGEMENT */}
        {tab === "scorer" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <section className="glass-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-cricket-text">Active Players</h2>
                    <button
                      onClick={() => runAction(`/api/matches/${encodeURIComponent(matchId)}/scorer/swap-strike`, undefined, "Strike swapped.")}
                      disabled={busy}
                      className="inline-flex items-center gap-1 rounded-lg border border-mint/45 bg-mint/15 px-2.5 py-1 text-[11px] font-semibold text-mint"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" /> Swap Strike
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-cricket-muted">Striker *</label>
                      <select value={striker} onChange={(e) => setStriker(e.target.value)} className="w-full rounded-lg border border-stadium-border bg-stadium-bg px-2 py-2 text-xs text-cricket-text">
                        {(roster?.batters ?? []).map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-cricket-muted">Non-Striker</label>
                      <select value={nonStriker} onChange={(e) => setNonStriker(e.target.value)} className="w-full rounded-lg border border-stadium-border bg-stadium-bg px-2 py-2 text-xs text-cricket-text">
                        {(roster?.batters ?? []).map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-cricket-muted">Bowler</label>
                      <select value={bowler} onChange={(e) => setBowler(e.target.value)} className="w-full rounded-lg border border-stadium-border bg-stadium-bg px-2 py-2 text-xs text-cricket-text">
                        {(roster?.bowlers ?? []).map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>
                  <button
                    onClick={() => runAction(`/api/matches/${encodeURIComponent(matchId)}/scorer/players`, { striker, nonStriker, bowler }, "Active players updated.")}
                    disabled={busy}
                    className="w-full rounded-lg border border-stadium-border bg-stadium-bg py-1.5 text-xs font-semibold text-cricket-text hover:border-gold/50"
                  >
                    Save Lineup
                  </button>
                </section>

                <section className="glass-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-cricket-text">Scoring Pad</h2>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => runAction(`/api/matches/${encodeURIComponent(matchId)}/scorer/undo`, undefined, "Last delivery undone & logged.")}
                        disabled={busy}
                        className="inline-flex items-center gap-1 rounded-lg border border-gold/45 bg-gold/15 px-2.5 py-1 text-[11px] font-bold text-gold"
                      >
                        <Undo2 className="h-3.5 w-3.5" /> Undo
                      </button>
                      <button
                        onClick={() => runAction(`/api/matches/${encodeURIComponent(matchId)}/simulate`, { count: 1 }, "Simulated 1 delivery.")}
                        disabled={busy}
                        className="inline-flex items-center gap-1 rounded-lg border border-mint/45 bg-mint/15 px-2.5 py-1 text-[11px] font-bold text-mint"
                      >
                        <Play className="h-3.5 w-3.5" /> Sim 1
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[0, 1, 2, 3, 4, 6].map((r) => (
                      <button
                        key={r}
                        disabled={busy}
                        onClick={() => recordBall({ runs: r, extras: 0, extraType: null, isWicket: false })}
                        className={`rounded-xl py-4 font-display text-2xl font-bold transition active:scale-95 disabled:opacity-50 ${
                          r === 6
                            ? "bg-gold text-stadium-bg shadow-gold-glow"
                            : r === 4
                            ? "bg-mint text-stadium-bg shadow-mint-glow"
                            : "border border-stadium-border bg-stadium-bg text-cricket-text hover:border-gold/50"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: "Wide", type: "WIDE" },
                      { label: "No Ball", type: "NO_BALL" },
                      { label: "Bye", type: "BYE" },
                      { label: "Leg Bye", type: "LEG_BYE" },
                    ].map((ex) => (
                      <button
                        key={ex.type}
                        disabled={busy}
                        onClick={() => recordBall({ runs: 0, extras: 1, extraType: ex.type, isWicket: false })}
                        className="rounded-xl border border-sky-400/40 bg-sky-500/15 py-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 disabled:opacity-50"
                      >
                        {ex.label}
                      </button>
                    ))}
                  </div>

                  {wicketMode ? (
                    <div className="rounded-xl border border-cricket-error/50 bg-cricket-error/15 p-3 space-y-2">
                      <select
                        value={dismissalType}
                        onChange={(e) => setDismissalType(e.target.value)}
                        className="w-full rounded-lg border border-cricket-error/45 bg-stadium-bg px-2.5 py-2 text-xs text-cricket-text"
                      >
                        {DISMISSALS.map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                      <div className="flex gap-2">
                        <button
                          disabled={busy}
                          onClick={() => recordBall({ runs: 0, extras: 0, extraType: null, isWicket: true })}
                          className="flex-1 rounded-lg bg-cricket-error py-2 text-xs font-bold text-white"
                        >
                          Confirm WICKET
                        </button>
                        <button onClick={() => setWicketMode(false)} className="rounded-lg border border-stadium-border px-3 py-2 text-xs text-cricket-muted">
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      disabled={busy}
                      onClick={() => setWicketMode(true)}
                      className="w-full rounded-xl bg-cricket-error py-3 font-display text-lg font-bold tracking-wider text-white shadow-neon-red"
                    >
                      WICKET
                    </button>
                  )}
                </section>

                <section className="glass-card rounded-2xl p-4 space-y-2">
                  <h2 className="font-display text-base font-bold text-cricket-text">Innings Control</h2>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      disabled={busy}
                      onClick={() => runAction(`/api/matches/${encodeURIComponent(matchId)}/scorer/innings`, { action: "START_SECOND" }, "Started 2nd innings.")}
                      className="rounded-xl border border-mint/45 bg-mint/15 py-2 text-[11px] font-bold text-mint"
                    >
                      Start 2nd Inn
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => runAction(`/api/matches/${encodeURIComponent(matchId)}/scorer/innings`, { action: "COMPLETE", resultText: "Match ended by official scorer." }, "Match completed.")}
                      className="rounded-xl border border-cricket-success/45 bg-cricket-success/15 py-2 text-[11px] font-bold text-cricket-success"
                    >
                      End Match
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => runAction(`/api/matches/${encodeURIComponent(matchId)}/scorer/innings`, { action: "RESET_FIRST" }, "Match reset to Innings 1.")}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-stadium-border bg-stadium-bg py-2 text-[11px] font-bold text-cricket-muted"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  </div>
                </section>
              </div>

              <div className="space-y-4 lg:col-span-7">
                <section className="glass-card rounded-2xl p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-cricket-text">
                      Visual Ball Tracking (Pitch Map &amp; Wagon Wheel)
                    </h2>
                    {(pitchPt || wagonPt) && (
                      <button onClick={() => { setPitchPt(null); setWagonPt(null); }} className="text-[11px] text-cricket-error hover:underline">
                        Clear marks
                      </button>
                    )}
                  </div>
                  <PitchAndWagon
                    shots={analytics?.shotPoints ?? []}
                    interactive
                    selectedPitch={pitchPt}
                    selectedWagon={wagonPt}
                    onSelectPitch={setPitchPt}
                    onSelectWagon={setWagonPt}
                  />
                </section>

                <section className="glass-card rounded-2xl p-4">
                  <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-cricket-text">
                    <History className="h-4 w-4 text-gold" />
                    Scoring Audit Trail
                  </h2>
                  {auditLogs.length === 0 ? (
                    <p className="py-4 text-xs text-cricket-muted">No manual scorer actions recorded yet.</p>
                  ) : (
                    <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                      {auditLogs.map((log) => (
                        <div key={log.id} className="flex items-center justify-between gap-2 rounded-lg border border-stadium-border bg-stadium-bg/70 px-3 py-2 text-[11px]">
                          <div className="min-w-0">
                            <span className="mr-2 rounded bg-stadium-card px-1.5 py-0.5 text-[9px] font-bold text-gold">{log.action}</span>
                            <span className="text-cricket-text">{log.details}</span>
                            <span className="ml-2 text-cricket-muted">by {log.actorName}</span>
                          </div>
                          <span className="shrink-0 text-[10px] text-cricket-muted">{formatTime(log.createdAt)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
            <ScorecardPanel />
          </div>
        )}

        {/* USER MANAGEMENT */}
        {tab === "users" && (
          <section className="glass-card rounded-2xl p-5">
            <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-cricket-text">
              <Users className="h-5 w-5 text-gold" />
              User Management
            </h2>
            <div className="overflow-x-auto rounded-xl border border-stadium-border">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="bg-stadium-bg/90 text-[10px] uppercase tracking-wider text-cricket-muted">
                  <tr>
                    <th className="px-3 py-2.5">Name</th>
                    <th className="px-3 py-2.5">Email</th>
                    <th className="px-3 py-2.5">Role</th>
                    <th className="px-3 py-2.5 text-right">Permission</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stadium-border/60">
                  {usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-stadium-bg/45">
                      <td className="px-3 py-2.5 font-semibold text-cricket-text">{u.name}</td>
                      <td className="px-3 py-2.5 text-cricket-muted">{u.email}</td>
                      <td className="px-3 py-2.5">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${u.role === "ADMIN" ? "bg-gold/20 text-gold" : "bg-mint/15 text-mint"}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          onClick={() => toggleRole(u)}
                          disabled={u.id === user.id}
                          className="rounded-lg border border-stadium-border bg-stadium-secondary px-2.5 py-1 text-[11px] font-semibold text-cricket-text hover:border-gold/50 disabled:opacity-40"
                        >
                          Switch to {u.role === "ADMIN" ? "FAN" : "ADMIN"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* CHAT MODERATION */}
        {tab === "moderation" && (
          <section className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-cricket-text">
                <MessageSquareWarning className="h-5 w-5 text-cricket-error" />
                Chat Moderation &amp; Rate-Limit Log
              </h2>
              <div className="flex gap-2 text-xs font-bold">
                <span className="rounded-lg bg-cricket-error/15 px-3 py-1 text-cricket-error">
                  Blocked: {moderation?.blockedCount ?? 0}
                </span>
                <span className="rounded-lg bg-gold/15 px-3 py-1 text-gold">
                  Rate Limits: {moderation?.rateLimitCount ?? 0}
                </span>
              </div>
            </div>
            {(moderation?.events ?? []).length === 0 ? (
              <p className="py-8 text-center text-xs text-cricket-muted">
                No moderation blocks or rate-limit violations recorded since server start.
              </p>
            ) : (
              <div className="space-y-2">
                {moderation?.events.map((ev, i) => (
                  <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stadium-border bg-stadium-bg/70 px-3.5 py-2.5 text-xs">
                    <div>
                      <span className={`mr-2 rounded px-1.5 py-0.5 text-[9px] font-bold ${ev.type === "RATE_LIMIT" ? "bg-gold/25 text-gold" : "bg-cricket-error/25 text-cricket-error"}`}>
                        {ev.type}
                      </span>
                      <span className="text-cricket-text">&ldquo;{ev.snippet}&rdquo;</span>
                      <div className="mt-0.5 text-[10px] text-cricket-muted">{ev.reason}</div>
                    </div>
                    <span className="text-[10px] text-cricket-muted">{formatTime(ev.timestamp)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* AI MONITORING */}
        {tab === "ai" && overview && (
          <section className="glass-card-mint rounded-2xl p-5 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-cricket-text">
              <Bot className="h-5 w-5 text-mint" />
              AI Monitoring
            </h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-xl bg-stadium-bg/75 p-4">
                <div className="text-[10px] uppercase text-cricket-muted">Active Provider</div>
                <div className="mt-1 font-display text-2xl font-bold text-mint uppercase">{overview.aiProvider}</div>
              </div>
              <div className="rounded-xl bg-stadium-bg/75 p-4">
                <div className="text-[10px] uppercase text-cricket-muted">External API Key</div>
                <div className="mt-1 font-display text-2xl font-bold text-gold">
                  {overview.aiExternalEnabled ? "CONFIGURED" : "FALLBACK"}
                </div>
              </div>
              <div className="rounded-xl bg-stadium-bg/75 p-4">
                <div className="text-[10px] uppercase text-cricket-muted">Total AI Calls</div>
                <div className="mt-1 font-display text-2xl font-bold text-cricket-text tabular-score">{overview.aiTotalCalls}</div>
              </div>
              <div className="rounded-xl bg-stadium-bg/75 p-4">
                <div className="text-[10px] uppercase text-cricket-muted">AI Errors</div>
                <div className="mt-1 font-display text-2xl font-bold text-cricket-error tabular-score">{overview.aiTotalErrors}</div>
              </div>
            </div>
            {overview.aiLastError && (
              <div className="rounded-xl border border-cricket-error/45 bg-cricket-error/15 px-3.5 py-2 text-xs text-rose-100">
                Last error: {overview.aiLastError}
              </div>
            )}
          </section>
        )}

        {/* SYSTEM MONITORING */}
        {tab === "system" && overview && (
          <section className="glass-card rounded-2xl p-5 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-cricket-text">
              <Database className="h-5 w-5 text-gold" />
              System Monitoring
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Server Status", val: overview.serverStatus, ok: true },
                { label: "PostgreSQL Database", val: overview.databaseStatus, ok: true },
                { label: "Live WebSocket Clients", val: String(overview.websocketConnections), ok: true },
                { label: "Redis Pub/Sub Scaling", val: overview.redisEnabled ? "ENABLED" : "SINGLE NODE", ok: overview.redisEnabled },
                { label: "Demo Simulator", val: overview.simulatorEnabled ? "RUNNING (3s)" : "DISABLED", ok: overview.simulatorEnabled },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-stadium-border bg-stadium-bg/70 p-4">
                  <div className="text-[10px] uppercase text-cricket-muted">{s.label}</div>
                  <div className={`mt-1 font-display text-xl font-bold ${s.ok ? "text-cricket-success" : "text-gold"}`}>
                    {s.val}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
