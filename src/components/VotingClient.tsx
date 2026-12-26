"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  Crown,
  Flame,
  Gem,
  Heart,
  Languages,
  LoaderCircle,
  Lock,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Trophy,
  Vote,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  ALL_TITLES,
  MALE_TITLES,
  FEMALE_TITLES,
  type AwardTitle,
} from "@/lib/award-titles";
import {
  MESSAGES,
  getLanguageSnapshot,
  getServerLanguageSnapshot,
  setLanguagePreference,
  subscribeToLanguage,
} from "@/lib/i18n";

export interface PublicContestant {
  id: number;
  number: number;
  name: string;
  division: string;
  major: string;
  bio: string;
  imageUrl: string;
  voteCount: number;
  titleCounts: Record<string, number>;
}

interface VotingClientProps {
  eventTitle: string;
  isVotingOpen: boolean;
  showResults: boolean;
  contestants: PublicContestant[];
  loadError?: string | null;
}

const TITLE_META: Record<AwardTitle, { icon: LucideIcon; blurb: string }> = {
  King: { icon: Crown, blurb: "The highest honour for a gentleman" },
  Prince: { icon: Star, blurb: "Poise, charm and promise" },
  "Mr. Popular": { icon: Flame, blurb: "The crowd's favourite" },
  Queen: { icon: Crown, blurb: "The highest honour for a lady" },
  Princess: { icon: Star, blurb: "Grace, wit and elegance" },
  "Ms. Popular": { icon: Heart, blurb: "The campus darling" },
};

const DIVISION_THEME = {
  Male: {
    icon: Crown,
    tabActive:
      "bg-gradient-to-r from-[#ffe9a8] via-[#f6c453] to-[#e0a62e] text-[#1a1206] shadow-[0_12px_30px_-12px_rgba(246,196,83,0.75)]",
    label: "text-[#f6c453]",
    chip: "border-[#f6c453]/40 bg-[#030918]/60 text-[#ffe08a]",
    frame: "from-[#f6c453]/70 via-white/10 to-white/[0.03]",
    cardHover:
      "hover:border-[#f6c453]/55 hover:shadow-[0_30px_70px_-28px_rgba(246,196,83,0.4)]",
    cta: "bg-gradient-to-r from-[#ffe9a8] via-[#f6c453] to-[#e0a62e] text-[#1a1206] shadow-[0_12px_28px_-14px_rgba(246,196,83,0.7)] hover:brightness-110 hover:shadow-[0_16px_34px_-12px_rgba(246,196,83,0.85)]",
    bar: "bg-gradient-to-r from-[#c88f22] to-[#ffe08a]",
    badgeNum: "bg-[#f6c453] text-[#1a1206]",
    titleActive:
      "border-[#f6c453]/70 bg-[#f6c453]/[0.12] shadow-[0_12px_30px_-18px_rgba(246,196,83,0.6)]",
    titleIconActive: "border-[#f6c453]/50 bg-[#f6c453]/15 text-[#ffe08a]",
    radioActive: "border-[#f6c453] bg-[#f6c453] text-[#1a1206]",
    rank: "bg-gradient-to-b from-[#ffe9a8] to-[#d99a24] text-[#1a1206]",
  },
  Female: {
    icon: Gem,
    tabActive:
      "bg-gradient-to-r from-[#ffd6e6] via-[#f3a3c2] to-[#d9749b] text-[#2a0f1a] shadow-[0_12px_30px_-12px_rgba(243,163,194,0.7)]",
    label: "text-[#f6b0cb]",
    chip: "border-[#f3a3c2]/40 bg-[#030918]/60 text-[#ffd6e6]",
    frame: "from-[#f3a3c2]/70 via-white/10 to-white/[0.03]",
    cardHover:
      "hover:border-[#f3a3c2]/55 hover:shadow-[0_30px_70px_-28px_rgba(243,163,194,0.38)]",
    cta: "bg-gradient-to-r from-[#ffd6e6] via-[#f3a3c2] to-[#d9749b] text-[#2a0f1a] shadow-[0_12px_28px_-14px_rgba(243,163,194,0.65)] hover:brightness-110 hover:shadow-[0_16px_34px_-12px_rgba(243,163,194,0.8)]",
    bar: "bg-gradient-to-r from-[#c86f96] to-[#ffd6e6]",
    badgeNum: "bg-[#f3a3c2] text-[#2a0f1a]",
    titleActive:
      "border-[#f3a3c2]/70 bg-[#f3a3c2]/[0.12] shadow-[0_12px_30px_-18px_rgba(243,163,194,0.55)]",
    titleIconActive: "border-[#f3a3c2]/50 bg-[#f3a3c2]/15 text-[#ffd6e6]",
    radioActive: "border-[#f3a3c2] bg-[#f3a3c2] text-[#2a0f1a]",
    rank: "bg-gradient-to-b from-[#ffd6e6] to-[#c86f96] text-[#2a0f1a]",
  },
} as const;

function themeFor(division: string) {
  return division === "Female" ? DIVISION_THEME.Female : DIVISION_THEME.Male;
}

