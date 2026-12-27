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
import { BallDto, NotificationEventDto, ScoreboardDto, WsEvent } from "@/types/cricket";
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
  const replayBufferRef = useRef<BallDto[]>([]);
  const replayScoreboardRef = useRef<ScoreboardDto | null>(null);
  const shownNotifsRef = useRef<Set<string>>(new Set());

  const {
    setMatchId,
    setScoreboard,
    hydrateFromCache,
    upsertBall,
    upsertBallsBatch,
    removeUndoneBall,
    updateBallCommentary,
    appendChatMessage,
    setNotifications,
    prependNotification,
    setConnectionState,
    triggerCatchUp,
    clearCatchUp,
    bumpLeaderboardVersion,
    bumpDataVersion,
    clearFlash,
  } = useMatchStore();

  useEffect(() => {
    setMatchId(matchId);
    hydrateFromCache(
      loadOfflineScoreboard(matchId),
      loadOfflineBalls(matchId),
      loadLastSeq(matchId)
    );

    apiFetch<ScoreboardDto>(`/api/matches/${encodeURIComponent(matchId)}/scoreboard`)
      .then((sb) => setScoreboard(sb))
      .catch(() => {});

    apiFetch<{ notifications: NotificationEventDto[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/notifications`
    )
      .then((res) => setNotifications(res.notifications || []))
      .catch(() => {});
  }, [matchId, setMatchId, hydrateFromCache, setScoreboard, setNotifications]);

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
      const url = `${WS_BASE_URL}?matchId=${encodeURIComponent(matchId)}&since=${since}`;

      setConnectionState(since > 0 ? "replaying" : "connecting");
      isReplayWindowRef.current = true;
      replayBufferRef.current = [];
      replayScoreboardRef.current = null;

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
              nonStriker: data.nonStriker,
              bowler: data.bowler,
              runs: data.runs,
              extras: data.extras,
              extraType: data.extraType,
              isLegal: data.isLegal,
              isWicket: data.isWicket,
              dismissalType: data.dismissalType,
              pitchX: data.pitchX,
              pitchY: data.pitchY,
              wagonAngle: data.wagonAngle,
              wagonDistance: data.wagonDistance,
              commentarySource: data.commentarySource,
              commentary: data.commentary,
              createdAt: data.createdAt,
            };
            if (isReplayWindowRef.current) {
              replayBufferRef.current.push(ball);
              if (data.scoreboard) replayScoreboardRef.current = data.scoreboard;
              return;
            }
            const inserted = upsertBall(ball, data.scoreboard);
            if (inserted) {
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

          if (data.type === "ball_undone") {
            removeUndoneBall(data.seq, data.scoreboard);
            return;
          }

          if (data.type === "scoreboard_update") {
            setScoreboard(data.scoreboard);
            bumpDataVersion();
            return;
          }

          if (data.type === "replay_complete") {
            isReplayWindowRef.current = false;
            const buffered = replayBufferRef.current;
            const sbSnap = replayScoreboardRef.current;
            replayBufferRef.current = [];
            replayScoreboardRef.current = null;
            const inserted = upsertBallsBatch(buffered, sbSnap);
            setConnectionState("live");
            if (inserted > 0 && since > 0) {
              triggerCatchUp(inserted);
              setTimeout(() => clearCatchUp(), 3800);
            }
            if (!useMatchStore.getState().scoreboard) {
              apiFetch<ScoreboardDto>(`/api/matches/${encodeURIComponent(matchId)}/scoreboard`)
                .then((sb) => setScoreboard(sb))
                .catch(() => {});
            }
            return;
          }

          if (data.type === "commentary_update") {
            updateBallCommentary(data.seq, data.commentary, data.source || "AI");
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

          if (data.type === "summary_ready") {
            bumpDataVersion();
            return;
          }

          if (data.type === "notification") {
            const notif = data.notification;
            prependNotification(notif);
            // Trigger native Notification API if user granted permission & not duplicate
            if (
              typeof window !== "undefined" &&
              "Notification" in window &&
              Notification.permission === "granted" &&
              !shownNotifsRef.current.has(notif.id)
            ) {
              shownNotifsRef.current.add(notif.id);
              try {
                new Notification(notif.title, {
                  body: notif.body,
                  icon: "/icons/icon-192.svg",
                  tag: notif.id,
                });
              } catch {
                // fallback silently
              }
            }
            return;
          }
        } catch {
          // ignore malformed frames
        }
      };

      socket.onerror = () => setConnectionState("error");

      socket.onclose = () => {
        if (heartbeatRef.current) {
          clearInterval(heartbeatRef.current);
          heartbeatRef.current = null;
        }
        if (!disposed) scheduleReconnect();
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
    upsertBallsBatch,
    removeUndoneBall,
    updateBallCommentary,
    appendChatMessage,
    prependNotification,
    setConnectionState,
    triggerCatchUp,
    clearCatchUp,
    bumpLeaderboardVersion,
    bumpDataVersion,
    clearFlash,
    setScoreboard,
    triggerBoundary,
    triggerWicket,
  ]);
}
