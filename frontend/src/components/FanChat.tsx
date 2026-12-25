"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertTriangle, MessageSquare, Send, Shield } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { useMatchStore } from "@/store/useMatchStore";
import { ChatMessageDto } from "@/types/cricket";
import { formatTime, initials } from "@/lib/utils";

export function FanChat() {
  const matchId = useMatchStore((s) => s.matchId);
  const chatMessages = useMatchStore((s) => s.chatMessages);
  const setChatMessages = useMatchStore((s) => s.setChatMessages);
  const appendChatMessage = useMatchStore((s) => s.appendChatMessage);
  const { user, openAuthModal } = useAuthStore();

  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const { isLoading } = useQuery({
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
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to send message");
      }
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

  return (
    <section className="glass-card flex h-[430px] flex-col overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between border-b border-stadium-border/70 px-4 py-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-wide text-white">
          <MessageSquare className="h-4 w-4 text-neon-green" />
          Live Fan Chat
        </h2>
        <span className="inline-flex items-center gap-1 rounded-full border border-neon-purple/40 bg-neon-purple/15 px-2 py-0.5 text-[10px] font-semibold text-purple-200">
          <Shield className="h-3 w-3 text-neon-purple" />
          AI Moderated
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
        {isLoading ? (
          <div className="space-y-3 py-6">
            <div className="h-10 w-3/4 animate-pulse rounded-xl bg-slate-700/60" />
            <div className="ml-auto h-10 w-2/3 animate-pulse rounded-xl bg-slate-700/60" />
            <div className="h-10 w-1/2 animate-pulse rounded-xl bg-slate-700/60" />
          </div>
        ) : chatMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <MessageSquare className="mb-2 h-8 w-8 text-slate-600" />
            <p className="text-xs font-semibold text-slate-300">
              Quiet stadium so far!
            </p>
            <p className="mt-1 text-[11px] text-neon-muted">
              Start the chant — AI moderation keeps it clean (5 msgs / 10s).
            </p>
          </div>
        ) : (
          chatMessages.map((m) => {
            const mine = user?.id === m.userId;
            return (
              <div
                key={m.id}
                className={`flex items-start gap-2 ${mine ? "flex-row-reverse" : ""}`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    m.userRole === "ADMIN"
                      ? "bg-neon-purple/30 text-purple-200 border border-neon-purple/50"
                      : "bg-slate-700 text-slate-200"
                  }`}
                >
                  {initials(m.userName)}
                </div>
                <div
                  className={`max-w-[78%] rounded-2xl px-3 py-2 text-xs ${
                    mine
                      ? "bg-neon-green/20 border border-neon-green/35 text-emerald-50"
                      : "bg-stadium-bg/85 border border-stadium-border/70 text-slate-100"
                  }`}
                >
                  <div className="mb-0.5 flex items-center gap-2 text-[10px]">
                    <span className="font-bold text-slate-200">{m.userName}</span>
                    {m.userRole === "ADMIN" && (
                      <span className="rounded bg-neon-purple/30 px-1 py-0 text-[9px] font-bold text-purple-200">
                        ADMIN
                      </span>
                    )}
                    <span className="text-slate-500">{formatTime(m.createdAt)}</span>
                  </div>
                  <p className="leading-relaxed break-words">{m.text}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Error banner (422 Moderation / 429 Rate limit) */}
      {error && (
        <div className="mx-3 mb-2 flex items-center gap-2 rounded-xl border border-neon-red/40 bg-neon-red/15 px-3 py-2 text-[11px] font-medium text-red-200">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-neon-red" />
          <span>{error}</span>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-stadium-border/70 bg-stadium-secondary/60 p-3"
      >
        <input
          type="text"
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={user ? "Cheer for your team..." : "Sign in to join fan chat..."}
          className="flex-1 rounded-xl border border-stadium-border bg-stadium-bg px-3.5 py-2 text-xs text-white outline-none transition placeholder:text-slate-500 focus:border-neon-green"
        />
        <button
          type="submit"
          disabled={sendMutation.isPending}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neon-green text-slate-950 transition hover:brightness-110 disabled:opacity-50"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
