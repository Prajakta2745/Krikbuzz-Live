"use client";

import { create } from "zustand";
import { BallDto, ChatMessageDto, NotificationEventDto, ScoreboardDto } from "@/types/cricket";
import {
  saveLastSeq,
  saveOfflineBalls,
  saveOfflineScoreboard,
} from "@/lib/offlineCache";

export type ConnectionState = "connecting" | "live" | "replaying" | "offline" | "error";

interface MatchState {
  matchId: string;
  scoreboard: ScoreboardDto | null;
  balls: BallDto[]; // newest first
  chatMessages: ChatMessageDto[];
  notifications: NotificationEventDto[];
  lastSeq: number;
  connectionState: ConnectionState;
  catchUpCount: number;
  leaderboardVersion: number;
  dataVersion: number;
  flashEvent: "none" | "wicket" | "six" | "four";
  activeCommentary: string;
  setMatchId: (matchId: string) => void;
  setScoreboard: (scoreboard: ScoreboardDto) => void;
  hydrateFromCache: (scoreboard: ScoreboardDto | null, balls: BallDto[], lastSeq: number) => void;
  upsertBall: (ball: BallDto, scoreboard?: ScoreboardDto | null) => boolean;
  upsertBallsBatch: (balls: BallDto[], scoreboard?: ScoreboardDto | null) => number;
  removeUndoneBall: (seq: number, scoreboard?: ScoreboardDto | null) => void;
  updateBallCommentary: (seq: number, commentary: string, source?: string) => void;
  setChatMessages: (messages: ChatMessageDto[]) => void;
  appendChatMessage: (message: ChatMessageDto) => void;
  setNotifications: (items: NotificationEventDto[]) => void;
  prependNotification: (item: NotificationEventDto) => void;
  setConnectionState: (state: ConnectionState) => void;
  triggerCatchUp: (count: number) => void;
  clearCatchUp: () => void;
  bumpLeaderboardVersion: () => void;
  bumpDataVersion: () => void;
  clearFlash: () => void;
}

export const useMatchStore = create<MatchState>((set, get) => ({
  matchId: "demo",
  scoreboard: null,
  balls: [],
  chatMessages: [],
  notifications: [],
  lastSeq: 0,
  connectionState: "connecting",
  catchUpCount: 0,
  leaderboardVersion: 0,
  dataVersion: 0,
  flashEvent: "none",
  activeCommentary: "Connecting to Krikbuzz Live feed...",

  setMatchId: (matchId) =>
    set((s) =>
      s.matchId === matchId
        ? s
        : { matchId, scoreboard: null, balls: [], chatMessages: [], lastSeq: 0 }
    ),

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
    if (state.balls.some((b) => b.seq === ball.seq)) {
      if (scoreboard) {
        saveOfflineScoreboard(state.matchId, scoreboard);
        set({ scoreboard });
      }
      return false;
    }

    const nextBalls = [ball, ...state.balls]
      .sort((a, b) => b.seq - a.seq)
      .slice(0, 120);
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
      dataVersion: state.dataVersion + 1,
    });
    return true;
  },

  upsertBallsBatch: (incoming, scoreboard) => {
    const state = get();
    if (incoming.length === 0) {
      if (scoreboard) {
        saveOfflineScoreboard(state.matchId, scoreboard);
        set({ scoreboard });
      }
      return 0;
    }

    const bySeq = new Map<number, BallDto>();
    for (const b of state.balls) bySeq.set(b.seq, b);
    let insertedCount = 0;
    for (const b of incoming) {
      if (!bySeq.has(b.seq)) {
        bySeq.set(b.seq, b);
        insertedCount++;
      }
    }

    const nextBalls = Array.from(bySeq.values())
      .sort((a, b) => b.seq - a.seq)
      .slice(0, 120);
    const highestSeq = nextBalls[0]?.seq ?? state.lastSeq;
    const nextSeq = Math.max(state.lastSeq, highestSeq);

    saveLastSeq(state.matchId, nextSeq);
    saveOfflineBalls(state.matchId, nextBalls);
    if (scoreboard) {
      saveOfflineScoreboard(state.matchId, scoreboard);
    }

    set({
      balls: nextBalls,
      lastSeq: nextSeq,
      scoreboard: scoreboard ?? state.scoreboard,
      activeCommentary: nextBalls[0]?.commentary || state.activeCommentary,
      dataVersion: insertedCount > 0 ? state.dataVersion + 1 : state.dataVersion,
    });
    return insertedCount;
  },

  removeUndoneBall: (seq, scoreboard) =>
    set((s) => {
      const nextBalls = s.balls.filter((b) => b.seq !== seq);
      saveOfflineBalls(s.matchId, nextBalls);
      if (scoreboard) saveOfflineScoreboard(s.matchId, scoreboard);
      return {
        balls: nextBalls,
        scoreboard: scoreboard ?? s.scoreboard,
        dataVersion: s.dataVersion + 1,
      };
    }),

  updateBallCommentary: (seq, commentary, source = "AI") =>
    set((s) => {
      const nextBalls = s.balls.map((b) =>
        b.seq === seq ? { ...b, commentary, commentarySource: source } : b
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

  setNotifications: (notifications) => set({ notifications }),

  prependNotification: (item) =>
    set((s) => {
      if (s.notifications.some((n) => n.id === item.id)) return s;
      return { notifications: [item, ...s.notifications].slice(0, 30) };
    }),

  setConnectionState: (connectionState) => set({ connectionState }),
  triggerCatchUp: (count) => set({ catchUpCount: count }),
  clearCatchUp: () => set({ catchUpCount: 0 }),
  bumpLeaderboardVersion: () => set((s) => ({ leaderboardVersion: s.leaderboardVersion + 1 })),
  bumpDataVersion: () => set((s) => ({ dataVersion: s.dataVersion + 1 })),
  clearFlash: () => set({ flashEvent: "none" }),
}));
