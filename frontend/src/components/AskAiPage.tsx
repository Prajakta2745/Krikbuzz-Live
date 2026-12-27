"use client";

import { useState, useRef, useEffect } from "react";
import { Bot, CheckCircle2, Mic, MicOff, Send, Sparkles, Volume2, VolumeX } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useMatchStore } from "@/store/useMatchStore";

interface QaItem {
  id: number;
  role: "user" | "ai";
  text: string;
}

const SUGGESTIONS = [
  "Who is the top scorer?",
  "What is the current run rate?",
  "How many wickets have fallen?",
  "Who is the current bowler?",
  "What happened in the previous over?",
  "Summarize the last five overs",
  "Which team is currently ahead?",
  "How many runs are needed to win?",
];

export function AskAiPage() {
  const matchId = useMatchStore((s) => s.matchId);
  const scoreboard = useMatchStore((s) => s.scoreboard);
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
      text: "Welcome! I am Krikbuzz AI — your intelligent cricket companion. Ask me anything about this live match using text or voice. Every number I share is fetched directly from live match records.",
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
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history.length, loading]);

  const speak = (text: string) => {
    if (!speakEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.03;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore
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
          text: err instanceof ApiError ? err.message : "Could not reach Krikbuzz AI right now.",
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
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Main Conversational Panel */}
      <div className="glass-card-mint flex h-[620px] flex-col overflow-hidden rounded-3xl lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-mint/25 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-mint/50 bg-stadium-bg">
              {avatarOk ? (
                <img
                  src="/images/krikbuzz-ai.jpg"
                  alt="Krikbuzz AI"
                  onError={() => setAvatarOk(false)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-mint">
                  <Bot className="h-5 w-5" />
                </div>
              )}
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-cricket-text">
                Krikbuzz AI — Your Intelligent Cricket Companion
              </h2>
              <p className="flex items-center gap-1 text-[11px] font-medium text-cricket-success">
                <CheckCircle2 className="h-3 w-3" />
                Based on live match data ({scoreboard ? `${scoreboard.battingTeam} ${scoreboard.currentScore}/${scoreboard.wickets}` : matchId})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSpeakEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              speakEnabled
                ? "border-gold/50 bg-gold/15 text-gold"
                : "border-stadium-border bg-stadium-bg/70 text-cricket-muted hover:text-cricket-text"
            }`}
          >
            {speakEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {speakEnabled ? "Voice On" : "Read Aloud"}
          </button>
        </div>

        {/* Conversation */}
        <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
          {history.map((item) => (
            <div
              key={item.id}
              className={`flex items-start gap-2.5 ${item.role === "user" ? "flex-row-reverse" : ""}`}
            >
              {item.role === "ai" && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-mint/45 bg-mint/15 text-mint">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed sm:text-sm ${
                  item.role === "user"
                    ? "bg-gold text-stadium-bg font-medium shadow-gold-glow"
                    : "border border-mint/30 bg-stadium-bg/85 text-cricket-text"
                }`}
              >
                {item.text}
                {item.role === "ai" && item.id > 0 && (
                  <div className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-cricket-success">
                    <CheckCircle2 className="h-3 w-3" /> Grounded in verified database stats
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-mint">
              <Sparkles className="h-4 w-4 animate-spin" />
              Fetching verified facts from PostgreSQL...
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
          className="flex items-center gap-2 border-t border-mint/25 bg-stadium-bg/80 p-4"
        >
          {voiceSupported && (
            <button
              type="button"
              onClick={toggleVoice}
              title={listening ? "Stop listening" : "Speak your question"}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                listening
                  ? "border-cricket-error bg-cricket-error/20 text-cricket-error animate-pulse"
                  : "border-mint/45 bg-mint/15 text-mint hover:bg-mint/25"
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
          )}
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={listening ? "Listening to your question..." : "Ask anything about this match..."}
            className="flex-1 rounded-xl border border-stadium-border bg-stadium-secondary px-4 py-2.5 text-sm text-cricket-text outline-none placeholder:text-cricket-muted/70 focus:border-mint"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold text-stadium-bg transition hover:brightness-110 disabled:opacity-50 shadow-gold-glow"
            aria-label="Send question"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Right Sidebar: Suggested Prompts & Grounding Rules */}
      <aside className="space-y-4 lg:col-span-4">
        <div className="glass-card rounded-2xl p-5">
          <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-cricket-text">
            <Sparkles className="h-4 w-4 text-gold" />
            Suggested Questions
          </h3>
          <div className="space-y-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => ask(s)}
                disabled={loading}
                className="w-full rounded-xl border border-stadium-border bg-stadium-bg/70 px-3.5 py-2.5 text-left text-xs font-medium text-cricket-text transition hover:border-mint/50 hover:text-mint disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 text-xs space-y-2">
          <h3 className="font-display text-base font-bold text-cricket-text">Zero-Hallucination Guarantee</h3>
          <p className="leading-relaxed text-cricket-muted">
            Krikbuzz AI never guesses or uses training memory for match numbers. It retrieves
            live PostgreSQL ball data first, then answers strictly from those facts.
          </p>
        </div>
      </aside>
    </section>
  );
}