function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <div
        className={`flex items-center gap-3 ${
          align === "center" ? "justify-center" : ""
        }`}
      >
        <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#f6c453]" />
        <p className="font-display text-[10px] font-bold uppercase tracking-[0.32em] text-[#f6c453] sm:text-[11px]">
          {eyebrow}
        </p>
        <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#f6c453]" />
      </div>
      <h2 className="mt-3 font-serif text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-[42px]">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-sm leading-relaxed text-[#a9b6d4] sm:text-base">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default function VotingClient({
  eventTitle,
  isVotingOpen,
  showResults,
  contestants,
  loadError,
}: VotingClientProps) {
  const router = useRouter();
  const lang = useSyncExternalStore(
    subscribeToLanguage,
    getLanguageSnapshot,
    getServerLanguageSnapshot
  );
  const t = MESSAGES[lang];

  const [activeTab, setActiveTab] = useState<"Male" | "Female">("Male");
  const [activeSection, setActiveSection] = useState<
    "awards" | "candidates" | "how" | null
  >(null);
  const [selectedContestant, setSelectedContestant] =
    useState<PublicContestant | null>(null);
  const [selectedTitle, setSelectedTitle] = useState<AwardTitle>("King");
  const [voterCode, setVoterCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const maleCount = contestants.filter((c) => c.division === "Male").length;
  const femaleCount = contestants.filter((c) => c.division === "Female").length;

  const filteredContestants = contestants.filter(
    (c) => c.division === activeTab
  );
  const activeTheme = DIVISION_THEME[activeTab];

  useEffect(() => {
    const sectionIds = ["awards", "candidates", "how"] as const;

    const updateActiveSection = () => {
      const scrollBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 40;
      if (scrollBottom) {
        setActiveSection("how");
        return;
      }

      const headerOffset = 150;
      let current: "awards" | "candidates" | "how" | null = null;

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= headerOffset) {
          current = id;
        }
      }

      setActiveSection(current);
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, []);

  useEffect(() => {
    if (!selectedContestant) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedContestant(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedContestant]);

  function openVoteModal(contestant: PublicContestant) {
    setSelectedContestant(contestant);
    setSelectedTitle(
      contestant.division === "Male" ? MALE_TITLES[0] : FEMALE_TITLES[0]
    );
    setVoterCode("");
    setFeedback(null);
  }

  async function handleVoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedContestant) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contestantId: selectedContestant.id,
          category: selectedTitle,
          voterCode: voterCode.trim().toUpperCase(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFeedback({ type: "success", message: data.message });
        setVoterCode("");
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          message: data.message || "Failed to submit vote.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Network error. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const availableTitles =
    selectedContestant?.division === "Male" ? MALE_TITLES : FEMALE_TITLES;

  return (
    <div className="flex min-h-screen flex-col text-[#f8f5ee]">
      {/* Announcement marquee */}
      <div className="relative z-40 overflow-hidden border-b border-[#8a5f14]/50 bg-gradient-to-r from-[#f6c453] via-[#ffe08a] to-[#e0a62e] text-[#1a1206]">
        <div className="animate-marquee flex w-max">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              aria-hidden={copy === 1}
              className="flex shrink-0 items-center gap-7 pr-7 py-2 font-display text-[10px] font-bold uppercase tracking-[0.28em] sm:text-[11px]"
            >
              <span>{t.marquee[0]}</span>
              <Star className="h-3 w-3 fill-current" />
              <span>{t.marquee[1]}</span>
              <Star className="h-3 w-3 fill-current" />
              <span>{t.marquee[2]}</span>
              <Star className="h-3 w-3 fill-current" />
              <span>{t.marquee[3]}</span>
              <Star className="h-3 w-3 fill-current" />
            </div>
          ))}
        </div>
      </div>

      {/* Sticky glass header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#040b1e]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-3 px-4 lg:px-8">
          <Link href="/" className="group flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#f6c453]/70 bg-white p-0.5 shadow-[0_0_24px_-6px_rgba(246,196,83,0.6)] transition duration-300 group-hover:scale-105 sm:h-11 sm:w-11">
              <img
                src="/images/pupl-logo.png"
                alt="Polytechnic University (Panglong) crest"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="leading-none">
              <span className="block font-display text-[9px] font-bold uppercase tracking-[0.34em] text-[#f6c453] sm:text-[10px]">
                PUPL
              </span>
              <span className="mt-1 block font-display text-sm font-bold uppercase tracking-[0.08em] text-[#f8f5ee] sm:text-base">
                King <span className="text-[#f6c453]">&amp;</span> Queen
                <span className="hidden sm:inline">
                  {" "}
                  <span className="text-[#f6c453]">2027</span>
                </span>
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1.5 lg:flex" aria-label="Page sections">
            {(
              [
                { id: "awards", label: t.nav.awards },
                { id: "candidates", label: t.nav.candidates },
                { id: "how", label: t.nav.how },
              ] as const
            ).map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isActive ? "location" : undefined}
                  onClick={() => setActiveSection(item.id)}
                  className={`rounded-full border px-4 py-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c453]/60 ${
                    isActive
                      ? "border-[#f6c453]/40 bg-[#f6c453]/15 font-semibold text-[#ffe08a] shadow-[0_0_20px_-8px_rgba(246,196,83,0.55)]"
                      : "border-transparent font-medium text-[#b8c4e0] hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] p-0.5"
            >
              <Languages className="ml-2 mr-1 hidden h-3.5 w-3.5 text-[#f6c453] sm:block" />
              <button
                type="button"
                onClick={() => setLanguagePreference("en")}
                aria-pressed={lang === "en"}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  lang === "en"
                    ? "bg-[#f6c453] text-[#1a1206]"
                    : "text-[#b8c4e0] hover:text-white"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguagePreference("my")}
                aria-pressed={lang === "my"}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  lang === "my"
                    ? "bg-[#f6c453] text-[#1a1206]"
                    : "text-[#b8c4e0] hover:text-white"
                }`}
              >
                မြန်မာ
              </button>
            </div>
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-xs font-semibold sm:px-3 ${
                isVotingOpen
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                  : "border-rose-400/30 bg-rose-400/10 text-rose-300"
              }`}
            >
              <span className="relative flex h-2 w-2">
                {isVotingOpen && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    isVotingOpen ? "bg-emerald-400" : "bg-rose-400"
                  }`}
                />
              </span>
              <span className="hidden sm:inline">
                {isVotingOpen ? t.nav.votingLive : t.nav.votingClosed}
              </span>
            </span>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-[#f8f5ee] transition hover:border-[#f6c453]/40 hover:bg-[#f6c453]/10 hover:text-[#ffe08a] sm:px-3.5 sm:py-2 sm:text-sm"
            >
              <ShieldCheck className="h-4 w-4 text-[#f6c453]" />
              {t.nav.admin}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {loadError && (
          <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 text-sm text-rose-100"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
                <span>
                  Unable to load data from Supabase: {loadError}
                </span>
              </div>
              <button
                type="button"
                onClick={() => router.refresh()}
                className="rounded-full border border-rose-300/35 bg-rose-500/20 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500/30 cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -top-44 left-1/2 h-[620px] w-[920px] -translate-x-1/2 rounded-full bg-[#1b46b8]/25 blur-[130px]" />
            <div className="absolute right-[-8%] top-16 h-72 w-72 rounded-full bg-[#f6c453]/10 blur-[100px]" />
            <div className="absolute bottom-0 left-[-8%] h-72 w-72 rounded-full bg-[#1ba6ea]/10 blur-[100px]" />
            <div
              className="absolute inset-0 opacity-[0.35]"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)",
                backgroundSize: "34px 34px",
                maskImage:
                  "radial-gradient(ellipse 70% 60% at 50% 35%, black, transparent)",
                WebkitMaskImage:
                  "radial-gradient(ellipse 70% 60% at 50% 35%, black, transparent)",
              }}
            />
          </div>

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-6 lg:px-8 lg:pb-24 lg:pt-20">
            {/* Copy */}
            <div className="text-center lg:text-left">
              <div className="animate-fade-up inline-flex items-center gap-3 rounded-full border border-[#f6c453]/25 bg-[#f6c453]/[0.06] px-4 py-1.5 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-[#f6c453]" />
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[#ffd978] sm:text-[11px]">
                  {t.hero.university}
                </p>
              </div>

              <h1
                className="animate-fade-up mt-6 font-display font-black uppercase leading-[0.92] tracking-tight"
                style={{ animationDelay: "80ms" }}
              >
                <span className="block text-gold-gradient text-[46px] sm:text-[68px] lg:text-[76px] xl:text-[86px]">
                  King{" "}
                  <span className="font-serif text-[0.78em] font-medium italic normal-case text-[#f8f5ee]">
                    &amp;
                  </span>{" "}
                  Queen
                </span>
                <span className="mt-1 flex items-center justify-center gap-4 lg:justify-start">
                  <span className="hidden h-px w-16 bg-gradient-to-r from-transparent to-[#f6c453]/70 sm:block" />
                  <span className="font-display text-[42px] font-black tracking-[0.14em] text-transparent [-webkit-text-stroke:1.5px_rgba(246,196,83,0.75)] sm:text-[58px] lg:text-[64px] xl:text-[70px]">
                    2027
                  </span>
                  <span className="hidden h-px w-16 bg-gradient-to-l from-transparent to-[#f6c453]/70 sm:block" />
                </span>
              </h1>

              <p
                className="animate-fade-up mt-5 font-serif text-2xl font-semibold leading-snug text-[#f8f5ee] sm:text-[28px]"
                style={{ animationDelay: "150ms" }}
              >
                {eventTitle}
              </p>

              <p
                className="animate-fade-up mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#b8c4e0] sm:text-base lg:mx-0"
                style={{ animationDelay: "210ms" }}
              >
                {t.hero.introBeforeVote}
                <span className="font-semibold text-[#ffe08a]">
                  {t.hero.introVoteWord}
                </span>
                {t.hero.introMiddle}
                <span className="font-semibold text-[#f8f5ee]">
                  {t.hero.introMaleTitles}
                </span>
                {t.hero.introAnd}
                <span className="font-semibold text-[#f8f5ee]">
                  {t.hero.introFemaleTitles}
                </span>
                {t.hero.introEnd}
              </p>

              {!isVotingOpen && (
                <div
                  className="animate-fade-up mx-auto mt-5 inline-flex max-w-xl items-start gap-2.5 rounded-2xl border border-rose-400/25 bg-rose-400/[0.08] px-4 py-3 text-left text-xs leading-relaxed text-rose-200 sm:text-sm lg:mx-0"
                  style={{ animationDelay: "250ms" }}
                  role="status"
                >
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                  <span>{t.hero.closedNotice}</span>
                </div>
              )}

              <div
                className="animate-fade-up mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start"
                style={{ animationDelay: "280ms" }}
              >
                <a
                  href="#candidates"
                  className="btn-gold group inline-flex w-full items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold transition duration-300 sm:w-auto"
                >
                  {t.hero.exploreCandidates}
                  <ArrowRight className="h-4 w-4 transition duration-300 group-hover:translate-x-1" />
                </a>
                <a
                  href="#how"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-7 py-3.5 text-sm font-semibold text-[#f8f5ee] backdrop-blur transition hover:border-[#f6c453]/35 hover:bg-white/[0.08] sm:w-auto"
                >
                  {t.hero.howToVote}
                </a>
              </div>

              <dl
                className="animate-fade-up mx-auto mt-10 grid max-w-md grid-cols-3 divide-x divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur lg:mx-0"
                style={{ animationDelay: "340ms" }}
              >
                <div className="px-3 py-3.5 text-center lg:text-left">
                  <dt className="font-display text-[9px] font-semibold uppercase tracking-[0.2em] text-[#8d9cbd] sm:text-[10px]">
                    {t.hero.contenders}
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                    {contestants.length}
                  </dd>
                </div>
                <div className="px-3 py-3.5 text-center lg:text-left">
                  <dt className="font-display text-[9px] font-semibold uppercase tracking-[0.2em] text-[#8d9cbd] sm:text-[10px]">
                    {t.hero.awardTitles}
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                    6
                  </dd>
                </div>
                <div className="px-3 py-3.5 text-center lg:text-left">
                  <dt className="font-display text-[9px] font-semibold uppercase tracking-[0.2em] text-[#8d9cbd] sm:text-[10px]">
                    {t.hero.divisions}
                  </dt>
                  <dd className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                    2
                  </dd>
                </div>
              </dl>
            </div>

            {/* Royal crest composition */}
            <div
              className="animate-fade-up relative mx-auto w-full max-w-[320px] sm:max-w-[400px] lg:max-w-[440px]"
              style={{ animationDelay: "200ms" }}
            >
              <div className="relative aspect-square w-full">
                <div
                  aria-hidden
                  className="absolute inset-10 rounded-full bg-[radial-gradient(circle,rgba(246,196,83,0.32),rgba(30,72,190,0.2)_46%,transparent_72%)] blur-2xl"
                />
                <div
                  aria-hidden
                  className="animate-spin-slow absolute inset-1 rounded-full border border-dashed border-[#f6c453]/25"
                />
                <div
                  aria-hidden
                  className="animate-spin-slow-reverse absolute inset-[9%] rounded-full border border-[#f6c453]/15"
                />
                <div
                  aria-hidden
                  className="absolute inset-[18%] rounded-full border border-white/10"
                />

                {/* medallion */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <div className="relative flex h-36 w-36 items-center justify-center rounded-full bg-gradient-to-b from-[#fff7e0] via-[#f6c453] to-[#b07a1c] p-[3px] shadow-[0_30px_80px_-18px_rgba(246,196,83,0.6)] sm:h-52 sm:w-52 lg:h-56 lg:w-56">
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-[#f9f5ec] p-3 sm:p-4">
                      <img
                        src="/images/pupl-logo.png"
                        alt="PUPL official seal"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <span className="absolute -top-3 left-1/2 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full bg-gradient-to-b from-[#ffe9a8] to-[#d99a24] text-[#1a1206] shadow-lg ring-4 ring-[#040b1e] sm:h-12 sm:w-12">
                      <Crown className="h-5 w-5 sm:h-6 sm:w-6" />
                    </span>
                  </div>
                </div>

                <Sparkles className="absolute left-1/2 top-[1.5%] h-4 w-4 -translate-x-1/2 text-[#f6c453]/80" />
                <Sparkles className="absolute bottom-[7%] left-1/2 h-3.5 w-3.5 -translate-x-1/2 text-[#f6c453]/60" />

                {/* floating title chips */}
                <div className="animate-float absolute left-0 top-[5%] inline-flex items-center gap-1.5 rounded-full border border-[#f6c453]/30 bg-[#06122e]/85 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffe08a] shadow-lg backdrop-blur sm:left-[1%] sm:text-[11px]">
                  <Crown className="h-3.5 w-3.5" /> King
                </div>
                <div className="animate-float-slow absolute right-0 top-[13%] inline-flex items-center gap-1.5 rounded-full border border-[#f3a3c2]/30 bg-[#06122e]/85 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffd6e6] shadow-lg backdrop-blur sm:right-[1%] sm:text-[11px]">
                  <Gem className="h-3.5 w-3.5" /> Queen
                </div>
                <div className="animate-float-slow absolute bottom-[15%] left-0 inline-flex items-center gap-1.5 rounded-full border border-[#f6c453]/25 bg-[#06122e]/85 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffe08a] shadow-lg backdrop-blur sm:left-[3%] sm:text-[11px]">
                  <Flame className="h-3.5 w-3.5" /> Mr. Popular
                </div>
                <div className="animate-float absolute bottom-[6%] right-0 inline-flex items-center gap-1.5 rounded-full border border-[#f3a3c2]/25 bg-[#06122e]/85 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffd6e6] shadow-lg backdrop-blur sm:right-[2%] sm:text-[11px]">
                  <Heart className="h-3.5 w-3.5" /> Ms. Popular
                </div>
              </div>

              <p className="mt-1 text-center font-display text-[10px] font-semibold uppercase tracking-[0.32em] text-[#ffd978]/80">
                {t.hero.portalBadge}
              </p>
            </div>
          </div>
        </section>

        {/* Award titles */}
        <section
          id="awards"
          className="relative mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
        >
          <SectionHeading
            eyebrow={t.awards.eyebrow}
            title={t.awards.title}
            subtitle={t.awards.subtitle}
          />

          <div className="relative mt-10 overflow-hidden rounded-[32px] border border-white/10 bg-gradient-to-br from-[#0b1f4d]/85 via-[#071431]/90 to-[#0a1a40]/80 shadow-[0_35px_90px_-45px_rgba(0,0,0,0.9)] backdrop-blur">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#f6c453]/10 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-[#f3a3c2]/10 blur-3xl"
            />
            <div className="relative grid md:grid-cols-2">
              {/* His court */}
              <div className="border-b border-white/10 p-6 sm:p-9 md:border-b-0 md:border-r">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#f6c453]/30 bg-[#f6c453]/10 text-[#f6c453]">
                    <Crown className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-[#f6c453]">
                      {t.awards.hisCourt}
                    </p>
                    <h3 className="font-serif text-2xl font-bold text-white">
                      {t.awards.gentlemenTitles}
                    </h3>
                  </div>
                </div>
                <ul className="mt-6 divide-y divide-white/10">
                  {MALE_TITLES.map((title, index) => {
                    const meta = TITLE_META[title];
                    const Icon = meta.icon;
                    return (
                      <li key={title} className="group flex gap-4 py-4 first:pt-1 last:pb-0">
                        <span className="mt-1 font-display text-xs font-bold tracking-widest text-[#f6c453]/70">
                          0{index + 1}
                        </span>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-display text-lg font-bold uppercase tracking-[0.08em] text-[#f8f5ee] transition group-hover:text-[#ffe08a]">
                              {title}
                            </h4>
                            <Icon className="h-4 w-4 text-[#f6c453]/70 transition group-hover:scale-110" />
                          </div>
                          <p className="mt-1 text-sm text-[#a9b6d4]">{t.awards.blurbs[title]}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Her court */}
              <div className="p-6 sm:p-9">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#f3a3c2]/30 bg-[#f3a3c2]/10 text-[#f6b0cb]">
                    <Gem className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-[#f6b0cb]">
                      {t.awards.herCourt}
                    </p>
                    <h3 className="font-serif text-2xl font-bold text-white">
                      {t.awards.ladiesTitles}
                    </h3>
                  </div>
                </div>
                <ul className="mt-6 divide-y divide-white/10">
                  {FEMALE_TITLES.map((title, index) => {
                    const meta = TITLE_META[title];
                    const Icon = meta.icon;
                    return (
                      <li key={title} className="group flex gap-4 py-4 first:pt-1 last:pb-0">
                        <span className="mt-1 font-display text-xs font-bold tracking-widest text-[#f6b0cb]/70">
                          0{index + 1}
                        </span>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-display text-lg font-bold uppercase tracking-[0.08em] text-[#f8f5ee] transition group-hover:text-[#ffd6e6]">
                              {title}
                            </h4>
                            <Icon className="h-4 w-4 text-[#f6b0cb]/70 transition group-hover:scale-110" />
                          </div>
                          <p className="mt-1 text-sm text-[#a9b6d4]">{t.awards.blurbs[title]}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Official Winners (shown when voting is closed and results are published) */}
        {!isVotingOpen && showResults && (
          <section
            id="winners"
            className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pb-14 sm:px-6 lg:px-8 lg:pb-20"
          >
            <SectionHeading
              eyebrow={t.candidates.winnersEyebrow}
              title={t.candidates.winnersTitle}
              subtitle={t.candidates.winnersSub}
            />

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ALL_TITLES.map((title) => {
                const isFemale = (FEMALE_TITLES as readonly string[]).includes(title);
                const theme = themeFor(isFemale ? "Female" : "Male");
                const TitleIcon = TITLE_META[title].icon;
                const eligible = contestants.filter(
                  (c) => c.division === (isFemale ? "Female" : "Male")
                );
                let topVotes = 0;
                for (const c of eligible) {
                  const count = c.titleCounts[title] ?? 0;
                  if (count > topVotes) topVotes = count;
                }
                const winners =
                  topVotes > 0
                    ? eligible.filter((c) => (c.titleCounts[title] ?? 0) === topVotes)
                    : [];

                return (
                  <div
                    key={title}
                    className={`rounded-[24px] border border-white/10 bg-gradient-to-b from-[#0c2153]/90 to-[#050f28]/95 p-4 ${theme.cardHover}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.16em] ${theme.label}`}
                      >
                        <TitleIcon className="h-4 w-4" />
                        {title}
                      </span>
                      {winners.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                          <Trophy className={`h-3 w-3 ${theme.label}`} />
                          {topVotes}
                          {winners.length > 1 ? ` · ${t.candidates.winnersTie}` : ""}
                        </span>
                      )}
                    </div>

                    {winners.length === 0 ? (
                      <p className="mt-4 text-sm text-[#8d9cbd]">
                        {t.candidates.winnersNoVotes}
                      </p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {winners.map((w) => (
                          <div key={w.id} className="flex items-center gap-3.5">
                            <img
                              src={w.imageUrl}
                              alt={w.name}
                              className="h-14 w-14 shrink-0 rounded-2xl border border-white/15 object-cover object-top"
                            />
                            <div className="min-w-0">
                              <p className={`font-mono text-[11px] font-bold ${theme.label}`}>
                                #{String(w.number).padStart(2, "0")} · {w.major}
                              </p>
                              <h3 className="truncate font-serif text-lg font-bold text-white">
                                {w.name}
                              </h3>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Candidates */}
        <section
          id="candidates"
          className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24"
        >
          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow={t.candidates.eyebrow}
              title={t.candidates.title}
              subtitle={t.candidates.subtitle}
            />

            <div
              className="flex flex-col items-center gap-2 lg:items-end"
              role="group"
              aria-label="Choose a division"
            >
              <div className="inline-flex rounded-[28px] border border-white/10 bg-white/[0.04] p-1.5 backdrop-blur">
                <button
                  type="button"
                  onClick={() => setActiveTab("Male")}
                  aria-pressed={activeTab === "Male"}
                  className={`inline-flex items-center gap-3 rounded-[22px] px-4 py-2.5 text-left transition duration-300 cursor-pointer sm:px-5 ${
                    activeTab === "Male"
                      ? DIVISION_THEME.Male.tabActive
                      : "text-[#c7d2ea] hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <Crown className="h-5 w-5 shrink-0" />
                  <span className="leading-tight">
                    <span className="block text-sm font-bold">{t.candidates.maleTab}</span>
                    <span
                      className={`mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.16em] ${
                        activeTab === "Male" ? "opacity-70" : "text-[#8d9cbd]"
                      }`}
                    >
                      {maleCount} {t.candidates.contendersSuffix}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("Female")}
                  aria-pressed={activeTab === "Female"}
                  className={`inline-flex items-center gap-3 rounded-[22px] px-4 py-2.5 text-left transition duration-300 cursor-pointer sm:px-5 ${
                    activeTab === "Female"
                      ? DIVISION_THEME.Female.tabActive
                      : "text-[#c7d2ea] hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <Gem className="h-5 w-5 shrink-0" />
                  <span className="leading-tight">
                    <span className="block text-sm font-bold">{t.candidates.femaleTab}</span>
                    <span
                      className={`mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.16em] ${
                        activeTab === "Female" ? "opacity-70" : "text-[#8d9cbd]"
                      }`}
                    >
                      {femaleCount} {t.candidates.contendersSuffix}
                    </span>
                  </span>
                </button>
              </div>
              {showResults && (
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#a9b6d4]">
                  <Trophy className="h-3.5 w-3.5 text-[#f6c453]" />
                  {t.candidates.liveNote}
                </p>
              )}
            </div>
          </div>

          {filteredContestants.length === 0 ? (
            <div className="mt-10 flex flex-col items-center rounded-[28px] border border-dashed border-white/15 bg-white/[0.02] px-6 py-16 text-center">
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] ${activeTheme.label}`}
              >
                <Sparkles className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-serif text-2xl font-bold text-white">
                {activeTab === "Male" ? t.candidates.emptyMale : t.candidates.emptyFemale}
              </h3>
              <p className="mt-2 max-w-sm text-sm text-[#a9b6d4]">
                {t.candidates.emptyBody}
              </p>
            </div>
          ) : (
            <div className="mt-10 flex flex-wrap justify-center gap-5 lg:gap-6">
              {filteredContestants.map((c) => {
                const titles = c.division === "Male" ? MALE_TITLES : FEMALE_TITLES;
                const paddedNumber = String(c.number).padStart(2, "0");
                const theme = themeFor(c.division);
                const DivisionIcon = theme.icon;
                const firstName = c.name.trim().split(/\s+/)[0];

                return (
                  <article
                    key={c.id}
                    className="group w-full max-w-sm sm:w-[calc(50%-0.75rem)] xl:w-[calc(25%-1.125rem)]"
                  >
                    <div
                      className={`relative flex h-full flex-col rounded-[28px] border border-white/10 bg-gradient-to-br p-[1.5px] transition-all duration-300 hover:-translate-y-1.5 ${theme.frame} ${theme.cardHover}`}
                    >
                      <div className="flex h-full flex-col rounded-[26px] bg-gradient-to-b from-[#0c2153]/95 via-[#081838]/95 to-[#050f28]/95 p-3">
                        {/* Unobstructed Portrait */}
                        <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-[#0a1a40] ring-1 ring-white/10">
                          <img
                            src={c.imageUrl}
                            alt={`${c.name} — ${c.major}`}
                            className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-[1.04]"
                          />
                        </div>

                        {/* Details */}
                        <div className="flex flex-1 flex-col px-2 pb-1.5 pt-4">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${theme.chip}`}
                            >
                              #{paddedNumber}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${theme.chip}`}
                            >
                              <DivisionIcon className="h-3 w-3" />
                              {c.division === "Female"
                                ? t.candidates.divisionLabel.Female
                                : t.candidates.divisionLabel.Male}
                            </span>
                          </div>

                          <p
                            className={`mt-3 text-[11px] font-bold uppercase tracking-[0.18em] ${theme.label}`}
                          >
                            {c.major}
                          </p>
                          <h3 className="mt-1 font-serif text-[22px] font-bold leading-snug text-white">
                            {c.name}
                          </h3>

                          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-[#a9b6d4]">
                            {c.bio}
                          </p>

                          {showResults && (
                            <div className="mt-4 rounded-2xl border border-white/10 bg-[#030918]/60 p-3.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#a9b6d4]">
                                  {t.candidates.liveResults}
                                </span>
                                <span className="inline-flex items-center gap-1.5 font-display text-lg font-bold text-white">
                                  <Trophy className={`h-4 w-4 ${theme.label}`} />
                                  {c.voteCount}
                                </span>
                              </div>
                              <div className="mt-3 space-y-2">
                                {titles.map((t) => {
                                  const count = c.titleCounts[t] ?? 0;
                                  const pct =
                                    c.voteCount > 0
                                      ? Math.round((count / c.voteCount) * 100)
                                      : 0;
                                  return (
                                    <div key={t}>
                                      <div className="flex justify-between text-[11px]">
                                        <span className="text-[#c7d2ea]">{t}</span>
                                        <span className="font-semibold text-white">
                                          {count}
                                        </span>
                                      </div>
                                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                                        <div
                                          className={`h-full rounded-full transition-all duration-700 ${theme.bar}`}
                                          style={{ width: `${pct}%` }}
                                        />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {isVotingOpen ? (
                            <button
                              type="button"
                              onClick={() => openVoteModal(c)}
                              className={`group/btn mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition duration-300 cursor-pointer ${theme.cta}`}
                            >
                              {t.candidates.voteFor} {firstName}
                              <ArrowRight className="h-4 w-4 transition duration-300 group-hover/btn:translate-x-1" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-semibold text-[#8d9cbd] cursor-not-allowed"
                            >
                              <Lock className="h-4 w-4" />
                              {t.candidates.votingClosed}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* How to vote */}
        <section
          id="how"
          className="relative scroll-mt-24 border-y border-white/10 bg-white/[0.02] py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              align="center"
              eyebrow={t.how.eyebrow}
              title={t.how.title}
              subtitle={t.how.subtitle}
            />

            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {[
                { icon: Vote, ...t.how.steps[0] },
                { icon: Award, ...t.how.steps[1] },
                { icon: Ticket, ...t.how.steps[2] },
              ].map((step, index) => {
                const StepIcon = step.icon;
                return (
                  <li key={step.title} className="relative">
                    <div className="flex items-center gap-4">
                      <span className="text-gold-gradient font-display text-5xl font-black leading-none">
                        0{index + 1}
                      </span>
                      <span className="h-px flex-1 bg-gradient-to-r from-[#f6c453]/50 to-transparent" />
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#f6c453]/30 bg-[#f6c453]/10 text-[#f6c453]">
                        <StepIcon className="h-5 w-5" />
                      </span>
                    </div>
                    <h3 className="mt-5 font-serif text-2xl font-bold text-white">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#a9b6d4]">
                      {step.text}
                    </p>
                  </li>
                );
              })}
            </ol>

            <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-[24px] border border-white/10 bg-[#071431]/70 px-5 py-5 text-center backdrop-blur sm:flex-row sm:px-6 sm:text-left">
              <p className="flex max-w-2xl items-start gap-3 text-sm leading-relaxed text-[#c7d2ea]">
                <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-[#f6c453]" />
                <span>
                  <strong className="font-semibold text-white">
                    {t.how.calloutBold}
                  </strong>{" "}
                  {t.how.calloutText}
                </span>
              </p>
              <a
                href="#candidates"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#f6c453]/35 bg-[#f6c453]/10 px-5 py-2.5 text-sm font-semibold text-[#ffe08a] transition hover:bg-[#f6c453]/20"
              >
                {t.how.findFavourite}
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative border-t border-white/10 bg-[#030918]/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#f6c453]/50 bg-white p-0.5">
              <img
                src="/images/pupl-logo.png"
                alt=""
                className="h-full w-full object-contain"
              />
            </span>
            <div className="text-center sm:text-left">
              <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#f8f5ee] sm:text-sm">
                PUPL King &amp; Queen 2027
              </p>
              <p className="mt-1 text-xs text-[#8d9cbd]">
                {t.footer.subtitle}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-[#a9b6d4]">
            <a href="#awards" className="transition hover:text-white">
              {t.nav.awards}
            </a>
            <a href="#candidates" className="transition hover:text-white">
              {t.nav.candidates}
            </a>
            <a href="#how" className="transition hover:text-white">
              {t.nav.how}
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 font-semibold text-[#ffe08a] transition hover:text-white"
            >
              <Settings className="h-3.5 w-3.5" />
              {t.footer.organizerPortal}
            </Link>
          </div>
        </div>
      </footer>

      {/* Vote modal */}
      {selectedContestant &&
        (() => {
          const modalTheme = themeFor(selectedContestant.division);
          const ModalDivisionIcon = modalTheme.icon;
          const paddedNumber = String(selectedContestant.number).padStart(2, "0");
          const isSuccess = feedback?.type === "success";

          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Vote for ${selectedContestant.name}`}
              onClick={() => setSelectedContestant(null)}
              className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#02060f]/80 p-0 backdrop-blur-md sm:p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="animate-pop relative my-auto w-full max-w-4xl overflow-hidden rounded-t-[28px] border border-white/10 bg-gradient-to-br from-[#0c2152] via-[#071636] to-[#050f28] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)] sm:rounded-[30px]"
              >
                <button
                  type="button"
                  onClick={() => setSelectedContestant(null)}
                  aria-label="Close ballot"
                  className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#030918]/60 text-[#c7d2ea] backdrop-blur transition hover:border-white/30 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>

                <div className="grid md:grid-cols-[0.85fr_1.15fr]">
                  {/* Contestant poster (desktop) */}
                  <div className="relative hidden min-h-[580px] overflow-hidden md:block">
                    <img
                      src={selectedContestant.imageUrl}
                      alt={selectedContestant.name}
                      className="absolute inset-0 h-full w-full object-cover object-top"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#030918] via-[#030918]/55 to-transparent" />
                    <div className="absolute left-5 top-5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-bold backdrop-blur-md ${modalTheme.chip}`}
                      >
                        #{paddedNumber} · {selectedContestant.division}
                      </span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-7">
                      <p
                        className={`text-[10px] font-bold uppercase tracking-[0.24em] ${modalTheme.label}`}
                      >
                        {selectedContestant.major}
                      </p>
                      <h3 className="mt-2 font-serif text-3xl font-bold leading-tight text-white">
                        {selectedContestant.name}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-[#c7d2ea]">
                        {selectedContestant.bio}
                      </p>
                    </div>
                  </div>

                  {/* Ballot */}
                  <div className="relative p-6 sm:p-8 md:p-9">
                    {/* Mobile contestant summary */}
                    <div className="mb-6 flex items-center gap-3.5 md:hidden">
                      <img
                        src={selectedContestant.imageUrl}
                        alt={selectedContestant.name}
                        className="h-16 w-16 shrink-0 rounded-2xl border border-white/15 object-cover"
                      />
                      <div className="min-w-0 pr-10">
                        <p
                          className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] ${modalTheme.label}`}
                        >
                          <ModalDivisionIcon className="h-3 w-3" />#
                          {paddedNumber} · {selectedContestant.major}
                        </p>
                        <h3 className="mt-1 truncate font-serif text-2xl font-bold text-white">
                          {selectedContestant.name}
                        </h3>
                      </div>
                    </div>

                    {isSuccess ? (
                      <div className="animate-fade-up flex flex-col items-center py-6 text-center md:py-10">
                        <div className="relative">
                          <div className="absolute inset-0 rounded-full bg-emerald-400/30 blur-xl" />
                          <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-emerald-300/40 bg-emerald-400/15 text-emerald-300">
                            <CheckCircle2 className="h-10 w-10" />
                          </div>
                        </div>
                        <p className="mt-6 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-[#f6c453]">
                          {t.modal.officialBallot}
                        </p>
                        <h2 className="mt-2 font-serif text-3xl font-bold text-white">
                          {t.modal.voteRecorded}
                        </h2>
                        <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#c7d2ea]">
                          {feedback?.message}
                        </p>
                        <div className="mt-7 flex w-full max-w-xs flex-col gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setFeedback(null);
                              setVoterCode("");
                            }}
                            className="btn-gold inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold transition cursor-pointer"
                          >
                            <Vote className="h-4 w-4" />
                            {t.modal.castAnother}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedContestant(null)}
                            className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-[#f8f5ee] transition hover:bg-white/10 cursor-pointer"
                          >
                            {t.modal.done}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="hidden md:block">
                          <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-[#f6c453]">
                            {t.modal.officialBallot}
                          </p>
                          <h2 className="mt-2 font-serif text-3xl font-bold text-white">
                            {t.modal.castYourVote}
                          </h2>
                        </div>

                        <form
                          onSubmit={handleVoteSubmit}
                          className="space-y-5 md:mt-6"
                        >
                          <fieldset>
                            <legend className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#a9b6d4]">
                              <span
                                className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold ${modalTheme.badgeNum}`}
                              >
                                1
                              </span>
                              {t.modal.chooseTitle}
                            </legend>
                            <div className="mt-3 grid gap-2.5">
                              {availableTitles.map((title) => {
                                const meta = TITLE_META[title];
                                const TitleIcon = meta.icon;
                                const active = selectedTitle === title;
                                return (
                                  <button
                                    key={title}
                                    type="button"
                                    onClick={() => setSelectedTitle(title)}
                                    aria-pressed={active}
                                    className={`flex w-full items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition duration-200 cursor-pointer ${
                                      active
                                        ? modalTheme.titleActive
                                        : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
                                    }`}
                                  >
                                    <span
                                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                                        active
                                          ? modalTheme.titleIconActive
                                          : "border-white/10 bg-white/[0.04] text-[#a9b6d4]"
                                      }`}
                                    >
                                      <TitleIcon className="h-5 w-5" />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span
                                        className={`block font-display text-sm font-bold uppercase tracking-[0.1em] ${
                                          active ? "text-white" : "text-[#e7ecf7]"
                                        }`}
                                      >
                                        {title}
                                      </span>
                                      <span className="mt-0.5 block text-xs text-[#a9b6d4]">
                                        {t.awards.blurbs[title]}
                                      </span>
                                    </span>
                                    <span
                                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                        active
                                          ? modalTheme.radioActive
                                          : "border-white/20"
                                      }`}
                                    >
                                      {active && <Check className="h-3.5 w-3.5" />}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </fieldset>

                          <div>
                            <label
                              htmlFor="voterCode"
                              className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#a9b6d4]"
                            >
                              <span
                                className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold ${modalTheme.badgeNum}`}
                              >
                                2
                              </span>
                              {t.modal.enterCode}
                            </label>
                            <div className="relative mt-3">
                              <Ticket className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#f6c453]/80" />
                              <input
                                id="voterCode"
                                type="text"
                                required
                                value={voterCode}
                                onChange={(e) =>
                                  setVoterCode(e.target.value.toUpperCase())
                                }
                                placeholder={t.modal.codePlaceholder}
                                autoComplete="off"
                                className="w-full rounded-2xl border border-white/10 bg-[#030918]/70 py-3.5 pl-11 pr-4 font-mono text-sm font-semibold uppercase tracking-[0.2em] text-white placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-[#69789b] transition focus:border-[#f6c453]/60 focus:outline-none focus:ring-2 focus:ring-[#f6c453]/25"
                              />
                            </div>
                            <p className="mt-2 text-xs leading-relaxed text-[#8d9cbd]">
                              {t.modal.codeHelp}
                            </p>
                          </div>

                          {feedback?.type === "error" && (
                            <div
                              role="alert"
                              className="flex items-start gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-400/10 p-3.5 text-xs leading-relaxed text-rose-200"
                            >
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                              <span>{feedback.message}</span>
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={submitting}
                            className="btn-gold group inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold transition duration-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                          >
                            {submitting ? (
                              <>
                                <LoaderCircle className="h-4 w-4 animate-spin" />
                                {t.modal.submitting}
                              </>
                            ) : (
                              <>
                                {t.modal.confirmPrefix} {selectedTitle}
                                <ArrowRight className="h-4 w-4 transition duration-300 group-hover:translate-x-1" />
                              </>
                            )}
                          </button>

                          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-[#8d9cbd]">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#f6c453]/80" />
                            {t.modal.footerNote}
                          </p>
                        </form>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}
