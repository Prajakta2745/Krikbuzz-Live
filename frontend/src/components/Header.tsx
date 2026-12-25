"use client";

import { useState } from "react";
import {
  Activity,
  Bell,
  LogOut,
  MessageSquare,
  Play,
  Sparkles,
  Target,
  Trophy,
  User as UserIcon,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useMatchStore } from "@/store/useMatchStore";
import { NavTab } from "@/types/cricket";
import { apiFetch } from "@/lib/api";

interface HeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenAi: () => void;
}

const DESKTOP_TABS: { id: NavTab; label: string; icon: typeof Activity }[] = [
  { id: "live", label: "Live", icon: Activity },
  { id: "predict", label: "Predict", icon: Target },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "leaderboard", label: "Leaderboard", icon: Trophy },
];

export function Header({ activeTab, onTabChange, onOpenAi }: HeaderProps) {
  const { user, openAuthModal, logout } = useAuthStore();
  const connectionState = useMatchStore((s) => s.connectionState);
  const matchId = useMatchStore((s) => s.matchId);
  const [simulating, setSimulating] = useState(false);

  const handleAdminSimulate = async () => {
    setSimulating(true);
    try {
      await apiFetch(`/api/matches/${encodeURIComponent(matchId)}/simulate`, {
        method: "POST",
        body: JSON.stringify({ count: 1 }),
      });
    } catch {
      // handled silently or via UI feedback
    } finally {
      setSimulating(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stadium-border/70 bg-stadium-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
        {/* Brand + LIVE Indicator */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-neon-green/25 to-neon-purple/30 border border-neon-green/40 shadow-neon-green">
            <span className="font-display text-lg font-bold tracking-tight text-white">
              K
            </span>
          </div>
          <div className="flex flex-col leading-none">
            <div className="flex items-center gap-2">
              <span className="font-display text-xl font-bold tracking-wide text-white">
                Krikbuzz <span className="text-neon-green">Live</span>
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  connectionState === "live"
                    ? "bg-neon-green/15 text-neon-green border border-neon-green/40"
                    : connectionState === "offline"
                    ? "bg-neon-red/15 text-neon-red border border-neon-red/40"
                    : "bg-neon-purple/15 text-purple-300 border border-neon-purple/40"
                }`}
              >
                <span className="relative flex h-2 w-2">
                  {connectionState === "live" && (
                    <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-neon-green" />
                  )}
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      connectionState === "live"
                        ? "bg-neon-green"
                        : connectionState === "offline"
                        ? "bg-neon-red"
                        : "bg-neon-purple"
                    }`}
                  />
                </span>
                {connectionState === "live"
                  ? "LIVE"
                  : connectionState === "offline"
                  ? "OFFLINE"
                  : "SYNC"}
              </span>
            </div>
            <span className="text-[10px] font-medium uppercase tracking-widest text-neon-muted">
              Neon Stadium Match Centre
            </span>
          </div>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 rounded-xl border border-stadium-border/70 bg-stadium-secondary/80 p-1 md:flex">
          {DESKTOP_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === id
                  ? "bg-stadium-card text-white shadow"
                  : "text-neon-muted hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
          <button
            onClick={onOpenAi}
            className="ml-1 flex items-center gap-1.5 rounded-lg border border-neon-purple/50 bg-neon-purple/20 px-3 py-1.5 text-xs font-semibold text-purple-200 transition hover:bg-neon-purple/30 shadow-neon-purple"
          >
            <Sparkles className="h-3.5 w-3.5 text-neon-purple" />
            Ask AI
          </button>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {user?.role === "ADMIN" && (
            <button
              onClick={handleAdminSimulate}
              disabled={simulating}
              title="Admin: Simulate 1 delivery"
              className="hidden items-center gap-1 rounded-lg border border-neon-green/40 bg-neon-green/15 px-2.5 py-1.5 text-xs font-semibold text-neon-green transition hover:bg-neon-green/25 disabled:opacity-50 sm:flex"
            >
              <Play className="h-3.5 w-3.5" />
              {simulating ? "Bowling..." : "Bowl Ball"}
            </button>
          )}

          <button
            aria-label="Notifications"
            className="relative rounded-xl border border-stadium-border bg-stadium-card/70 p-2 text-neon-muted transition hover:text-white"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-neon-green" />
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-xl border border-stadium-border bg-stadium-card/70 px-2.5 py-1.5 sm:flex">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-neon-purple/25 text-[11px] font-bold text-purple-200">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="leading-none">
                  <div className="text-xs font-semibold text-white">
                    {user.name}
                  </div>
                  <div className="text-[9px] font-bold uppercase tracking-wider text-neon-green">
                    {user.role}
                  </div>
                </div>
              </div>
              <button
                onClick={logout}
                title="Sign out"
                className="rounded-xl border border-stadium-border bg-stadium-card/70 p-2 text-neon-muted transition hover:border-neon-red/50 hover:text-neon-red"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => openAuthModal("login")}
                className="rounded-xl border border-stadium-border bg-stadium-card/70 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-neon-green/40 hover:text-white"
              >
                Login
              </button>
              <button
                onClick={() => openAuthModal("signup")}
                className="hidden items-center gap-1 rounded-xl bg-neon-green px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:brightness-110 sm:inline-flex shadow-neon-green"
              >
                <UserIcon className="h-3.5 w-3.5" />
                Sign Up
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
