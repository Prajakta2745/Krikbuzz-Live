"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Bot,
  Calendar,
  ClipboardList,
  Home,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Shield,
  Sparkles,
  Target,
  Trophy,
  User,
  X,
} from "lucide-react";
import { API_BASE_URL, DEFAULT_MATCH_ID } from "@/lib/config";
import { useMatchWebSocket } from "@/hooks/useMatchWebSocket";
import { useAuthStore } from "@/store/useAuthStore";
import { useMatchStore } from "@/store/useMatchStore";
import { AppSection } from "@/types/cricket";
import { ConnectionBanner } from "@/components/ConnectionBanner";
import { NotificationBell } from "@/components/NotificationBell";
import { LandingPage } from "@/components/LandingPage";
import { Scoreboard } from "@/components/Scoreboard";
import { CommentaryTicker } from "@/components/CommentaryTicker";
import { CommentaryPanel } from "@/components/CommentaryPanel";
import { ScorecardPanel } from "@/components/ScorecardPanel";
import { IntelligencePanel } from "@/components/IntelligencePanel";
import { MatchGraphs } from "@/components/MatchGraphs";
import { PredictionPanel } from "@/components/PredictionPanel";
import { FanChat } from "@/components/FanChat";
import { LeaderboardPanel } from "@/components/LeaderboardPanel";
import { AskAiPage } from "@/components/AskAiPage";
import { AskMatchSheet } from "@/components/AskMatchSheet";
import { AuthModal } from "@/components/AuthModal";
import { MatchesListView, ProfileView, SeriesView } from "@/components/SecondaryViews";
import { CompletedMatchDashboard } from "@/components/CompletedMatchDashboard";

const PRIMARY_NAV: { id: AppSection; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "live", label: "Live Match", icon: Activity },
  { id: "predict", label: "Predictions", icon: Target },
  { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  { id: "chat", label: "Fan Chat", icon: MessageSquare },
  { id: "ai", label: "Ask the Match", icon: Bot },
  { id: "profile", label: "Profile", icon: User },
];

const MORE_NAV: { id: AppSection; label: string; icon: typeof Home }[] = [
  { id: "scorecard", label: "Full Scorecard", icon: ClipboardList },
  { id: "fixtures", label: "Fixtures", icon: Calendar },
  { id: "series", label: "Series", icon: Layers },
  { id: "stats", label: "Statistics", icon: BarChart3 },
];

