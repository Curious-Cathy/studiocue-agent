"use client";

import { useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

function formatAuthError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Double-check your details or switch to Create Account.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please click the confirmation link sent to your email before signing in.";
  }
  if (lower.includes("user already registered")) {
    return "An account with this email already exists. Switch to Sign In instead.";
  }
  return raw;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const switchMode = (next: "signin" | "signup") => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured in .env.local.");
      return;
    }

    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        onClose();
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          onClose();
        } else {
          setNotice(
            "Account created! Check your inbox for the confirmation link, then sign in.",
          );
        }
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Authentication failed.";
      setError(formatAuthError(raw));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-800 bg-[#0B0F18] shadow-2xl shadow-black/60"
      >
        <div className="relative border-b border-slate-800/80 bg-gradient-to-b from-indigo-500/10 to-transparent px-6 pb-5 pt-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="absolute right-4 top-4 rounded-lg p-1.5 text-xs text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-sm font-bold text-white shadow-lg shadow-indigo-500/20">
              S
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Welcome to StudioCue
              </h2>
              <p className="text-xs text-slate-400">
                Sync your creations and conversation history across devices.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 rounded-xl border border-slate-800 bg-[#07090E] p-1">
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === "signin"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === "signup"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-300">
              Email address
            </span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-800 bg-[#07090E] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">Password</span>
              <span className="text-[11px] text-slate-500">
                6+ characters
              </span>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-800 bg-[#07090E] px-3.5 py-2.5 pr-14 text-sm text-slate-100 placeholder-slate-500 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/40 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-200">
              {notice}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/50 transition hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "signin"
                ? "Sign in"
                : "Create account"}
          </button>

          <div className="border-t border-slate-800/80 pt-3 text-center">
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-slate-400 transition hover:text-slate-200"
            >
              Continue as guest (saved in this browser)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
