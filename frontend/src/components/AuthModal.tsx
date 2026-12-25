"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Lock, Mail, ShieldCheck, User, X } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { AuthResponse } from "@/types/cricket";

export function AuthModal() {
  const { authModalOpen, authModalMode, closeAuthModal, setAuth, openAuthModal } =
    useAuthStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [authModalMode, authModalOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint =
        authModalMode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        authModalMode === "signup"
          ? { name, email, password }
          : { email, password };
      const data = await apiFetch<AuthResponse>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setAuth(data.token, data.user);
      setName("");
      setEmail("");
      setPassword("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role: "fan" | "admin") => {
    openAuthModal("login");
    if (role === "admin") {
      setEmail("admin@krikbuzz.live");
      setPassword("Admin@123");
    } else {
      setEmail("fan@krikbuzz.live");
      setPassword("Fan@123");
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={closeAuthModal}
        >
          <motion.div
            initial={{ scale: 0.95, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 16, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="glass-card relative w-full max-w-md rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={closeAuthModal}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-neon-muted hover:bg-slate-700/60 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-5">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-neon-green/30 bg-neon-green/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-neon-green">
                <ShieldCheck className="h-3.5 w-3.5" />
                JWT Secured
              </div>
              <h2 className="font-display text-2xl font-bold tracking-wide text-white">
                {authModalMode === "signup"
                  ? "Join Krikbuzz Live"
                  : "Welcome Back"}
              </h2>
              <p className="mt-1 text-xs text-neon-muted">
                {authModalMode === "signup"
                  ? "Predict overs, climb the leaderboard, and join live fan chat."
                  : "Sign in to submit predictions and chat in real time."}
              </p>
            </div>

            <div className="mb-4 flex rounded-xl border border-stadium-border bg-stadium-secondary p-1">
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                  authModalMode === "login"
                    ? "bg-stadium-card text-white shadow"
                    : "text-neon-muted hover:text-white"
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => openAuthModal("signup")}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                  authModalMode === "signup"
                    ? "bg-stadium-card text-white shadow"
                    : "text-neon-muted hover:text-white"
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {authModalMode === "signup" && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-neon-muted">
                    Display Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Virat Fan"
                      className="w-full rounded-xl border border-stadium-border bg-stadium-bg py-2.5 pl-9 pr-3 text-sm text-white outline-none transition focus:border-neon-green"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-neon-muted">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="fan@krikbuzz.live"
                    className="w-full rounded-xl border border-stadium-border bg-stadium-bg py-2.5 pl-9 pr-3 text-sm text-white outline-none transition focus:border-neon-green"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-neon-muted">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-stadium-border bg-stadium-bg py-2.5 pl-9 pr-3 text-sm text-white outline-none transition focus:border-neon-green"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-neon-red/40 bg-neon-red/15 px-3 py-2 text-xs text-red-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-neon-green py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-60 shadow-neon-green"
              >
                {loading
                  ? "Authenticating..."
                  : authModalMode === "signup"
                  ? "Create Fan Account"
                  : "Sign In"}
              </button>
            </form>

            <div className="mt-4 border-t border-stadium-border pt-4">
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-neon-muted">
                Quick Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo("fan")}
                  className="rounded-lg border border-stadium-border bg-stadium-bg px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-neon-green/50"
                >
                  Demo Fan
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("admin")}
                  className="rounded-lg border border-neon-purple/40 bg-neon-purple/10 px-3 py-1.5 text-xs font-medium text-purple-200 hover:bg-neon-purple/20"
                >
                  Demo Admin
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
