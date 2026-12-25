"use client";

import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useMatchStore } from "@/store/useMatchStore";

interface AskMatchSheetProps {
  open: boolean;
  onClose: () => void;
}

interface QaItem {
  id: number;
  role: "user" | "ai";
  text: string;
}

const SUGGESTIONS = [
  "Who is the top scorer?",
  "How many wickets have fallen?",
  "What is the current run rate?",
  "Who is bowling?",
  "How many runs were scored in the last over?",
  "How many runs are needed to win?",
];

export function AskMatchSheet({ open, onClose }: AskMatchSheetProps) {
  const matchId = useMatchStore((s) => s.matchId);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<QaItem[]>([
    {
      id: 0,
      role: "ai",
      text: "Ask me anything about this live match! Every answer is strictly grounded in real PostgreSQL ball-by-ball records.",
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 120);
    }
  }, [history.length, open]);

  const ask = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setQuestion("");
    const userMsgId = Date.now();
    setHistory((prev) => [...prev, { id: userMsgId, role: "user", text: trimmed }]);
    setLoading(true);
    try {
      const res = await apiFetch<{ answer: string }>(
        `/api/matches/${encodeURIComponent(matchId)}/ask`,
        {
          method: "POST",
          body: JSON.stringify({ question: trimmed }),
        }
      );
      setHistory((prev) => [
        ...prev,
        { id: userMsgId + 1, role: "ai", text: res.answer },
      ]);
    } catch (err) {
      setHistory((prev) => [
        ...prev,
        {
          id: userMsgId + 1,
          role: "ai",
          text:
            err instanceof ApiError
              ? err.message
              : "Could not reach the match assistant right now.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 backdrop-blur-sm md:items-center md:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.4 }}
            transition={{ type: "spring", stiffness: 310, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-card-purple flex h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl md:h-[600px] md:rounded-3xl"
          >
            {/* Mobile Drag Handle */}
            <div className="flex justify-center pt-2.5 md:hidden">
              <div className="h-1 w-10 rounded-full bg-purple-300/40" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between border-b border-neon-purple/30 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neon-purple/25 border border-neon-purple/50 shadow-neon-purple">
                  <Sparkles className="h-4 w-4 text-neon-purple" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold tracking-wide text-white">
                    Ask the Match
                  </h2>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-purple-300">
                    Grounded AI Match Analyst
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Close Ask AI"
                className="rounded-lg p-1.5 text-purple-200 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Suggestions */}
            <div className="flex gap-1.5 overflow-x-auto border-b border-neon-purple/20 px-4 py-2.5 no-scrollbar">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  disabled={loading}
                  className="shrink-0 rounded-full border border-neon-purple/40 bg-neon-purple/15 px-3 py-1 text-[11px] font-medium text-purple-100 transition hover:bg-neon-purple/30 disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Conversation */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {history.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start gap-2.5 ${
                    item.role === "user" ? "flex-row-reverse" : ""
                  }`}
                >
                  {item.role === "ai" && (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neon-purple/30 text-purple-200">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      item.role === "user"
                        ? "bg-neon-purple text-white shadow-neon-purple"
                        : "border border-neon-purple/35 bg-stadium-bg/85 text-slate-100"
                    }`}
                  >
                    {item.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-xs text-purple-300">
                  <Sparkles className="h-3.5 w-3.5 animate-spin" />
                  Querying verified match stats...
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(question);
              }}
              className="flex items-center gap-2 border-t border-neon-purple/30 bg-stadium-bg/80 p-3.5"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about top scorer, run rate, last over..."
                className="flex-1 rounded-xl border border-neon-purple/40 bg-stadium-card px-3.5 py-2.5 text-xs text-white outline-none transition placeholder:text-slate-400 focus:border-neon-purple"
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neon-purple text-white transition hover:brightness-110 disabled:opacity-50 shadow-neon-purple"
                aria-label="Ask question"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