export default function HomePage() {
  const [matchId, setMatchId] = useState(DEFAULT_MATCH_ID);
  const [section, setSection] = useState<AppSection>("home");
  const [aiSheetOpen, setAiSheetOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useMatchWebSocket(matchId);

  // Silently wake up sleeping Render backend as soon as the app loads
  useEffect(() => {
    fetch(`${API_BASE_URL}/api/health`, { cache: "no-store" }).catch(() => {});
  }, []);

  const connectionState = useMatchStore((s) => s.connectionState);
  const scoreboard = useMatchStore((s) => s.scoreboard);
  const { user, openAuthModal, logout } = useAuthStore();

  const navigate = (next: AppSection) => {
    setMobileMenuOpen(false);
    setSection(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const selectMatchAndOpen = (id?: string) => {
    if (id) setMatchId(id);
    navigate("live");
  };

  const showMatchHeader =
    section === "live" ||
    section === "scorecard" ||
    section === "stats" ||
    section === "predict" ||
    section === "chat" ||
    section === "leaderboard" ||
    section === "ai";

  return (
    <div className="min-h-screen bg-stadium-bg pb-20 lg:pb-8">
      {/* TOP NAVIGATION */}
      <header className="sticky top-0 z-40 border-b border-stadium-border/80 bg-stadium-bg/95 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-xl border border-stadium-border bg-stadium-secondary p-2 text-cricket-text lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <button onClick={() => navigate("home")} className="flex items-center gap-2.5 text-left">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold/50 bg-gradient-to-br from-gold/25 to-stadium-card shadow-gold-glow">
                <span className="font-display text-lg font-bold text-gold">K</span>
              </div>
              <div className="leading-none">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xl font-bold tracking-wide text-cricket-text">
                    KRIKBUZZ <span className="text-gold">LIVE</span>
                  </span>
                  <span
                    className={`hidden items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase sm:inline-flex ${
                      connectionState === "live"
                        ? "border border-cricket-success/45 bg-cricket-success/15 text-cricket-success"
                        : connectionState === "offline"
                        ? "border border-cricket-error/45 bg-cricket-error/15 text-cricket-error"
                        : "border border-mint/45 bg-mint/15 text-mint"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        connectionState === "live"
                          ? "bg-cricket-success animate-pulse"
                          : connectionState === "offline"
                          ? "bg-cricket-error"
                          : "bg-mint"
                      }`}
                    />
                    {connectionState === "live" ? "LIVE" : connectionState === "offline" ? "OFFLINE" : "SYNC"}
                  </span>
                </div>
                <span className="hidden text-[10px] font-medium tracking-wider text-cricket-muted sm:block">
                  Every Ball. Every Fan. Every Insight.
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Quick Nav */}
          <nav className="hidden items-center gap-1 xl:flex">
            {PRIMARY_NAV.slice(0, 6).map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  section === item.id
                    ? "bg-stadium-card text-gold border border-gold/30"
                    : "text-cricket-muted hover:bg-stadium-secondary hover:text-cricket-text"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="hidden items-center gap-1.5 rounded-xl border border-gold/50 bg-gold/15 px-3 py-1.5 text-xs font-bold text-gold transition hover:bg-gold/25 md:inline-flex"
              >
                <Shield className="h-3.5 w-3.5" />
                Admin
              </Link>
            )}

            <NotificationBell />

            {user ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => navigate("profile")}
                  className="hidden items-center gap-2 rounded-xl border border-stadium-border bg-stadium-secondary px-2.5 py-1.5 text-xs font-semibold text-cricket-text hover:border-gold/40 sm:flex"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold/25 text-[10px] font-bold text-gold">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-[96px] truncate">{user.name}</span>
                </button>
                <button
                  onClick={logout}
                  title="Logout"
                  aria-label="Logout"
                  className="rounded-xl border border-stadium-border bg-stadium-secondary p-2 text-cricket-muted hover:border-cricket-error/50 hover:text-cricket-error"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => openAuthModal("login")}
                  className="rounded-xl border border-stadium-border bg-stadium-secondary px-3 py-1.5 text-xs font-semibold text-cricket-text hover:border-gold/45"
                >
                  Login
                </button>
                <button
                  onClick={() => openAuthModal("signup")}
                  className="hidden rounded-xl bg-gold px-3.5 py-1.5 text-xs font-bold text-stadium-bg sm:inline-flex shadow-gold-glow hover:brightness-110"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Slide Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 top-[57px] z-30 bg-slate-950/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="h-full w-64 overflow-y-auto border-r border-stadium-border bg-stadium-secondary p-3 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-cricket-muted">
                Main
              </div>
              {PRIMARY_NAV.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => navigate(id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    section === id
                      ? "bg-gold/20 text-gold border border-gold/40"
                      : "text-cricket-muted hover:bg-stadium-card hover:text-cricket-text"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>

            <div className="space-y-1 border-t border-stadium-border pt-3">
              <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-cricket-muted">
                Match Data
              </div>
              {MORE_NAV.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => navigate(id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    section === id
                      ? "bg-mint/15 text-mint border border-mint/40"
                      : "text-cricket-muted hover:bg-stadium-card hover:text-cricket-text"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>

            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="flex w-full items-center gap-3 rounded-xl border border-gold/45 bg-gold/15 px-3 py-2.5 text-xs font-bold text-gold"
              >
                <Shield className="h-4 w-4" />
                Admin Dashboard
              </Link>
            )}
          </aside>
        </div>
      )}

      {/* Main Layout */}
      <div className="flex">
        {/* Desktop Sidebar */}
        <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-56 shrink-0 flex-col justify-between overflow-y-auto border-r border-stadium-border/80 bg-stadium-secondary/85 p-3 lg:flex">
          <div className="space-y-4">
            <nav className="space-y-1">
              <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-cricket-muted">
                Match Centre
              </div>
              {PRIMARY_NAV.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => navigate(id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    section === id
                      ? id === "ai"
                        ? "border border-mint/45 bg-mint/15 text-mint"
                        : "border border-gold/45 bg-gold/15 text-gold"
                      : "text-cricket-muted hover:bg-stadium-card/70 hover:text-cricket-text"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </nav>

            <nav className="space-y-1 border-t border-stadium-border/70 pt-3">
              <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-cricket-muted">
                Explore
              </div>
              {MORE_NAV.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => navigate(id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    section === id
                      ? "border border-mint/40 bg-mint/15 text-mint"
                      : "text-cricket-muted hover:bg-stadium-card/60 hover:text-cricket-text"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="space-y-2 border-t border-stadium-border/70 pt-3">
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="flex w-full items-center gap-2 rounded-xl border border-gold/45 bg-gold/15 px-3 py-2 text-[11px] font-bold text-gold transition hover:bg-gold/25"
              >
                <Shield className="h-4 w-4 shrink-0" />
                <span>Admin Dashboard</span>
              </Link>
            )}
            <div className="px-2 text-[10px] text-cricket-muted">
              Match: <span className="font-mono text-cricket-text">{matchId}</span>
            </div>
          </div>
        </aside>

        {/* Main Content Canvas */}
        <main className="min-w-0 flex-1 px-3 py-4 sm:px-5 lg:px-6">
          <ConnectionBanner />

          {showMatchHeader && !(section === "live" && scoreboard?.status === "COMPLETED") && (
            <div className="mb-4 space-y-2.5">
              <Scoreboard />
              <CommentaryTicker />
            </div>
          )}

          {section === "home" && (
            <LandingPage
              onExploreLive={selectMatchAndOpen}
              onOpenAi={() => navigate("ai")}
              onNavigate={(sec) => navigate(sec)}
            />
          )}

          {section === "live" && scoreboard?.status === "COMPLETED" && (
            <CompletedMatchDashboard
              matchId={matchId}
              scoreboard={scoreboard}
              onGoPredict={() => navigate("predict")}
            />
          )}

          {section === "live" && scoreboard?.status !== "COMPLETED" && (
            <div className="space-y-5">
              {/* Single responsive DOM tree: eliminates 3x duplicate mounted panels & duplicate API queries */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="order-2 lg:order-2 xl:order-1 lg:col-span-7 xl:col-span-3">
                  <CommentaryPanel maxHeightClass="max-h-[460px] xl:max-h-[760px]" />
                </div>
                <div className="order-1 lg:order-1 xl:order-2 lg:col-span-7 xl:col-span-6">
                  <ScorecardPanel />
                </div>
                <div className="order-3 lg:order-3 xl:order-3 lg:col-span-5 xl:col-span-3">
                  <IntelligencePanel
                    onOpenAi={() => navigate("ai")}
                    onJumpChat={() => navigate("chat")}
                    onJumpLeaderboard={() => navigate("leaderboard")}
                  />
                </div>
              </div>

              <MatchGraphs />
            </div>
          )}

          {section === "fixtures" && (
            <MatchesListView mode="fixtures" onSelectMatch={selectMatchAndOpen} />
          )}

          {section === "series" && <SeriesView onSelectMatch={selectMatchAndOpen} />}

          {section === "scorecard" && <ScorecardPanel key={matchId} />}

          {section === "predict" && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <PredictionPanel />
              </div>
              <div className="lg:col-span-5">
                <LeaderboardPanel onGoPredict={() => navigate("predict")} />
              </div>
            </div>
          )}

          {section === "leaderboard" && (
            <LeaderboardPanel onGoPredict={() => navigate("predict")} />
          )}

          {section === "chat" && (
            <div className="mx-auto max-w-4xl">
              <FanChat />
            </div>
          )}

          {section === "ai" && <AskAiPage />}

          {section === "stats" && <MatchGraphs />}

          {section === "profile" && <ProfileView matchId={matchId} />}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-stadium-border bg-stadium-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 px-2 py-1.5">
          {[
            { id: "live" as AppSection, label: "Live", icon: Activity },
            { id: "predict" as AppSection, label: "Predict", icon: Target },
            { id: "chat" as AppSection, label: "Chat", icon: MessageSquare },
            { id: "ai" as AppSection, label: "Ask AI", icon: Sparkles },
            { id: "profile" as AppSection, label: "Profile", icon: User },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => navigate(id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold ${
                section === id
                  ? id === "ai"
                    ? "text-mint"
                    : "text-gold"
                  : "text-cricket-muted"
              }`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                    section === id
                      ? id === "ai"
                        ? "border border-mint/50 bg-mint/15"
                        : "bg-gold/20"
                      : ""
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              {label}
            </button>
          ))}
        </div>
      </nav>

      {/* Quick Floating Ask AI Trigger (shown outside dedicated AI page) */}
      {section !== "ai" && (
        <button
          onClick={() => setAiSheetOpen(true)}
          className="fixed bottom-6 right-6 z-30 hidden items-center gap-2 rounded-full border border-mint/50 bg-stadium-card px-5 py-3 text-sm font-bold text-mint shadow-mint-glow transition hover:scale-105 hover:bg-stadium-elevated lg:flex"
        >
          <Sparkles className="h-4 w-4 text-gold" />
          Ask Krikbuzz AI
        </button>
      )}

      <AskMatchSheet open={aiSheetOpen} onClose={() => setAiSheetOpen(false)} />
      <AuthModal />
    </div>
  );
}
