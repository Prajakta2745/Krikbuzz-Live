import { BallDto } from "@/types/cricket";

export function formatOverBall(overNumber: number, ballNumber: number): string {
  const completed = Math.max(0, overNumber - 1);
  return `${completed}.${ballNumber}`;
}

export function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function getBallBadge(ball: BallDto): {
  label: string;
  tone: "wicket" | "six" | "four" | "extra" | "run" | "dot";
} {
  if (ball.isWicket) return { label: "W", tone: "wicket" };
  if (ball.extraType === "WIDE") return { label: "WD", tone: "extra" };
  if (ball.extraType === "NO_BALL") return { label: "NB", tone: "extra" };
  if (ball.runs === 6) return { label: "6", tone: "six" };
  if (ball.runs === 4) return { label: "4", tone: "four" };
  if (ball.runs === 0 && ball.extras === 0) return { label: "•", tone: "dot" };
  return { label: String(ball.runs + ball.extras), tone: "run" };
}

export function getTeamColor(code: string): string {
  const c = code.toUpperCase();
  if (c === "IND") return "from-sky-500 to-indigo-600";
  if (c === "AUS") return "from-amber-400 to-yellow-600";
  if (c === "ENG") return "from-rose-500 to-blue-700";
  return "from-neon-green to-emerald-700";
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
