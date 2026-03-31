"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (res?.error) {
        setError("Invalid email or password");
        return;
      }
      window.location.href = "/dashboard";
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-[var(--primary)]/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-[var(--foreground)]/[0.02] rounded-full blur-2xl" />
      </div>
      <div className="w-full max-w-[420px] card card-hover p-8 shadow-app-md border-[var(--border)] relative">
        <h1 className="font-display text-2xl font-semibold text-[var(--foreground)] mb-1 tracking-tight">
          Sign in
        </h1>
        <p className="text-[var(--muted)] text-sm mb-8">
          Enter your credentials to continue
        </p>
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <p className="text-sm text-[var(--danger)] bg-[var(--danger-bg)] rounded-app-sm px-3 py-2.5">
              {error}
            </p>
          )}
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="input-field"
              autoComplete="email"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="input-field"
              autoComplete="current-password"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 rounded-app-sm disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-8 text-sm text-[var(--muted)] text-center">
          No account?{" "}
          <Link href="/register" className="text-[var(--primary)] font-medium hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
