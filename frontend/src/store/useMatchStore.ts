"use client";

import { create } from "zustand";
import { BallDto, ChatMessageDto, ScoreboardDto } from "@/types/cricket";
import {
  saveLastSeq,
  saveOfflineBalls,
  saveOfflineScoreboard,
} from "@/lib/offlineCache";

export type ConnectionState = "connecting" | "live" | "replaying" | "offline" | "error";

interface MatchState {
  matchId: string;
  scoreboard: ScoreboardDto | null;
  balls: BallDto[]; // newest first for UI feed
  chatMessages: ChatMessageDto[];
  lastSeq: number;
  connectionState: ConnectionState;
  catchUpCount: number;
  leaderboardVersion: number;
  flashEvent: "none" | "wicket" | "six" | "four";
  activeCommentary: string;
  setMatchId: (matchId: string) => void;
  setScoreboard: (scoreboard: ScoreboardDto) => void;
  hydrateFromCache: (scoreboard: ScoreboardDto | null, balls: BallDto[], lastSeq: number) => void;
  upsertBall: (ball: BallDto, scoreboard?: ScoreboardDto | null) => boolean;
  updateBallCommentary: (seq: number, commentary: string) => void;
  setChatMessages: (messages: ChatMessageDto[]) => void;
  appendChatMessage: (message: ChatMessageDto) => void;
  setConnectionState: (state: ConnectionState) => void;
  triggerCatchUp: (count: number) => void;
  clearCatchUp: () => void;
  bumpLeaderboardVersion: () => void;
  clearFlash: () => void;
}

export const useMatchStore = create<MatchState>((set, get) => ({
  matchId: "demo",
  scoreboard: null,
  balls: [],
  chatMessages: [],
  lastSeq: 0,
  connectionState: "connecting",
  catchUpCount: 0,
  leaderboardVersion: 0,
  flashEvent: "none",
  activeCommentary: "Connecting to Neon Stadium live feed...",

  setMatchId: (matchId) => set({ matchId }),

  setScoreboard: (scoreboard) => {
    saveOfflineScoreboard(scoreboard.matchId, scoreboard);
    set((s) => ({
      scoreboard,
      lastSeq: Math.max(s.lastSeq, scoreboard.latestSeq || 0),
      activeCommentary: scoreboard.lastCommentary || s.activeCommentary,
    }));
  },

  hydrateFromCache: (scoreboard, balls, lastSeq) =>
    set((s) => ({
      scoreboard: s.scoreboard ?? scoreboard,
      balls: s.balls.length > 0 ? s.balls : balls,
      lastSeq: Math.max(s.lastSeq, lastSeq),
      activeCommentary:
        s.balls.length > 0
          ? s.activeCommentary
          : scoreboard?.lastCommentary || balls[0]?.commentary || s.activeCommentary,
    })),

  upsertBall: (ball, scoreboard) => {
    const state = get();
    // Deduplicate strictly by sequence number
    if (state.balls.some((b) => b.seq === ball.seq)) {
      if (scoreboard) {
        saveOfflineScoreboard(state.matchId, scoreboard);
        set({ scoreboard });
      }
      return false;
    }

    const nextBalls = [ball, ...state.balls]
      .sort((a, b) => b.seq - a.seq)
      .slice(0, 80);
    const nextSeq = Math.max(state.lastSeq, ball.seq);
    const flashEvent: MatchState["flashEvent"] = ball.isWicket
      ? "wicket"
      : ball.runs === 6
      ? "six"
      : ball.runs === 4
      ? "four"
      : "none";

    saveLastSeq(state.matchId, nextSeq);
    saveOfflineBalls(state.matchId, nextBalls);
    if (scoreboard) {
      saveOfflineScoreboard(state.matchId, scoreboard);
    }

    set({
      balls: nextBalls,
      lastSeq: nextSeq,
      scoreboard: scoreboard ?? state.scoreboard,
      activeCommentary: ball.commentary || state.activeCommentary,
      flashEvent,
    });
    return true;
  },

  updateBallCommentary: (seq, commentary) =>
    set((s) => {
      const nextBalls = s.balls.map((b) =>
        b.seq === seq ? { ...b, commentary } : b
      );
      const isLatest = nextBalls[0]?.seq === seq;
      saveOfflineBalls(s.matchId, nextBalls);
      return {
        balls: nextBalls,
        activeCommentary: isLatest ? commentary : s.activeCommentary,
      };
    }),

  setChatMessages: (messages) => set({ chatMessages: messages }),

  appendChatMessage: (message) =>
    set((s) => {
      if (s.chatMessages.some((m) => m.id === message.id)) return s;
      return { chatMessages: [...s.chatMessages, message].slice(-150) };
    }),

  setConnectionState: (connectionState) => set({ connectionState }),

  triggerCatchUp: (count) => set({ catchUpCount: count }),
  clearCatchUp: () => set({ catchUpCount: 0 }),

  bumpLeaderboardVersion: () =>
    set((s) => ({ leaderboardVersion: s.leaderboardVersion + 1 })),

  clearFlash: () => set({ flashEvent: "none" }),
}));
