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
  if (ball.extraType === "BYE") return { label: `${ball.extras}B`, tone: "extra" };
  if (ball.extraType === "LEG_BYE") return { label: `${ball.extras}LB`, tone: "extra" };
  if (ball.runs === 6) return { label: "6", tone: "six" };
  if (ball.runs === 4) return { label: "4", tone: "four" };
  if (ball.runs === 0 && ball.extras === 0) return { label: "•", tone: "dot" };
  return { label: String(ball.runs + ball.extras), tone: "run" };
}

export function getTeamColor(code: string): string {
  const c = (code || "").toUpperCase();
  if (c === "IND") return "from-blue-600 to-sky-500";
  if (c === "AUS") return "from-amber-400 to-yellow-600";
  if (c === "ENG") return "from-rose-500 to-blue-700";
  if (c === "SA") return "from-emerald-500 to-teal-700";
  if (c === "NZ") return "from-slate-600 to-slate-800";
  if (c === "PAK") return "from-green-600 to-emerald-800";
  return "from-gold to-amber-600";
}

export function getTeamFlag(code: string): string {
  const c = (code || "").toUpperCase();
  if (c === "IND") return "🇮🇳";
  if (c === "AUS") return "🇦🇺";
  if (c === "ENG") return "🏴";
  if (c === "SA") return "🇿🇦";
  if (c === "NZ") return "🇳🇿";
  if (c === "PAK") return "🇵🇰";
  return "🏏";
}

export function getTeamFullName(code: string): string {
  const c = (code || "").toUpperCase();
  if (c === "IND") return "India";
  if (c === "AUS") return "Australia";
  if (c === "ENG") return "England";
  if (c === "SA") return "South Africa";
  if (c === "NZ") return "New Zealand";
  if (c === "PAK") return "Pakistan";
  return code;
}

export function initials(name: string): string {
  const parts = (name || "F").trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
