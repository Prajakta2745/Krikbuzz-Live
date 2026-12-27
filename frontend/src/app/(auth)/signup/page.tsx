"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Mail, User, ArrowLeft } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { AuthResponse } from "@/types/cricket";

export default function SignupPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<AuthResponse>("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });
      setAuth(data.token, data.user);
      router.push("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4 bg-stadium-bg">
      <div className="glass-card-gold w-full max-w-md rounded-2xl p-6">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-cricket-muted hover:text-cricket-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Match Centre
        </Link>

        <h1 className="font-display text-3xl font-bold text-cricket-text">
          Join <span className="text-gold">Krikbuzz Live</span>
        </h1>
        <p className="mt-1 text-xs text-cricket-muted">
          Create your fan account to predict overs and compete live.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div className="relative">
            <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cricket-muted" />
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Display Name"
              className="w-full rounded-xl border border-stadium-border bg-stadium-bg py-2.5 pl-9 pr-3 text-sm text-cricket-text outline-none focus:border-gold"
            />
          </div>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cricket-muted" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-stadium-border bg-stadium-bg py-2.5 pl-9 pr-3 text-sm text-cricket-text outline-none focus:border-gold"
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cricket-muted" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (6+ chars)"
              className="w-full rounded-xl border border-stadium-border bg-stadium-bg py-2.5 pl-9 pr-3 text-sm text-cricket-text outline-none focus:border-gold"
            />
          </div>
          {error && (
            <div className="rounded-xl border border-cricket-error/45 bg-cricket-error/15 px-3 py-2 text-xs text-rose-100">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gold py-2.5 text-sm font-bold text-stadium-bg shadow-gold-glow disabled:opacity-60 hover:brightness-110"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-cricket-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-mint hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
