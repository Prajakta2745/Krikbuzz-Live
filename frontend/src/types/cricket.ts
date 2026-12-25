export type UserRole = "FAN" | "ADMIN";

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: UserDto;
}

export interface ScoreboardDto {
  matchId: string;
  title: string;
  teamA: string;
  teamB: string;
  battingTeam: string;
  bowlingTeam: string;
  status: "LIVE" | "INNINGS_BREAK" | "COMPLETED" | "UPCOMING";
  currentInnings: number;
  currentScore: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  target: number | null;
  firstInningsScore: number | null;
  runsNeeded: number | null;
  ballsRemaining: number | null;
  requiredRunRate: number | null;
  maxOvers: number;
  upcomingOver: number;
  latestSeq: number;
  lastCommentary: string;
}

export interface MatchSummaryDto {
  id: string;
  title: string;
  teamA: string;
  teamB: string;
  status: string;
  currentInnings: number;
  currentScore: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  target: number | null;
  maxOvers: number;
  createdAt: string;
}

export interface BallDto {
  id?: string;
  matchId?: string;
  seq: number;
  innings: number;
  over: number;
  ball: number;
  batsman: string;
  bowler: string;
  runs: number;
  extras: number;
  extraType: string | null;
  isLegal: boolean;
  isWicket: boolean;
  dismissalType: string | null;
  commentary: string;
  createdAt: string;
}

export type PredictionBucket = "0-5" | "6-10" | "11+";

export interface PredictionResponse {
  id: string;
  userId: string;
  matchId: string;
  innings: number;
  over: number;
  bucket: PredictionBucket;
  points: number | null;
  status: "PENDING" | "EXACT" | "ADJACENT" | "MISS";
  createdAt: string;
}

export interface LeaderboardEntryDto {
  rank: number;
  userId: string;
  userName: string;
  totalPoints: number;
  totalPredictions: number;
  exactHits: number;
  adjacentHits: number;
}

export interface ChatMessageDto {
  id: string;
  matchId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  text: string;
  createdAt: string;
}

export interface WsBallEvent {
  type: "ball";
  seq: number;
  innings: number;
  over: number;
  ball: number;
  batsman: string;
  bowler: string;
  runs: number;
  extras: number;
  extraType: string | null;
  isLegal: boolean;
  isWicket: boolean;
  dismissalType: string | null;
  commentary: string;
  scoreboard: ScoreboardDto | null;
  createdAt: string;
}

export interface WsReplayCompleteEvent {
  type: "replay_complete";
  matchId: string;
  lastSeq: number;
  replayedCount: number;
}

export interface WsCommentaryUpdateEvent {
  type: "commentary_update";
  matchId: string;
  seq: number;
  commentary: string;
}

export interface WsChatEvent {
  type: "chat";
  matchId: string;
  message: ChatMessageDto;
}

export interface WsLeaderboardUpdatedEvent {
  type: "leaderboard_updated";
  matchId: string;
  innings: number;
  over: number;
}

export type WsEvent =
  | WsBallEvent
  | WsReplayCompleteEvent
  | WsCommentaryUpdateEvent
  | WsChatEvent
  | WsLeaderboardUpdatedEvent
  | { type: "pong" };

export type NavTab = "live" | "predict" | "chat" | "ai" | "leaderboard";
