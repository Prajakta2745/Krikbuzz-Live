"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertTriangle, MessageSquare, Send, Shield, Smile } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { useMatchStore } from "@/store/useMatchStore";
import { ChatMessageDto } from "@/types/cricket";
import { formatTime, initials } from "@/lib/utils";

const QUICK_EMOJIS = ["🔥", "🏏", "👏", "🙌", "💪", "⚡", "🎯", "🏆"];
const AVATAR_TONES = [
  "bg-gold/25 text-gold border-gold/45",
  "bg-mint/25 text-mint border-mint/45",
  "bg-sky-500/25 text-sky-200 border-sky-400/45",
  "bg-rose-500/25 text-rose-200 border-rose-400/45",
];

export function FanChat() {
  const matchId = useMatchStore((s) => s.matchId);
  const connectionState = useMatchStore((s) => s.connectionState);
  const chatMessages = useMatchStore((s) => s.chatMessages);
  const setChatMessages = useMatchStore((s) => s.setChatMessages);
  const appendChatMessage = useMatchStore((s) => s.appendChatMessage);
  const { user, openAuthModal } = useAuthStore();

  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const { isLoading, isError, error: loadError, refetch } = useQuery({
    queryKey: ["chat", matchId],
    queryFn: async () => {
      const data = await apiFetch<{ messages: ChatMessageDto[] }>(
        `/api/matches/${encodeURIComponent(matchId)}/chat`
      );
      setChatMessages(data.messages);
      return data.messages;
    },
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages.length]);

  const sendMutation = useMutation({
    mutationFn: (msg: string) =>
      apiFetch<ChatMessageDto>(
        `/api/matches/${encodeURIComponent(matchId)}/chat`,
        {
          method: "POST",
          body: JSON.stringify({ text: msg }),
        }
      ),
    onSuccess: (created) => {
      appendChatMessage(created);
      setText("");
      setError(null);
      setShowEmoji(false);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Failed to send message");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    setError(null);
    sendMutation.mutate(trimmed);
  };

  const avatarClass = (id: string, role: string) => {
    if (role === "ADMIN") return "bg-gold/30 text-gold border-gold/60";
    const idx = id.charCodeAt(0) % AVATAR_TONES.length;
    return AVATAR_TONES[idx];
  };

  return (
    <section className="glass-card flex h-[540px] flex-col overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stadium-border px-4 py-3">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="h-4 w-4 text-gold" />
          <h2 className="font-display text-lg font-bold tracking-wide text-cricket-text">
            Fan Chat — Live Stadium
          </h2>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
              connectionState === "live"
                ? "bg-cricket-success/15 text-cricket-success border border-cricket-success/40"
                : "bg-cricket-error/15 text-cricket-error border border-cricket-error/40"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {connectionState === "live" ? "Live" : "Syncing"}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-mint/40 bg-mint/15 px-2.5 py-0.5 text-[10px] font-semibold text-mint">
          <Shield className="h-3 w-3" />
          AI Moderated · 5/10s
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {isError && chatMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center space-y-2">
            <AlertTriangle className="h-7 w-7 text-cricket-error" />
            <p className="text-xs font-semibold text-cricket-error">Could not load chat messages</p>
            <p className="text-[11px] text-cricket-muted">
              {loadError instanceof Error ? loadError.message : "Backend unavailable"}
            </p>
            <button onClick={() => refetch()} className="rounded-lg bg-gold px-3.5 py-1.5 text-xs font-bold text-stadium-bg">
              Retry
            </button>
          </div>
        ) : isLoading ? (
          <div className="space-y-3 py-6">
            <div className="h-11 w-3/4 animate-pulse rounded-xl bg-stadium-bg/70" />
            <div className="ml-auto h-11 w-2/3 animate-pulse rounded-xl bg-stadium-bg/60" />
            <div className="h-11 w-1/2 animate-pulse rounded-xl bg-stadium-bg/50" />
          </div>
        ) : chatMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <MessageSquare className="mb-2 h-9 w-9 text-cricket-muted/60" />
            <p className="text-sm font-semibold text-cricket-text">The stands are quiet!</p>
            <p className="mt-1 text-xs text-cricket-muted">
              Drop the first chant — AI moderation keeps every room respectful.
            </p>
          </div>
        ) : (
          chatMessages.map((m) => {
            const mine = user?.id === m.userId;
            return (
              <div
                key={m.id}
                className={`flex items-start gap-2.5 ${mine ? "flex-row-reverse" : ""}`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${avatarClass(
                    m.userId,
                    m.userRole
                  )}`}
                >
                  {initials(m.userName)}
                </div>
                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs ${
                    mine
                      ? "border border-gold/40 bg-gold/20 text-cricket-text"
                      : "border border-stadium-border bg-stadium-bg/85 text-cricket-text"
                  }`}
                >
                  <div className="mb-0.5 flex items-center gap-2 text-[10px]">
                    <span className="font-bold text-cricket-text">{m.userName}</span>
                    {m.userRole === "ADMIN" && (
                      <span className="rounded bg-gold/25 px-1 py-0 text-[9px] font-bold text-gold">
                        ADMIN
                      </span>
                    )}
                    <span className="text-cricket-muted">{formatTime(m.createdAt)}</span>
                  </div>
                  <p className="leading-relaxed break-words">{m.text}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div className="mx-3 mb-2 flex items-center gap-2 rounded-xl border border-cricket-error/45 bg-cricket-error/15 px-3 py-2 text-[11px] font-medium text-rose-100">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-cricket-error" />
          <span>{error}</span>
        </div>
      )}

      {showEmoji && (
        <div className="flex gap-1.5 border-t border-stadium-border/60 bg-stadium-secondary px-3 py-2">
          {QUICK_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => setText((prev) => prev + em)}
              className="rounded-lg bg-stadium-card px-2 py-1 text-base hover:bg-stadium-elevated transition"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-stadium-border bg-stadium-secondary/80 p-3"
      >
        <button
          type="button"
          onClick={() => setShowEmoji((v) => !v)}
          aria-label="Toggle emoji picker"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stadium-border bg-stadium-bg text-cricket-muted hover:text-gold"
        >
          <Smile className="h-4 w-4" />
        </button>
        <input
          type="text"
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={user ? "Type a message for fellow fans..." : "Sign in to join fan chat..."}
          className="flex-1 rounded-xl border border-stadium-border bg-stadium-bg px-3.5 py-2 text-xs text-cricket-text outline-none transition placeholder:text-cricket-muted/70 focus:border-gold"
        />
        <button
          type="submit"
          disabled={sendMutation.isPending}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold text-stadium-bg transition hover:brightness-110 disabled:opacity-50"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
