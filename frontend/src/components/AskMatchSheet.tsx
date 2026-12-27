"use client";

import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Mic, MicOff, Send, Sparkles, Volume2, VolumeX, X } from "lucide-react";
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
  "Summarize the last five overs",
  "Which team is currently ahead?",
  "How many runs are needed to win?",
];

export function AskMatchSheet({ open, onClose }: AskMatchSheetProps) {
  const matchId = useMatchStore((s) => s.matchId);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakEnabled, setSpeakEnabled] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [avatarOk, setAvatarOk] = useState(true);
  const [history, setHistory] = useState<QaItem[]>([
    {
      id: 0,
      role: "ai",
      text: "Ask me anything about this live match using text or your microphone! Every answer is strictly grounded in verified PostgreSQL match records.",
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setVoiceSupported(Boolean(SR));
    }
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 120);
    }
  }, [history.length, open]);

  const speak = (text: string) => {
    if (!speakEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.03;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore synthesis failure
    }
  };

  const ask = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setQuestion("");
    const userMsgId = Date.now();
    const turns = history.slice(-6).map((h) => ({ role: h.role, text: h.text }));
    setHistory((prev) => [...prev, { id: userMsgId, role: "user", text: trimmed }]);
    setLoading(true);
    try {
      const res = await apiFetch<{ answer: string }>(
        `/api/matches/${encodeURIComponent(matchId)}/ask`,
        {
          method: "POST",
          body: JSON.stringify({ question: trimmed, history: turns }),
        }
      );
      setHistory((prev) => [...prev, { id: userMsgId + 1, role: "ai", text: res.answer }]);
      speak(res.answer);
    } catch (err) {
      setHistory((prev) => [
        ...prev,
        {
          id: userMsgId + 1,
          role: "ai",
          text: err instanceof ApiError ? err.message : "Could not reach Ask the Match right now.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = () => {
    if (!voiceSupported) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setQuestion(transcript);
        ask(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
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
            className="glass-card-mint flex h-[84vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl md:h-[620px] md:rounded-3xl"
          >
            <div className="flex justify-center pt-2.5 md:hidden">
              <div className="h-1 w-10 rounded-full bg-mint/40" />
            </div>

            <div className="flex items-center justify-between border-b border-mint/25 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="relative h-9 w-9 overflow-hidden rounded-xl border border-mint/50 bg-stadium-bg">
                  {avatarOk ? (
                    <img
                      src="/images/krikbuzz-ai.jpg"
                      alt="Krikbuzz AI"
                      onError={() => setAvatarOk(false)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-mint">
                      <Sparkles className="h-4 w-4" />
                    </div>
                  )}
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold tracking-wide text-cricket-text">
                    Krikbuzz AI — Ask the Match
                  </h2>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-mint">
                    Grounded AI + Voice Assistant
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSpeakEnabled((v) => !v)}
                  title={speakEnabled ? "Mute AI voice reply" : "Read AI answers aloud"}
                  className={`rounded-lg p-1.5 transition ${
                    speakEnabled
                      ? "bg-gold/25 text-gold"
                      : "text-cricket-muted hover:bg-white/10"
                  }`}
                >
                  {speakEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
                <button
                  onClick={onClose}
                  aria-label="Close Ask AI"
                  className="rounded-lg p-1.5 text-cricket-muted hover:bg-white/10 hover:text-cricket-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto border-b border-mint/20 px-4 py-2.5 no-scrollbar">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  disabled={loading}
                  className="shrink-0 rounded-full border border-mint/35 bg-mint/15 px-3 py-1 text-[11px] font-medium text-cricket-text transition hover:border-mint hover:text-mint disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {history.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start gap-2.5 ${item.role === "user" ? "flex-row-reverse" : ""}`}
                >
                  {item.role === "ai" && (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-mint/40 bg-mint/15 text-mint">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      item.role === "user"
                        ? "bg-gold text-stadium-bg font-medium shadow-gold-glow"
                        : "border border-mint/30 bg-stadium-bg/85 text-cricket-text"
                    }`}
                  >
                    {item.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-xs text-mint">
                  <Sparkles className="h-3.5 w-3.5 animate-spin" />
                  Verifying match stats...
                </div>
              )}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(question);
              }}
              className="flex items-center gap-2 border-t border-mint/25 bg-stadium-bg/85 p-3.5"
            >
              {voiceSupported && (
                <button
                  type="button"
                  onClick={toggleVoice}
                  title={listening ? "Stop listening" : "Ask by voice"}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                    listening
                      ? "border-cricket-error bg-cricket-error/25 text-cricket-error animate-pulse"
                      : "border-mint/40 bg-mint/15 text-mint hover:bg-mint/25"
                  }`}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
              )}
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={listening ? "Listening..." : "Ask about top scorer, last 5 overs, target..."}
                className="flex-1 rounded-xl border border-stadium-border bg-stadium-secondary px-3.5 py-2.5 text-xs text-cricket-text outline-none transition placeholder:text-cricket-muted/70 focus:border-mint"
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold text-stadium-bg transition hover:brightness-110 disabled:opacity-50 shadow-gold-glow"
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
