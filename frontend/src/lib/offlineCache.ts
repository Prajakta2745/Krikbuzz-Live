import { BallDto, ScoreboardDto } from "@/types/cricket";

const scoreboardKey = (matchId: string) => `krikbuzz_scoreboard_${matchId}`;
const ballsKey = (matchId: string) => `krikbuzz_balls_${matchId}`;
const seqKey = (matchId: string) => `krikbuzz_last_seq_${matchId}`;

export function saveOfflineScoreboard(matchId: string, scoreboard: ScoreboardDto) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(scoreboardKey(matchId), JSON.stringify(scoreboard));
  } catch {
    // ignore storage quota errors
  }
}

export function loadOfflineScoreboard(matchId: string): ScoreboardDto | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(scoreboardKey(matchId));
    return raw ? (JSON.parse(raw) as ScoreboardDto) : null;
  } catch {
    return null;
  }
}

export function saveOfflineBalls(matchId: string, balls: BallDto[]) {
  if (typeof window === "undefined") return;
  try {
    const trimmed = balls.slice(0, 60);
    window.localStorage.setItem(ballsKey(matchId), JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
}

export function loadOfflineBalls(matchId: string): BallDto[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ballsKey(matchId));
    return raw ? (JSON.parse(raw) as BallDto[]) : [];
  } catch {
    return [];
  }
}

export function saveLastSeq(matchId: string, seq: number) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(seqKey(matchId), String(seq));
  } catch {
    // ignore
  }
}

export function loadLastSeq(matchId: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(seqKey(matchId));
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}
