"use client";

import { Activity, MessageSquare, Sparkles, Target, Trophy } from "lucide-react";
import { NavTab } from "@/types/cricket";

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenAi: () => void;
}

const ITEMS: { id: NavTab; label: string; icon: typeof Activity }[] = [
  { id: "live", label: "Live", icon: Activity },
  { id: "predict", label: "Predict", icon: Target },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "ai", label: "Ask AI", icon: Sparkles },
  { id: "leaderboard", label: "Leaders", icon: Trophy },
];

export function BottomNav({ activeTab, onTabChange, onOpenAi }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-stadium-border/80 bg-stadium-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5 px-2 py-1.5">
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const isAi = id === "ai";
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => (isAi ? onOpenAi() : onTabChange(id))}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                isAi
                  ? "text-purple-300"
                  : active
                  ? "text-neon-green"
                  : "text-neon-muted"
              }`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                  isAi
                    ? "bg-neon-purple/25 border border-neon-purple/50 shadow-neon-purple"
                    : active
                    ? "bg-neon-green/15"
                    : ""
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
