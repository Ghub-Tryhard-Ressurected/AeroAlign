"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Create client lazily inside the handler — avoids prerender crash
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // Redirect to root — middleware will route by role
    router.push("/");
    router.refresh();
  }

  const demoUsers = [
    { label: "Employee (Riya)", email: "employee@aeroalign.demo", password: "demo123456" },
    { label: "Manager (Arjun)", email: "manager@aeroalign.demo", password: "demo123456" },
    { label: "Admin (Priya)", email: "admin@aeroalign.demo", password: "demo123456" },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "var(--background)" }}>
      {/* Background gradient orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-40 -right-40 w-96 h-96 rounded-full opacity-20 blur-3xl"
          style={{ background: "var(--brand-primary)" }}
        />
        <div
          className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full opacity-10 blur-3xl"
          style={{ background: "var(--brand-secondary)" }}
        />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo / Header */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
            style={{ background: "var(--brand-primary)" }}
          >
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold" style={{ color: "var(--foreground)" }}>
            AeroAlign
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted-fg)" }}>
            The Objective Engine · Atomberg
          </p>
        </div>

        {/* Login Card */}
        <div
          className="rounded-2xl p-8 border"
          style={{
            background: "var(--card-bg)",
            borderColor: "var(--card-border)",
          }}
        >
          <h2 className="text-xl font-semibold mb-6" style={{ color: "var(--foreground)" }}>
            Sign in to your account
          </h2>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium mb-1.5"
                style={{ color: "var(--muted-fg)" }}
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@atomberg.com"
                className="w-full px-4 py-2.5 rounded-lg text-sm outline-none transition-all border focus:ring-2"
                style={{
                  background: "var(--background)",
                  color: "var(--foreground)",
                  borderColor: "var(--card-border)",
                }}
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium mb-1.5"
                style={{ color: "var(--muted-fg)" }}
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-lg text-sm outline-none transition-all border"
                style={{
                  background: "var(--background)",
                  color: "var(--foreground)",
                  borderColor: "var(--card-border)",
                }}
              />
            </div>

            {error && (
              <div
                className="rounded-lg px-4 py-3 text-sm"
                style={{ background: "#450a0a", color: "var(--status-red)", border: "1px solid #7f1d1d" }}
              >
                {error}
              </div>
            )}

            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white transition-all disabled:opacity-60 disabled:cursor-not-allowed mt-2"
              style={{ background: loading ? "var(--muted)" : "var(--brand-primary)" }}
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-8">
            <p className="text-xs font-medium uppercase tracking-wider mb-2" style={{ color: "var(--muted-fg)" }}>
              Demo accounts
            </p>
            <p className="text-xs mb-4" style={{ color: "var(--muted-fg)" }}>
              Select a role to auto-fill credentials, then press <strong>Sign in</strong>.
            </p>
            <div className="space-y-2">
              {demoUsers.map((u) => (
                <button
                  key={u.label}
                  id={`demo-login-${u.label.toLowerCase()}`}
                  onClick={() => {
                    setEmail(u.email);
                    setPassword(u.password);
                  }}
                  className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm transition-all border hover:opacity-80"
                  style={{
                    background: "var(--background)",
                    borderColor: "var(--card-border)",
                    color: "var(--foreground)",
                  }}
                >
                  <span className="font-medium">{u.label}</span>
                  <span style={{ color: "var(--muted-fg)" }}>{u.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-xs mt-6" style={{ color: "var(--muted-fg)" }}>
          AtomQuest Hackathon 1.0 · AeroAlign · ₹0 infrastructure
        </p>
      </div>
    </div>
  );
}
