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
  currentStriker?: string | null;
  currentNonStriker?: string | null;
  currentBowler?: string | null;
  seriesName?: string | null;
  venue?: string | null;
  resultText?: string | null;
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
  seriesName?: string | null;
  venue?: string | null;
  matchDate?: string | null;
  resultText?: string | null;
  createdAt: string;
}

export interface SeriesDto {
  name: string;
  totalMatches: number;
  liveCount: number;
  upcomingCount: number;
  completedCount: number;
  matches: MatchSummaryDto[];
}

export interface BallDto {
  id?: string;
  matchId?: string;
  seq: number;
  innings: number;
  over: number;
  ball: number;
  batsman: string;
  nonStriker?: string | null;
  bowler: string;
  runs: number;
  extras: number;
  extraType: string | null;
  isLegal: boolean;
  isWicket: boolean;
  dismissalType: string | null;
  pitchX?: number | null;
  pitchY?: number | null;
  wagonAngle?: number | null;
  wagonDistance?: number | null;
  commentarySource?: string;
  commentary: string;
  createdAt: string;
}

export interface BatterLineDto {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  out: boolean;
  dismissal: string;
  onStrike: boolean;
}

export interface BowlerLineDto {
  name: string;
  overs: string;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
}

export interface InningsScorecardDto {
  innings: number;
  battingTeam: string;
  bowlingTeam: string;
  score: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  extrasTotal: number;
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  batting: BatterLineDto[];
  bowling: BowlerLineDto[];
  currentPartnership: {
    batterOne: string | null;
    batterTwo: string | null;
    runs: number;
    balls: number;
  };
  fallOfWickets: {
    wicketNumber: number;
    batsman: string;
    scoreAtFall: number;
    overBall: string;
  }[];
  previousOvers: {
    overNumber: number;
    bowler: string;
    runs: number;
    wickets: number;
    balls: string[];
  }[];
}

export interface ScorecardDto {
  matchId: string;
  currentInnings: number;
  innings: InningsScorecardDto[];
}

export interface OverPointDto {
  overNumber: number;
  runs: number;
  cumulativeRuns: number;
  wickets: number;
  runRate: number;
}

export interface ShotPointDto {
  seq: number;
  innings: number;
  runs: number;
  isWicket: boolean;
  batsman: string;
  bowler?: string;
  overBall?: string;
  pitchX: number | null;
  pitchY: number | null;
  wagonAngle: number | null;
  wagonDistance: number | null;
  zone?: string | null;
}

export interface BallProgressDto {
  seq: number;
  overBall: string;
  cumulativeRuns: number;
  runsOnBall: number;
  isWicket: boolean;
  batsman: string;
}

export interface MatchAnalyticsDto {
  matchId: string;
  trackingSource: string;
  playerOfTheMatch: {
    name: string;
    summary: string;
    impactScore: number;
  } | null;
  winProbability: {
    teamA: string;
    teamB: string;
    teamAPercent: number;
    teamBPercent: number;
    basis: string;
  };
  inningsOneOvers: OverPointDto[];
  inningsTwoOvers: OverPointDto[];
  inningsOneProgress: BallProgressDto[];
  inningsTwoProgress: BallProgressDto[];
  highestOver: { innings: number; overNumber: number; runs: number; wickets: number } | null;
  lowestOver: { innings: number; overNumber: number; runs: number; wickets: number } | null;
  phaseStats: { phase: string; oversRange: string; runs: number; wickets: number; runRate: number }[];
  averageRunRate: number;
  totalBoundaries: number;
  totalSixes: number;
  totalExtras: number;
  wicketTimeline: {
    seq: number;
    innings: number;
    overBall: string;
    batsman: string;
    bowler: string;
    dismissalType: string;
    scoreAtFall: number;
  }[];
  upcomingPredictionDistribution: {
    innings: number;
    over: number;
    totalVotes: number;
    countLow: number;
    countMedium: number;
    countHigh: number;
    percentLow: number;
    percentMedium: number;
    percentHigh: number;
  };
  shotPoints: ShotPointDto[];
  pitchAnalysis: { length: string; balls: number; runs: number; wickets: number; boundaries: number }[];
  fieldZones: { zone: string; shots: number; runs: number; fours: number; sixes: number }[];
}

export interface MatchInsightsDto {
  matchId: string;
  provider: string;
  calculatedStats: Record<string, string | number | null>;
  aiInterpretations: {
    category: string;
    title: string;
    detail: string;
  }[];
}

export interface AiSummaryDto {
  id: string;
  matchId: string;
  innings: number;
  summaryType: string;
  provider: string;
  headline: string;
  highlights: string[];
  bestBatter: string;
  bestBowler: string;
  keyPartnership: string;
  turningPoint: string;
  summary: string;
  finalResult: string | null;
  createdAt: string;
}

export type PredictionBucket = "0-5" | "6-10" | "11+";

export interface PredictionResponse {
  id: string;
  userId: string;
  matchId: string;
  matchTitle?: string;
  innings: number;
  over: number;
  bucket: PredictionBucket;
  actualRuns: number | null;
  points: number | null;
  status: "PENDING" | "CORRECT" | "ADJACENT" | "MISSED" | "EXACT" | "MISS";
  resultMessage: string | null;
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
  missedPredictions: number;
  accuracy: number;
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

export interface NotificationEventDto {
  id: string;
  matchId: string;
  eventType: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface RosterDto {
  battingTeam: string;
  bowlingTeam: string;
  batters: string[];
  bowlers: string[];
}

export interface AuditLogDto {
  id: string;
  matchId: string;
  ballSeq: number | null;
  actorName: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface WsBallEvent {
  type: "ball";
  seq: number;
  innings: number;
  over: number;
  ball: number;
  batsman: string;
  nonStriker?: string | null;
  bowler: string;
  runs: number;
  extras: number;
  extraType: string | null;
  isLegal: boolean;
  isWicket: boolean;
  dismissalType: string | null;
  pitchX?: number | null;
  pitchY?: number | null;
  wagonAngle?: number | null;
  wagonDistance?: number | null;
  commentarySource?: string;
  commentary: string;
  scoreboard: ScoreboardDto | null;
  createdAt: string;
}

export type WsEvent =
  | WsBallEvent
  | { type: "replay_complete"; matchId: string; lastSeq: number; replayedCount: number }
  | { type: "commentary_update"; matchId: string; seq: number; commentary: string; source?: string }
  | { type: "ball_undone"; matchId: string; seq: number; scoreboard: ScoreboardDto }
  | { type: "scoreboard_update"; matchId: string; scoreboard: ScoreboardDto }
  | { type: "chat"; matchId: string; message: ChatMessageDto }
  | { type: "leaderboard_updated"; matchId: string; innings: number; over: number }
  | { type: "notification"; matchId: string; notification: NotificationEventDto }
  | { type: "summary_ready"; matchId: string; innings: number; summaryType: string }
  | { type: "pong" };

export type AppSection =
  | "live"
  | "home"
  | "fixtures"
  | "series"
  | "scorecard"
  | "predict"
  | "leaderboard"
  | "chat"
  | "ai"
  | "stats"
  | "profile";

export type NavTab = "live" | "predict" | "chat" | "ai" | "leaderboard";
