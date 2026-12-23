"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Crown,
  Eye,
  EyeOff,
  Gem,
  LoaderCircle,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Trophy,
} from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        router.push("/admin");
        router.refresh();
      } else {
        setError(data.message || "Invalid password.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 sm:px-6 lg:px-8">
      {/* Ambient background */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[560px] w-[860px] -translate-x-1/2 rounded-full bg-[#1b46b8]/25 blur-[130px]" />
        <div className="absolute right-[-6%] top-1/3 h-72 w-72 rounded-full bg-[#f6c453]/10 blur-[100px]" />
        <div className="absolute bottom-[-10%] left-[-6%] h-80 w-80 rounded-full bg-[#f3a3c2]/10 blur-[110px]" />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)",
            backgroundSize: "34px 34px",
            maskImage:
              "radial-gradient(ellipse 65% 60% at 50% 45%, black, transparent)",
            WebkitMaskImage:
              "radial-gradient(ellipse 65% 60% at 50% 45%, black, transparent)",
          }}
        />
      </div>

      <div className="panel animate-pop relative grid w-full max-w-5xl overflow-hidden rounded-[32px] lg:grid-cols-[1.05fr_0.95fr]">
        {/* Brand panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 p-10 lg:flex xl:p-12">
          <div
            aria-hidden
            className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#f6c453]/12 blur-3xl"
          />
          <div
            aria-hidden
            className="animate-spin-slow absolute -bottom-28 -right-28 h-[380px] w-[380px] rounded-full border border-dashed border-[#f6c453]/20"
          />
          <div
            aria-hidden
            className="absolute -bottom-20 -right-20 h-[300px] w-[300px] rounded-full border border-[#f6c453]/10"
          />
          <Crown
            aria-hidden
            className="absolute -bottom-8 right-4 h-56 w-56 rotate-[-12deg] text-[#f6c453]/[0.07]"
          />

          <Link href="/" className="relative flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-[#f6c453]/70 bg-white p-0.5 shadow-[0_0_28px_-6px_rgba(246,196,83,0.6)]">
              <img
                src="/images/pupl-logo.png"
                alt="Polytechnic University (Panglong) crest"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="leading-none">
              <span className="block font-display text-[10px] font-bold uppercase tracking-[0.34em] text-[#f6c453]">
                PUPL
              </span>
              <span className="mt-1.5 block font-display text-lg font-bold uppercase tracking-[0.08em] text-white">
                King <span className="text-[#f6c453]">&amp;</span> Queen{" "}
                <span className="text-[#f6c453]">2027</span>
              </span>
            </span>
          </Link>

          <div className="relative py-10">
            <p className="flex items-center gap-2.5 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-[#f6c453]">
              <Sparkles className="h-3.5 w-3.5" />
              Organizer Portal
            </p>
            <h1 className="mt-4 font-serif text-4xl font-bold leading-[1.1] text-white xl:text-[44px]">
              The crown is decided by{" "}
              <span className="text-gold-gradient">every vote.</span>
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#a9b6d4]">
              Step behind the curtain to manage candidates, issue voter codes
              and watch each title race unfold live.
            </p>

            <div className="mt-8 flex flex-wrap gap-2.5">
              {[
                { icon: Crown, label: "Contestants" },
                { icon: Ticket, label: "Voter Codes" },
                { icon: Trophy, label: "Live Results" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-[#e7ecf7]"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#f6c453]" />
                    {item.label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="relative flex items-center gap-2 text-xs text-[#8d9cbd]">
            <Star className="h-3.5 w-3.5 text-[#f6c453]" />
            Polytechnic University (Panglong) · Fresher Welcome 2027
          </div>
        </div>

        {/* Login form */}
        <div className="relative p-7 sm:p-10 lg:p-12">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#f6c453]/70 bg-white p-0.5">
              <img
                src="/images/pupl-logo.png"
                alt="PUPL crest"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="leading-none">
              <span className="block font-display text-[9px] font-bold uppercase tracking-[0.32em] text-[#f6c453]">
                PUPL
              </span>
              <span className="mt-1 block font-display text-base font-bold uppercase tracking-[0.08em] text-white">
                King <span className="text-[#f6c453]">&amp;</span> Queen{" "}
                <span className="text-[#f6c453]">2027</span>
              </span>
            </span>
          </div>

          <p className="flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-[#f6c453]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Organizer Access
          </p>
          <h2 className="mt-3 font-serif text-3xl font-bold text-white sm:text-4xl">
            Welcome back
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#a9b6d4]">
            Sign in to manage contestants, voter codes and live results.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a9b6d4]"
              >
                Admin password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#f6c453]/80" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-2xl border border-white/10 bg-[#030918]/70 py-3.5 pl-11 pr-12 text-sm text-white placeholder:text-[#69789b] transition focus:border-[#f6c453]/60 focus:outline-none focus:ring-2 focus:ring-[#f6c453]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#8d9cbd] transition hover:bg-white/5 hover:text-white cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-400/10 p-3.5 text-xs leading-relaxed text-rose-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-gold group inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold transition duration-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in to dashboard
                  <ArrowRight className="h-4 w-4 transition duration-300 group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 flex flex-col items-center gap-4 border-t border-white/10 pt-6 sm:flex-row sm:justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c7d2ea] transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to public voting
            </Link>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#8d9cbd]">
              <Gem className="h-3.5 w-3.5 text-[#f3a3c2]/80" />
              Authorized organizers only
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
