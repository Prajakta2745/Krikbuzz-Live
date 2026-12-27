"use client";

import { useState, useEffect, useRef } from "react";
import { Bell, BellRing, Check, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useMatchStore } from "@/store/useMatchStore";
import { formatTime } from "@/lib/utils";

export function NotificationBell() {
  const matchId = useMatchStore((s) => s.matchId);
  const notifications = useMatchStore((s) => s.notifications);
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState<string>("default");
  const [subscribed, setSubscribed] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
      setSubscribed(
        Notification.permission === "granted" &&
          window.localStorage.getItem("krikbuzz_push_enabled") === "1"
      );
    }
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const toggleSubscription = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;

    if (subscribed) {
      const endpoint = window.localStorage.getItem("krikbuzz_push_endpoint") || `web:${matchId}`;
      await apiFetch("/api/notifications/unsubscribe", {
        method: "POST",
        body: JSON.stringify({ endpoint }),
      }).catch(() => {});
      window.localStorage.removeItem("krikbuzz_push_enabled");
      setSubscribed(false);
      return;
    }

    let perm = Notification.permission;
    if (perm === "default") {
      perm = await Notification.requestPermission();
      setPermission(perm);
    }
    if (perm !== "granted") return;

    let endpoint = window.localStorage.getItem("krikbuzz_push_endpoint");
    if (!endpoint) {
      endpoint = `web:${matchId}:${crypto.randomUUID()}`;
      window.localStorage.setItem("krikbuzz_push_endpoint", endpoint);
    }

    let p256dh: string | undefined;
    let authKey: string | undefined;
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const existing = await reg.pushManager.getSubscription();
        if (existing) {
          endpoint = existing.endpoint;
          const json = existing.toJSON();
          p256dh = json.keys?.p256dh;
          authKey = json.keys?.auth;
        }
      }
    } catch {
      // fallback endpoint already prepared
    }

    await apiFetch("/api/notifications/subscribe", {
      method: "POST",
      body: JSON.stringify({ matchId, endpoint, p256dh, authKey }),
    }).catch(() => {});

    window.localStorage.setItem("krikbuzz_push_enabled", "1");
    setSubscribed(true);
  };

  return (
    <div className="relative" ref={popRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Match notifications"
        className="relative rounded-xl border border-stadium-border bg-stadium-secondary p-2 text-cricket-text transition hover:border-gold/50 hover:text-gold"
      >
        {subscribed ? (
          <BellRing className="h-4 w-4 text-gold" />
        ) : (
          <Bell className="h-4 w-4" />
        )}
        {notifications.length > 0 && (
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-cricket-error ring-2 ring-stadium-bg" />
        )}
      </button>

      {open && (
        <div className="glass-card absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-2xl border border-stadium-border shadow-2xl">
          <div className="flex items-center justify-between border-b border-stadium-border px-4 py-3">
            <div>
              <h3 className="font-display text-base font-bold text-cricket-text">Match Alerts</h3>
              <p className="text-[10px] text-cricket-muted">Wickets, innings breaks &amp; results</p>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close notifications" className="rounded p-1 text-cricket-muted hover:text-cricket-text">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="border-b border-stadium-border bg-stadium-bg/60 px-4 py-2.5">
            <button
              onClick={toggleSubscription}
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition ${
                subscribed
                  ? "border border-cricket-success/45 bg-cricket-success/15 text-cricket-success"
                  : "bg-gold text-stadium-bg hover:brightness-110"
              }`}
            >
              {subscribed ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Wicket Push Alerts Enabled
                </>
              ) : permission === "denied" ? (
                "Notifications Blocked in Browser"
              ) : (
                <>
                  <BellRing className="h-3.5 w-3.5" />
                  Enable Wicket Push Alerts
                </>
              )}
            </button>
          </div>

          <div className="max-h-72 space-y-1.5 overflow-y-auto p-3">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-cricket-muted">
                No match alerts yet. Wickets and innings events will appear here.
              </p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-2.5 text-xs ${
                    n.eventType === "WICKET"
                      ? "border-cricket-error/45 bg-cricket-error/15"
                      : "border-stadium-border bg-stadium-bg/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-cricket-text">{n.title}</span>
                    <span className="text-[10px] text-cricket-muted">{formatTime(n.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-cricket-muted">{n.body}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
