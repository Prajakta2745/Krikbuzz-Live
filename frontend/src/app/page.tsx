"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { DEFAULT_MATCH_ID } from "@/lib/config";
import { useMatchWebSocket } from "@/hooks/useMatchWebSocket";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { ConnectionBanner } from "@/components/ConnectionBanner";
import { Scoreboard } from "@/components/Scoreboard";
import { CommentaryTicker } from "@/components/CommentaryTicker";
import { BallFeed } from "@/components/BallFeed";
import { PredictionPanel } from "@/components/PredictionPanel";
import { FanChat } from "@/components/FanChat";
import { LeaderboardPanel } from "@/components/LeaderboardPanel";
import { AskMatchSheet } from "@/components/AskMatchSheet";
import { AuthModal } from "@/components/AuthModal";
import { NavTab } from "@/types/cricket";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<NavTab>("live");
  const [aiOpen, setAiOpen] = useState(false);

  // Connect centralized WebSocket with automatic replay & offline caching
  useMatchWebSocket(DEFAULT_MATCH_ID);

  return (
    <div className="min-h-screen pb-24 md:pb-12">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenAi={() => setAiOpen(true)}
      />

      <main className="mx-auto max-w-7xl px-4 pt-4">
        <ConnectionBanner />

        {/* Always-visible Sticky Scoreboard & AI Commentary Ticker */}
        <div className="space-y-3">
          <Scoreboard />
          <CommentaryTicker />
        </div>

        {/* Desktop 2-Column Match Centre Grid */}
        <div className="mt-5 hidden gap-5 lg:grid lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <BallFeed />
          </div>
          <div className="space-y-5 lg:col-span-5">
            <PredictionPanel />
            <FanChat />
            <LeaderboardPanel />
          </div>
        </div>

        {/* Mobile / Tablet Tabbed Content */}
        <div className="mt-4 lg:hidden">
          {activeTab === "live" && <BallFeed />}
          {activeTab === "predict" && <PredictionPanel />}
          {activeTab === "chat" && <FanChat />}
          {activeTab === "leaderboard" && <LeaderboardPanel />}
        </div>
      </main>

      {/* Floating Desktop Ask-AI Trigger */}
      <button
        onClick={() => setAiOpen(true)}
        className="fixed bottom-6 right-6 z-30 hidden items-center gap-2 rounded-full border border-neon-purple/60 bg-gradient-to-r from-neon-purple to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-neon-purple transition hover:scale-105 md:flex"
      >
        <Sparkles className="h-4 w-4" />
        Ask the Match
      </button>

      <BottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenAi={() => setAiOpen(true)}
      />

      <AskMatchSheet open={aiOpen} onClose={() => setAiOpen(false)} />
      <AuthModal />
    </div>
  );
}
