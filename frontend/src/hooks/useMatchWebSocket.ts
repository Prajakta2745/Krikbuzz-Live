"use client";

import { useEffect, useRef } from "react";
import { WS_BASE_URL } from "@/lib/config";
import { apiFetch } from "@/lib/api";
import {
  loadLastSeq,
  loadOfflineBalls,
  loadOfflineScoreboard,
} from "@/lib/offlineCache";
import { useMatchStore } from "@/store/useMatchStore";
import { BallDto, ScoreboardDto, WsEvent } from "@/types/cricket";
import { useHaptics } from "./useHaptics";
import { useOnlineStatus } from "./useOnlineStatus";

export function useMatchWebSocket(matchId: string) {
  const isOnline = useOnlineStatus();
  const { triggerWicket, triggerBoundary } = useHaptics();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const attemptRef = useRef(0);
  const isReplayWindowRef = useRef(true);

  const {
    setMatchId,
    setScoreboard,
    hydrateFromCache,
    upsertBall,
    updateBallCommentary,
    appendChatMessage,
    setConnectionState,
    triggerCatchUp,
    clearCatchUp,
    bumpLeaderboardVersion,
    clearFlash,
  } = useMatchStore();

  useEffect(() => {
    setMatchId(matchId);
    // Hydrate last-known offline snapshot immediately so UI never starts blank
    hydrateFromCache(
      loadOfflineScoreboard(matchId),
      loadOfflineBalls(matchId),
      loadLastSeq(matchId)
    );

    // Fetch latest scoreboard snapshot immediately over REST
    apiFetch<ScoreboardDto>(`/api/matches/${encodeURIComponent(matchId)}/scoreboard`)
      .then((sb) => setScoreboard(sb))
      .catch(() => {
        // Offline or backend starting up — cached snapshot stays visible
      });
  }, [matchId, setMatchId, hydrateFromCache, setScoreboard]);

  useEffect(() => {
    if (!isOnline) {
      setConnectionState("offline");
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const since = Math.max(useMatchStore.getState().lastSeq, loadLastSeq(matchId));
      // If first fresh load with seq 0, pull only recent history cleanly via WS replay
      const url = `${WS_BASE_URL}?matchId=${encodeURIComponent(matchId)}&since=${since}`;

      setConnectionState(since > 0 ? "replaying" : "connecting");
      isReplayWindowRef.current = true;

      let socket: WebSocket;
      try {
        socket = new WebSocket(url);
      } catch {
        scheduleReconnect();
        return;
      }
      wsRef.current = socket;

      socket.onopen = () => {
        attemptRef.current = 0;
        if (heartbeatRef.current) clearInterval(heartbeatRef.current);
        heartbeatRef.current = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send("ping");
          }
        }, 25_000);
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as WsEvent;
          if (data.type === "pong") return;

          if (data.type === "ball") {
            const ball: BallDto = {
              seq: data.seq,
              innings: data.innings,
              over: data.over,
              ball: data.ball,
              batsman: data.batsman,
              bowler: data.bowler,
              runs: data.runs,
              extras: data.extras,
              extraType: data.extraType,
              isLegal: data.isLegal,
              isWicket: data.isWicket,
              dismissalType: data.dismissalType,
              commentary: data.commentary,
              createdAt: data.createdAt,
            };
            const inserted = upsertBall(ball, data.scoreboard);
            if (inserted && !isReplayWindowRef.current) {
              if (ball.isWicket) {
                triggerWicket();
                setTimeout(() => clearFlash(), 1400);
              } else if (ball.runs === 6 || ball.runs === 4) {
                triggerBoundary();
                setTimeout(() => clearFlash(), 1100);
              } else {
                setTimeout(() => clearFlash(), 600);
              }
            }
            return;
          }

          if (data.type === "replay_complete") {
            isReplayWindowRef.current = false;
            setConnectionState("live");
            if (data.replayedCount > 0 && since > 0) {
              triggerCatchUp(data.replayedCount);
              setTimeout(() => clearCatchUp(), 3800);
            }
            // Refresh scoreboard snapshot if balls list was empty
            if (!useMatchStore.getState().scoreboard) {
              apiFetch<ScoreboardDto>(`/api/matches/${encodeURIComponent(matchId)}/scoreboard`)
                .then((sb) => setScoreboard(sb))
                .catch(() => {});
            }
            return;
          }

          if (data.type === "commentary_update") {
            updateBallCommentary(data.seq, data.commentary);
            return;
          }

          if (data.type === "chat") {
            appendChatMessage(data.message);
            return;
          }

          if (data.type === "leaderboard_updated") {
            bumpLeaderboardVersion();
            return;
          }
        } catch {
          // ignore malformed frames
        }
      };

      socket.onerror = () => {
        setConnectionState("error");
      };

      socket.onclose = () => {
        if (heartbeatRef.current) {
          clearInterval(heartbeatRef.current);
          heartbeatRef.current = null;
        }
        if (!disposed) {
          scheduleReconnect();
        }
      };
    };

    const scheduleReconnect = () => {
      if (disposed) return;
      setConnectionState(navigator.onLine ? "connecting" : "offline");
      const delay = Math.min(10_000, 1000 * Math.pow(1.6, attemptRef.current));
      attemptRef.current += 1;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = setTimeout(connect, delay);
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [
    matchId,
    isOnline,
    upsertBall,
    updateBallCommentary,
    appendChatMessage,
    setConnectionState,
    triggerCatchUp,
    clearCatchUp,
    bumpLeaderboardVersion,
    clearFlash,
    setScoreboard,
    triggerBoundary,
    triggerWicket,
  ]);
}
