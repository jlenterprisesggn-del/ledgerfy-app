"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();

  const [mode, setMode] = useState<"signin" | "signup" | "magic">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      if (mode === "magic") {
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (otpErr) throw otpErr;
        setInfo("Magic login link sent! Check your inbox.");
      } else if (mode === "signup") {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (signUpErr) throw signUpErr;
        if (data.session) {
          router.push("/onboarding");
          router.refresh();
        } else {
          setInfo("Account created! Confirm your email to continue to onboarding.");
        }
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
        if (signInErr) throw signInErr;
        router.push("/");
        router.refresh();
      }
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (oauthErr) setError(oauthErr.message);
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-ink-50">
      {/* Left Brand Panel */}
      <div className="lg:w-5/12 bg-ink-900 text-white p-8 lg:p-12 flex flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 flex items-center justify-center font-extrabold text-lg">
            L
          </div>
          <div>
            <div className="font-extrabold text-lg tracking-tight">Ledgerfy</div>
            <div className="text-xs text-brand-200">ledgerfy.in · GST &amp; E-Way Bill OS</div>
          </div>
        </div>

        <div className="my-10 space-y-5">
          <span className="inline-block px-3 py-1 rounded-full bg-brand-900/80 border border-brand-500/40 text-brand-200 text-xs font-semibold">
            Built for Indian B2B &amp; SMEs
          </span>
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
            GST Billing, Live GSTIN Fetch &amp; E-Way Bills in one workspace.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Auto-split CGST/SGST vs IGST, validate 15-digit GSTINs against the GST portal, and generate Rule 138 Form GST EWB-01 with GSTR-1 JSON exports.
          </p>
        </div>

        <div className="text-xs text-slate-400">
          Secured by Supabase Auth &amp; PostgreSQL Row-Level Security
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-ink-200 shadow-sm p-7 space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-ink-900">
              {mode === "signin" ? "Sign in to Ledgerfy" : mode === "signup" ? "Create your Ledgerfy account" : "Sign in with Magic Link"}
            </h2>
            <p className="text-xs text-ink-600 mt-1">Access your GST billing workspace on ledgerfy.in</p>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full py-2.5 px-4 rounded-xl border border-ink-200 hover:bg-ink-50 text-xs font-bold text-ink-800 flex items-center justify-center gap-2 transition"
          >
            <span>Continue with Google</span>
          </button>

          <div className="relative flex items-center text-xs text-ink-400">
            <div className="flex-grow border-t border-ink-200" />
            <span className="px-3">or continue with email</span>
            <div className="flex-grow border-t border-ink-200" />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 text-xs font-medium">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-xl bg-brand-50 border border-brand-200 text-brand-800 px-3.5 py-2.5 text-xs font-medium">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink-600 mb-1">Work Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.in"
                className="w-full rounded-xl border border-ink-200 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            {mode !== "magic" && (
              <div>
                <label className="block text-xs font-semibold text-ink-600 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-ink-200 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition"
            >
              {loading
                ? "Please wait..."
                : mode === "signin"
                ? "Sign In"
                : mode === "signup"
                ? "Create Account & Onboard"
                : "Send Magic Link"}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs text-ink-600 pt-2 border-t border-ink-100">
            {mode === "signin" ? (
              <>
                <button type="button" onClick={() => setMode("signup")} className="font-bold text-brand-700 hover:underline">
                  New to Ledgerfy? Sign up
                </button>
                <button type="button" onClick={() => setMode("magic")} className="hover:underline">
                  Use Magic Link
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setMode("signin")} className="font-bold text-brand-700 hover:underline">
                &larr; Back to Password Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
