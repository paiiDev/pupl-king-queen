"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  Archive,
  Check,
  CheckCircle2,
  Crown,
  Download,
  ExternalLink,
  Flame,
  Gem,
  Hourglass,
  KeyRound,
  Languages,
  LogOut,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  Ticket,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { ALL_TITLES, FEMALE_TITLES } from "@/lib/award-titles";
import {
  MESSAGES,
  getLanguageSnapshot,
  getServerLanguageSnapshot,
  setLanguagePreference,
  subscribeToLanguage,
} from "@/lib/i18n";
import {
  downloadFinalResultsCsv,
  resetForNewEvent,
} from "@/lib/event-archive-service";
import {
  type VoterCodeFilter,
  type VoterCodeRecord,
  deleteUnusedVoterCodes,
  deleteVoterCodeById,
  filterVoterCodes,
  normalizeVoterCode,
} from "@/lib/voter-codes-service";

interface ContestantItem {
  id: number;
  number: number;
  name: string;
  division: string;
  major: string;
  bio: string;
  imageUrl: string;
  voteCount: number;
}

interface VoterCodeItem {
  id: number;
  code: string;
  isUsedForKing: boolean;
  isUsedForPrince: boolean;
  isUsedForMrPopular: boolean;
  isUsedForQueen: boolean;
  isUsedForPrincess: boolean;
  isUsedForMsPopular: boolean;
}

interface LeaderboardEntry {
  id: number;
  number: number;
  name: string;
  major: string;
  votes: number;
}

interface AdminDashboardClientProps {
  initialSettings: {
    eventTitle: string;
    isVotingOpen: boolean;
    showResults: boolean;
  };
  initialContestants: ContestantItem[];
  stats: {
    totalVotes: number;
    totalCodes: number;
    usedPerTitle: Record<string, number>;
  };
  recentCodes: VoterCodeItem[];
  codePrefixes?: string[];
  leaderboards: Record<string, LeaderboardEntry[]>;
  loadError?: string | null;
}

const FEMALE_TITLE_SET = new Set<string>(FEMALE_TITLES);

const fieldClass =
  "w-full rounded-2xl border border-white/10 bg-[#030918]/70 px-4 py-3 text-sm text-white placeholder:text-[#69789b] transition focus:border-[#f6c453]/60 focus:outline-none focus:ring-2 focus:ring-[#f6c453]/20";
const labelClass =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#a9b6d4]";

function ToggleSetting({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition cursor-pointer ${
        checked
          ? "border-[#f6c453]/35 bg-[#f6c453]/[0.07]"
          : "border-white/10 bg-[#030918]/50 hover:border-white/20"
      }`}
    >
      <span>
        <span className="block text-sm font-semibold text-white">{label}</span>
        <span className="mt-0.5 block text-[11px] leading-snug text-[#8d9cbd]">
          {description}
        </span>
      </span>
      <span
        aria-hidden
        className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
          checked
            ? "border-[#f6c453]/60 bg-gradient-to-r from-[#f6c453] to-[#e0a62e]"
            : "border-white/15 bg-white/10"
        }`}
      >
        <span
          className={`absolute top-1/2 h-[18px] w-[18px] -translate-y-1/2 rounded-full bg-white shadow transition-all ${
            checked ? "left-[21px]" : "left-[3px]"
          }`}
        />
      </span>
    </button>
  );
}

export default function AdminDashboardClient({
  initialSettings,
  initialContestants,
  stats,
  recentCodes,
  codePrefixes = [],
  leaderboards,
  loadError,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const lang = useSyncExternalStore(
    subscribeToLanguage,
    getLanguageSnapshot,
    getServerLanguageSnapshot
  );
  const t = MESSAGES[lang].admin;

  const [settings, setSettings] = useState(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [contestantModalOpen, setContestantModalOpen] = useState(false);
  const [editingContestant, setEditingContestant] =
    useState<ContestantItem | null>(null);
  const [cNumber, setCNumber] = useState("1");
  const [cName, setCName] = useState("");
  const [cDivision, setCDivision] = useState<"Male" | "Female">("Male");
  const [cMajor, setCMajor] = useState("");
  const [cBio, setCBio] = useState("");
  const [cImageUrl, setCImageUrl] = useState("");
  const [cPhotoFile, setCPhotoFile] = useState<File | null>(null);
  const [savingContestant, setSavingContestant] = useState(false);

  const [prefix, setPrefix] = useState("UNI");
  const [codeCount, setCodeCount] = useState("50");
  const [generatingCodes, setGeneratingCodes] = useState(false);
  const [exportPrefix, setExportPrefix] = useState<string>("ALL");
  const [extraPrefixes, setExtraPrefixes] = useState<string[]>([]);

  const activeContestants = initialContestants;
  const activeStats = stats;
  const activeLeaderboards = leaderboards;

  const voterCodes = useMemo(
    () => recentCodes.map(normalizeVoterCode),
    [recentCodes]
  );
  const [codeFilter, setCodeFilter] = useState<VoterCodeFilter>("all");
  const [deleteUnusedModalOpen, setDeleteUnusedModalOpen] = useState(false);
  const [deletingUnused, setDeletingUnused] = useState(false);
  const [deletingCodeId, setDeletingCodeId] = useState<number | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");
  const [resettingEvent, setResettingEvent] = useState(false);

  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!contestantModalOpen && !deleteUnusedModalOpen && !resetModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setContestantModalOpen(false);
        setDeleteUnusedModalOpen(false);
        setResetModalOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [contestantModalOpen, deleteUnusedModalOpen, resetModalOpen]);

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        showToast("success", "Event settings updated.");
        router.refresh();
      } else {
        showToast("error", "Failed to update settings.");
      }
    } finally {
      setSavingSettings(false);
    }
  }

  function openAddContestant() {
    setEditingContestant(null);
    setCNumber("1");
    setCName("");
    setCDivision("Male");
    setCMajor("");
    setCBio("");
    setCImageUrl("");
    setCPhotoFile(null);
    setContestantModalOpen(true);
  }

  function openEditContestant(c: ContestantItem) {
    setEditingContestant(c);
    setCNumber(String(c.number));
    setCName(c.name);
    setCDivision(c.division === "Female" ? "Female" : "Male");
    setCMajor(c.major);
    setCBio(c.bio);
    setCImageUrl(c.imageUrl);
    setCPhotoFile(null);
    setContestantModalOpen(true);
  }

  async function handleSaveContestant(e: React.FormEvent) {
    e.preventDefault();
    setSavingContestant(true);
    try {
      const formData = new FormData();
      formData.append("number", cNumber);
      formData.append("name", cName);
      formData.append("division", cDivision);
      formData.append("major", cMajor);
      formData.append("bio", cBio);
      formData.append("imageUrl", cImageUrl);
      if (cPhotoFile) {
        formData.append("photo", cPhotoFile);
      }

      const url = editingContestant
        ? `/api/admin/contestants/${editingContestant.id}`
        : "/api/admin/contestants";
      const method = editingContestant ? "PUT" : "POST";

      const res = await fetch(url, { method, body: formData });
      const data = await res.json();
      if (res.ok) {
        setContestantModalOpen(false);
        showToast(
          "success",
          editingContestant ? "Contestant updated." : "Contestant added."
        );
        router.refresh();
      } else {
        showToast("error", data.error || "Failed to save contestant.");
      }
    } finally {
      setSavingContestant(false);
    }
  }

  async function handleDeleteContestant(c: ContestantItem) {
    if (!confirm(`Delete ${c.name}? This will also remove their votes.`)) return;
    const res = await fetch(`/api/admin/contestants/${c.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("success", `Deleted ${c.name}.`);
      router.refresh();
    } else {
      showToast("error", "Failed to delete contestant.");
    }
  }

  async function handleGenerateCodes(e: React.FormEvent) {
    e.preventDefault();
    setGeneratingCodes(true);
    try {
      const res = await fetch("/api/admin/codes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prefix,
          count: Number(codeCount),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const generatedPrefix =
          typeof data.prefix === "string" && data.prefix
            ? data.prefix
            : prefix.trim().toUpperCase();
        if (generatedPrefix) {
          setExtraPrefixes((prev) =>
            prev.includes(generatedPrefix) ? prev : [...prev, generatedPrefix]
          );
          setExportPrefix(generatedPrefix);
        }
        showToast("success", `Generated ${data.createdCount} voter codes.`);
        router.refresh();
      } else {
        showToast("error", data.error || "Failed to generate codes.");
      }
    } finally {
      setGeneratingCodes(false);
    }
  }

  const availablePrefixes = useMemo(() => {
    const set = new Set<string>(codePrefixes);
    for (const p of extraPrefixes) {
      set.add(p);
    }
    return Array.from(set).sort();
  }, [codePrefixes, extraPrefixes]);

  const exportCsvHref =
    exportPrefix && exportPrefix !== "ALL"
      ? `/api/admin/codes/export?prefix=${encodeURIComponent(exportPrefix)}`
      : "/api/admin/codes/export";

  const filteredVoterCodes = useMemo(
    () => filterVoterCodes(voterCodes, codeFilter),
    [voterCodes, codeFilter]
  );

  const usedCodesCount = useMemo(
    () => voterCodes.filter((c) => c.isUsed).length,
    [voterCodes]
  );

  const unusedCodesCount = voterCodes.length - usedCodesCount;

  async function handleConfirmDeleteUnusedCodes() {
    setDeletingUnused(true);
    try {
      const { deletedCount, error } = await deleteUnusedVoterCodes();
      if (error) {
        showToast("error", error);
        return;
      }
      setDeleteUnusedModalOpen(false);
      if (deletedCount > 0) {
        showToast(
          "success",
          `Deleted ${deletedCount} unused voter code${deletedCount === 1 ? "" : "s"}.`
        );
        router.refresh();
      } else {
        showToast("error", "No unused voter codes to delete.");
      }
    } finally {
      setDeletingUnused(false);
    }
  }

  async function handleDeleteSingleCode(vc: VoterCodeRecord) {
    if (vc.isUsed || deletingCodeId === vc.id) return;
    setDeletingCodeId(vc.id);
    try {
      const { deleted, error } = await deleteVoterCodeById(vc.id);
      if (error) {
        showToast("error", error);
        return;
      }
      if (deleted) {
        showToast("success", `Deleted unused code ${vc.code}.`);
        router.refresh();
      }
    } finally {
      setDeletingCodeId(null);
    }
  }

  function handleExportFinalResults() {
    downloadFinalResultsCsv(activeContestants, activeLeaderboards);
    showToast("success", t.exportSuccessToast);
  }

  async function handleConfirmResetEvent() {
    if (resetConfirmText.trim() !== "RESET") return;
    setResettingEvent(true);
    try {
      const { success, error } = await resetForNewEvent();
      if (!success) {
        showToast("error", error || "Failed to reset event data.");
        return;
      }
      setResetModalOpen(false);
      setResetConfirmText("");
      showToast("success", t.resetSuccessToast);
      router.refresh();
    } finally {
      setResettingEvent(false);
    }
  }

  const totalUsed = ALL_TITLES.reduce(
    (sum, title) => sum + (activeStats.usedPerTitle[title] ?? 0),
    0
  );

  const hottest = ALL_TITLES.reduce<{
    title: string;
    rows: LeaderboardEntry[];
    votes: number;
  } | null>((best, title) => {
    const rows = activeLeaderboards[title] ?? [];
    const votes = rows.reduce((sum, row) => sum + row.votes, 0);
    if (!best || votes > best.votes) return { title, rows, votes };
    return best;
  }, null);

  return (
    <div className="min-h-screen text-[#f8f5ee]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#040b1e]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 lg:px-8">
          <Link href="/" className="group flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#f6c453]/70 bg-white p-0.5 shadow-[0_0_24px_-6px_rgba(246,196,83,0.55)] transition duration-300 group-hover:scale-105">
              <img
                src="/images/pupl-logo.png"
                alt="Polytechnic University (Panglong) crest"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block font-display text-[9px] font-bold uppercase tracking-[0.3em] text-[#f6c453] sm:text-[10px]">
                {t.consoleLabel}
              </span>
              <span className="mt-1 block truncate font-serif text-base font-bold text-white sm:text-lg">
                {settings.eventTitle}
              </span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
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
              className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold md:inline-flex ${
                settings.isVotingOpen
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                  : "border-rose-400/30 bg-rose-400/10 text-rose-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  settings.isVotingOpen ? "bg-emerald-400" : "bg-rose-400"
                }`}
              />
              {settings.isVotingOpen ? t.votingLive : t.votingClosed}
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#f6c453]/30 bg-[#f6c453]/10 px-3 py-2 text-xs font-semibold text-[#ffe08a] transition hover:bg-[#f6c453]/20 sm:px-3.5"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.publicPage}</span>
              <span className="sm:hidden">{t.siteShort}</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-400/20 cursor-pointer sm:px-3.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t.logout}
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`animate-toast-in fixed bottom-5 right-5 z-[60] flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium shadow-2xl backdrop-blur-xl ${
            toast.type === "success"
              ? "border-emerald-400/30 bg-[#06251f]/95 text-emerald-100"
              : "border-rose-400/30 bg-[#2a0d18]/95 text-rose-100"
          }`}
        >
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
              toast.type === "success"
                ? "bg-emerald-400/20 text-emerald-300"
                : "bg-rose-400/20 text-rose-300"
            }`}
          >
            {toast.type === "success" ? (
              <Check className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
          </span>
          {toast.message}
        </div>
      )}

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {loadError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 text-sm text-rose-100"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
              <span>Failed to load dashboard data from Supabase: {loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="rounded-full border border-rose-300/35 bg-rose-500/20 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500/30 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Page intro */}
        <section className="animate-fade-up flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-[10px] font-bold uppercase tracking-[0.32em] text-[#f6c453]">
              {t.overview}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-bold text-white sm:text-4xl">
              {t.controlRoom}
            </h1>
            <p className="mt-2 text-sm text-[#a9b6d4]">
              {t.controlRoomSub}
            </p>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#c7d2ea]">
              <Users className="h-3.5 w-3.5 text-[#f6c453]" />
              {activeContestants.length} {t.contestantsCount}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#c7d2ea]">
              <Trophy className="h-3.5 w-3.5 text-[#f6c453]" />
              {ALL_TITLES.length} {t.titlesCount}
            </span>
          </div>
        </section>

        {/* Stats */}
        <section className="animate-fade-up grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="panel relative overflow-hidden p-5">
            <div
              aria-hidden
              className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#f6c453]/10 blur-2xl"
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8d9cbd]">
                {t.totalVotesCast}
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#f6c453]/25 bg-[#f6c453]/10 text-[#f6c453]">
                <Trophy className="h-5 w-5" />
              </span>
            </div>
            <div className="mt-3 font-display text-4xl font-bold text-white">
              {activeStats.totalVotes}
            </div>
            <p className="mt-1.5 text-xs text-[#8d9cbd]">
              {t.acrossTitles}
            </p>
          </div>

          <div className="panel relative overflow-hidden p-5">
            <div
              aria-hidden
              className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#5cc8ff]/10 blur-2xl"
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8d9cbd]">
                {t.voterCodesIssued}
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#5cc8ff]/25 bg-[#5cc8ff]/10 text-[#7dd3fc]">
                <Ticket className="h-5 w-5" />
              </span>
            </div>
            <div className="mt-3 font-display text-4xl font-bold text-white">
              {activeStats.totalCodes}
            </div>
            <p className="mt-1.5 text-xs text-[#8d9cbd]">
              {totalUsed} {t.ballotsRedeemed}
            </p>
          </div>

          <div className="panel relative overflow-hidden p-5">
            <div
              aria-hidden
              className={`absolute -right-8 -top-10 h-32 w-32 rounded-full blur-2xl ${
                settings.isVotingOpen ? "bg-emerald-400/10" : "bg-rose-400/10"
              }`}
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8d9cbd]">
                {t.votingStatus}
              </span>
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-2xl border ${
                  settings.isVotingOpen
                    ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
                    : "border-rose-400/25 bg-rose-400/10 text-rose-300"
                }`}
              >
                <Activity className="h-5 w-5" />
              </span>
            </div>
            <div className="mt-3 flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                {settings.isVotingOpen && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                )}
                <span
                  className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                    settings.isVotingOpen ? "bg-emerald-400" : "bg-rose-400"
                  }`}
                />
              </span>
              <span
                className={`font-serif text-2xl font-bold ${
                  settings.isVotingOpen ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {settings.isVotingOpen ? t.votingIsLive : t.votingIsClosed}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#8d9cbd]">
              {settings.showResults ? t.publicResultsVisible : t.publicResultsHidden}
            </p>
          </div>

          <div className="panel relative overflow-hidden p-5">
            <div
              aria-hidden
              className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#f3a3c2]/10 blur-2xl"
            />
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8d9cbd]">
                {t.hottestRace}
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#f3a3c2]/25 bg-[#f3a3c2]/10 text-[#f6b0cb]">
                <Flame className="h-5 w-5" />
              </span>
            </div>
            {hottest && hottest.votes > 0 && hottest.rows[0] ? (
              <>
                <div className="mt-3 font-serif text-2xl font-bold text-white">
                  {hottest.title}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8d9cbd]">
                  {t.ledBy}{" "}
                  <span className="font-semibold text-[#ffe08a]">
                    #{hottest.rows[0].number} {hottest.rows[0].name}
                  </span>{" "}
                  · {hottest.votes}{" "}
                  {hottest.votes === 1 ? t.voteWord : t.votesWord} {t.castWord}
                </p>
              </>
            ) : (
              <>
                <div className="mt-3 font-serif text-2xl font-bold text-white">
                  {t.allQuiet}
                </div>
                <p className="mt-1.5 text-xs text-[#8d9cbd]">
                  {t.noBallotsYet}
                </p>
              </>
            )}
          </div>
        </section>

        {/* Code usage by title */}
        <section className="panel animate-fade-up p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#f6c453]/25 bg-[#f6c453]/10 text-[#f6c453]">
                <KeyRound className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  {t.codeUsageByTitle}
                </h2>
                <p className="mt-0.5 text-xs text-[#8d9cbd]">
                  {t.codeUsageSub}
                </p>
              </div>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-[#c7d2ea]">
              {totalUsed} / {activeStats.totalCodes * ALL_TITLES.length} {t.ballotsUnit}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {ALL_TITLES.map((title) => {
              const used = activeStats.usedPerTitle[title] ?? 0;
              const pct =
                activeStats.totalCodes > 0
                  ? Math.min(100, Math.round((used / activeStats.totalCodes) * 100))
                  : 0;
              const female = FEMALE_TITLE_SET.has(title);
              return (
                <div
                  key={title}
                  className="rounded-2xl border border-white/10 bg-[#030918]/55 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-[#c7d2ea]">
                      {title}
                    </span>
                    <span
                      className={`font-display text-base font-bold ${
                        female ? "text-[#f6b0cb]" : "text-[#f6c453]"
                      }`}
                    >
                      {used}
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        female
                          ? "bg-gradient-to-r from-[#c86f96] to-[#ffd6e6]"
                          : "bg-gradient-to-r from-[#c88f22] to-[#ffe08a]"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[10px] text-[#8d9cbd]">
                    {pct}% {t.ofIssuedCodes}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Event Settings & Voter Code Generator */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
          {/* Event Settings */}
          <form onSubmit={handleSaveSettings} className="panel p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#f6c453]/25 bg-[#f6c453]/10 text-[#f6c453]">
                <Settings className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[#f6c453]">
                  {t.configuration}
                </p>
                <h2 className="font-serif text-2xl font-bold text-white">
                  {t.eventSettings}
                </h2>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="eventTitle" className={labelClass}>
                  {t.eventTitleLabel}
                </label>
                <input
                  id="eventTitle"
                  type="text"
                  value={settings.eventTitle}
                  onChange={(e) =>
                    setSettings({ ...settings, eventTitle: e.target.value })
                  }
                  className={fieldClass}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleSetting
                  label={t.votingOpenLabel}
                  description={t.votingOpenDesc}
                  checked={settings.isVotingOpen}
                  onChange={(value) =>
                    setSettings({ ...settings, isVotingOpen: value })
                  }
                />
                <ToggleSetting
                  label={t.showResultsLabel}
                  description={t.showResultsDesc}
                  checked={settings.showResults}
                  onChange={(value) =>
                    setSettings({ ...settings, showResults: value })
                  }
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="btn-gold inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold transition duration-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                <Check className="h-4 w-4" />
                {savingSettings ? t.saving : t.saveSettings}
              </button>
            </div>
          </form>

          {/* Voter Code Generator */}
          <div className="panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#5cc8ff]/25 bg-[#5cc8ff]/10 text-[#7dd3fc]">
                  <Ticket className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[#7dd3fc]">
                    {t.ballotsEyebrow}
                  </p>
                  <h2 className="font-serif text-2xl font-bold text-white">
                    {t.voterCodesTitle}
                  </h2>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Export prefix filter"
                  value={exportPrefix}
                  onChange={(e) => setExportPrefix(e.target.value)}
                  className="rounded-full border border-white/10 bg-[#030918]/80 px-3 py-2 font-mono text-xs font-semibold text-[#e7ecf7] transition focus:border-[#f6c453]/50 focus:outline-none [&>option]:bg-[#071431] [&>option]:text-white cursor-pointer"
                >
                  <option value="ALL">{t.allPrefixes}</option>
                  {availablePrefixes.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <a
                  href={exportCsvHref}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-[#e7ecf7] transition hover:border-[#f6c453]/40 hover:bg-[#f6c453]/10 hover:text-[#ffe08a]"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t.exportCsv}
                </a>
              </div>
            </div>

            <form
              onSubmit={handleGenerateCodes}
              className="mt-5 grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
            >
              <div>
                <label htmlFor="codePrefix" className={labelClass}>
                  {t.prefixLabel}
                </label>
                <input
                  id="codePrefix"
                  type="text"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                  className={`${fieldClass} font-mono uppercase tracking-wider`}
                />
              </div>
              <div>
                <label htmlFor="codeCount" className={labelClass}>
                  {t.countLabel}
                </label>
                <input
                  id="codeCount"
                  type="number"
                  min={1}
                  max={5000}
                  value={codeCount}
                  onChange={(e) => setCodeCount(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <button
                type="submit"
                disabled={generatingCodes}
                className="btn-gold inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold transition duration-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                {generatingCodes ? t.generating : t.generate}
              </button>
            </form>

            <div className="mt-4 grid gap-2 rounded-2xl border border-white/10 bg-[#030918]/50 p-4 text-xs text-[#8d9cbd] sm:grid-cols-2">
              <p className="flex items-center gap-2">
                <Ticket className="h-3.5 w-3.5 shrink-0 text-[#f6c453]" />
                <span>
                  <span className="font-semibold text-white">{activeStats.totalCodes}</span>{" "}
                  {t.codesIssuedTotal}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                <span>
                  {t.codesUnlockPrefix}{" "}
                  <span className="font-semibold text-white">{t.codesUnlockHighlight}</span>
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* Live Leaderboards */}
        <section className="panel p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#f6c453]/25 bg-[#f6c453]/10 text-[#f6c453]">
              <Trophy className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[#f6c453]">
                {t.standings}
              </p>
              <h2 className="font-serif text-2xl font-bold text-white">
                {t.liveLeaderboards}
              </h2>
              <p className="mt-0.5 text-xs text-[#8d9cbd]">
                {t.liveLeaderboardsSub}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {ALL_TITLES.map((title) => {
              const rows = activeLeaderboards[title] ?? [];
              const female = FEMALE_TITLE_SET.has(title);
              const TitleIcon = female ? Gem : Crown;
              const total = rows.reduce((sum, row) => sum + row.votes, 0);
              const max = rows[0]?.votes ?? 0;
              return (
                <div
                  key={title}
                  className="rounded-2xl border border-white/10 bg-[#030918]/55 p-4 transition hover:border-white/20"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.14em] text-[#f8f5ee]">
                      <TitleIcon
                        className={`h-4 w-4 ${
                          female ? "text-[#f6b0cb]" : "text-[#f6c453]"
                        }`}
                      />
                      {title}
                    </h3>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-[#a9b6d4]">
                      {total} {total === 1 ? t.voteWord : t.votesWord}
                    </span>
                  </div>

                  {rows.length === 0 ? (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-white/10 px-3 py-3 text-xs text-[#8d9cbd]">
                      <Hourglass className="h-3.5 w-3.5 shrink-0" />
                      {t.noVotesLeader}
                    </div>
                  ) : (
                    <ol className="mt-4 space-y-3.5">
                      {rows.map((entry, idx) => {
                        const pct =
                          max > 0
                            ? Math.max(8, Math.round((entry.votes / max) * 100))
                            : 0;
                        return (
                          <li key={entry.id}>
                            <div className="flex items-center gap-3">
                              <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-bold ${
                                  idx === 0
                                    ? female
                                      ? "bg-gradient-to-b from-[#ffd6e6] to-[#c86f96] text-[#2a0f1a]"
                                      : "bg-gradient-to-b from-[#ffe9a8] to-[#d99a24] text-[#1a1206]"
                                    : "border border-white/10 bg-white/[0.04] text-[#a9b6d4]"
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline justify-between gap-2">
                                  <p className="truncate text-sm font-semibold text-white">
                                    <span className="mr-1 font-mono text-[11px] text-[#8d9cbd]">
                                      #{entry.number}
                                    </span>
                                    {entry.name}
                                  </p>
                                  <span className="shrink-0 font-display text-sm font-bold text-white">
                                    {entry.votes}
                                  </span>
                                </div>
                                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                                  <div
                                    className={`h-full rounded-full transition-all duration-700 ${
                                      female
                                        ? "bg-gradient-to-r from-[#c86f96] to-[#ffd6e6]"
                                        : "bg-gradient-to-r from-[#c88f22] to-[#ffe08a]"
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Contestants Management */}
        <section className="panel p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#f6c453]/25 bg-[#f6c453]/10 text-[#f6c453]">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[#f6c453]">
                  {t.roster}
                </p>
                <h2 className="font-serif text-2xl font-bold text-white">
                  {t.contestantsHeading}{" "}
                  <span className="font-sans text-base font-semibold text-[#8d9cbd]">
                    ({activeContestants.length})
                  </span>
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={openAddContestant}
              className="btn-gold inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold transition duration-300 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {t.addContestant}
            </button>
          </div>

          <div className="relative mt-5 overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.16em] text-[#8d9cbd]">
                  <th className="pb-3 pr-4 font-semibold">{t.colCandidate}</th>
                  <th className="pb-3 pr-4 font-semibold">{t.colDivision}</th>
                  <th className="pb-3 pr-4 font-semibold">{t.colMajor}</th>
                  <th className="pb-3 pr-4 text-right font-semibold">{t.colTotalVotes}</th>
                  <th className="pb-3 text-right font-semibold">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {activeContestants.map((c) => {
                  const female = c.division === "Female";
                  return (
                    <tr key={c.id} className="transition hover:bg-white/[0.03]">
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#0a1a40]">
                            <img
                              src={c.imageUrl}
                              alt=""
                              className="h-full w-full object-cover object-top"
                            />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-semibold text-white">
                              {c.name}
                            </span>
                            <span className="mt-0.5 block font-mono text-[11px] font-semibold text-[#f6c453]">
                              No. {String(c.number).padStart(2, "0")}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                            female
                              ? "border-[#f3a3c2]/30 bg-[#f3a3c2]/10 text-[#f9c5d8]"
                              : "border-[#f6c453]/30 bg-[#f6c453]/10 text-[#ffe08a]"
                          }`}
                        >
                          {female ? (
                            <Gem className="h-3 w-3" />
                          ) : (
                            <Crown className="h-3 w-3" />
                          )}
                          {female ? t.divisionFemale : t.divisionMale}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-[#c7d2ea]">{c.major}</td>
                      <td className="py-3.5 pr-4 text-right font-display text-base font-bold text-white">
                        {c.voteCount}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditContestant(c)}
                            aria-label={`Edit ${c.name}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-[#e7ecf7] transition hover:border-[#f6c453]/40 hover:bg-[#f6c453]/10 hover:text-[#ffe08a] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteContestant(c)}
                            aria-label={`Delete ${c.name}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-400/20 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {initialContestants.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 text-center text-sm text-[#8d9cbd]"
                    >
                      No contestants yet. Add your first candidate to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Voter Codes */}
        <section className="panel p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#f3a3c2]/25 bg-[#f3a3c2]/10 text-[#f6b0cb]">
                <KeyRound className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[#f6b0cb]">
                  {t.ballotActivity}
                </p>
                <h2 className="font-serif text-2xl font-bold text-white">
                  {t.recentVoterCodes}
                </h2>
                <p className="mt-0.5 text-xs text-[#8d9cbd]">
                  {t.recentVoterCodesSub}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-4 text-[11px] font-medium text-[#a9b6d4]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/15 text-emerald-300">
                    <Check className="h-3 w-3" />
                  </span>
                  {t.usedLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]">
                    <Minus className="h-3 w-3 text-[#5f7096]" />
                  </span>
                  {t.unusedLabel}
                </span>
              </div>
              <button
                type="button"
                disabled={unusedCodesCount === 0}
                onClick={() => setDeleteUnusedModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:border-rose-400/50 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.deleteUnusedCodes}
              </button>
            </div>
          </div>

          {/* Filter Tabs Bar */}
          <div
            role="tablist"
            aria-label="Filter voter codes"
            className="mt-5 inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-[#030918]/60 p-1.5"
          >
            {(
              [
                { key: "all", label: t.filterAll, count: voterCodes.length },
                { key: "used", label: t.filterUsed, count: usedCodesCount },
                { key: "unused", label: t.filterUnused, count: unusedCodesCount },
              ] as const
            ).map((tab) => {
              const active = codeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCodeFilter(tab.key)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[#f6c453] text-[#050f28] shadow-sm"
                      : "text-[#a9b6d4] hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active
                        ? "bg-[#050f28]/15 text-[#050f28]"
                        : "bg-white/10 text-[#cbd5e1]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative mt-4 overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.14em] text-[#8d9cbd]">
                  <th className="pb-3 pr-4 font-semibold">{t.colCode}</th>
                  <th className="pb-3 pr-3 font-semibold">King</th>
                  <th className="pb-3 pr-3 font-semibold">Prince</th>
                  <th className="pb-3 pr-3 font-semibold">Mr. Pop.</th>
                  <th className="pb-3 pr-3 font-semibold">Queen</th>
                  <th className="pb-3 pr-3 font-semibold">Princess</th>
                  <th className="pb-3 pr-3 font-semibold">Ms. Pop.</th>
                  <th className="pb-3 text-right font-semibold">{t.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredVoterCodes.map((vc) => (
                  <tr key={vc.id} className="transition hover:bg-white/[0.03]">
                    <td className="py-3 pr-4 font-mono text-[13px] font-semibold tracking-wider text-[#ffe08a]">
                      {vc.code}
                    </td>
                    {[
                      { title: "King", used: vc.isUsedForKing },
                      { title: "Prince", used: vc.isUsedForPrince },
                      { title: "Mr. Popular", used: vc.isUsedForMrPopular },
                      { title: "Queen", used: vc.isUsedForQueen },
                      { title: "Princess", used: vc.isUsedForPrincess },
                      { title: "Ms. Popular", used: vc.isUsedForMsPopular },
                    ].map((cell) => (
                      <td key={cell.title} className="py-3 pr-3">
                        {cell.used ? (
                          <span
                            title={`${cell.title}: used`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span className="sr-only">{cell.title} used</span>
                          </span>
                        ) : (
                          <span
                            title={`${cell.title}: unused`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]"
                          >
                            <Minus className="h-3 w-3 text-[#5f7096]" />
                            <span className="sr-only">{cell.title} unused</span>
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={vc.isUsed || deletingCodeId === vc.id}
                        onClick={() => handleDeleteSingleCode(vc)}
                        title={
                          vc.isUsed
                            ? "Used codes cannot be deleted"
                            : `Delete unused code ${vc.code}`
                        }
                        aria-label={
                          vc.isUsed
                            ? `Cannot delete used code ${vc.code}`
                            : `Delete unused code ${vc.code}`
                        }
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-[#a9b6d4] transition enabled:cursor-pointer enabled:hover:border-rose-400/40 enabled:hover:bg-rose-500/15 enabled:hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredVoterCodes.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center text-sm text-[#8d9cbd]"
                    >
                      {codeFilter === "used"
                        ? t.emptyUsedCodes
                        : codeFilter === "unused"
                        ? t.emptyUnusedCodes
                        : t.emptyAllCodes}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Event Archive & Reset */}
        <section className="panel p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#f6c453]/25 bg-[#f6c453]/10 text-[#f6c453]">
                <Archive className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[#f6c453]">
                  {t.archiveEyebrow}
                </p>
                <h2 className="font-serif text-2xl font-bold text-white">
                  {t.archiveTitle}
                </h2>
                <p className="mt-1 text-xs text-[#8d9cbd]">{t.archiveSub}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleExportFinalResults}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#f6c453]/35 bg-[#f6c453]/10 px-4 py-2.5 text-sm font-semibold text-[#ffe08a] transition hover:bg-[#f6c453]/20 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                {t.exportFinalResults}
              </button>
              <button
                type="button"
                onClick={() => {
                  setResetConfirmText("");
                  setResetModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                {t.resetForNewEvent}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Reset for New Event Confirmation Modal */}
      {resetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.resetModalTitle}
          onClick={() => setResetModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#02060f]/80 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-pop relative my-auto w-full max-w-md overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-b from-[#0c2152] via-[#071636] to-[#050f28] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-rose-300">
                  <RotateCcw className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-rose-300">
                    {t.resetModalEyebrow}
                  </p>
                  <h3 className="font-serif text-xl font-bold text-white">
                    {t.resetModalTitle}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-[#a9b6d4] transition hover:border-white/30 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-6">
              <p className="text-sm leading-relaxed text-[#cbd5e1]">
                {t.resetModalWarning}
              </p>

              <div>
                <label htmlFor="resetConfirmInput" className={labelClass}>
                  {t.resetTypeLabel}
                </label>
                <input
                  id="resetConfirmInput"
                  type="text"
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  placeholder={t.resetPlaceholder}
                  autoComplete="off"
                  className={`${fieldClass} font-mono uppercase tracking-wider`}
                />
              </div>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setResetModalOpen(false)}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-[#f8f5ee] transition hover:bg-white/10 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  disabled={resetConfirmText.trim() !== "RESET" || resettingEvent}
                  onClick={handleConfirmResetEvent}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/20 px-6 py-3 text-sm font-bold text-rose-100 transition hover:bg-rose-500/30 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  {resettingEvent ? t.saving : t.resetConfirmBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Unused Codes Confirmation Modal */}
      {deleteUnusedModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete unused voter codes"
          onClick={() => setDeleteUnusedModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#02060f]/80 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-pop relative my-auto w-full max-w-md overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-b from-[#0c2152] via-[#071636] to-[#050f28] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-rose-300">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-rose-300">
                    {t.confirmDeletion}
                  </p>
                  <h3 className="font-serif text-xl font-bold text-white">
                    {t.deleteUnusedCodes}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteUnusedModalOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-[#a9b6d4] transition hover:border-white/30 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-6">
              <p className="text-sm leading-relaxed text-[#cbd5e1]">
                {t.deleteUnusedBody1}{" "}
                <span className="font-semibold text-white">
                  {unusedCodesCount} {t.deleteUnusedBody2}
                  {lang === "en" && unusedCodesCount !== 1 ? "s" : ""}
                </span>
                {t.deleteUnusedBody3}{" "}
                <span className="font-semibold text-emerald-300">
                  {usedCodesCount} {t.deleteUnusedBody4}
                  {lang === "en" && usedCodesCount !== 1 ? "s" : ""}
                </span>{" "}
                {t.deleteUnusedBody5}
              </p>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setDeleteUnusedModalOpen(false)}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-[#f8f5ee] transition hover:bg-white/10 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  disabled={deletingUnused}
                  onClick={handleConfirmDeleteUnusedCodes}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/20 px-6 py-3 text-sm font-bold text-rose-100 transition hover:bg-rose-500/30 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  {deletingUnused ? t.saving : t.deleteUnusedCodes}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contestant Add/Edit Modal */}
      {contestantModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingContestant ? "Edit contestant" : "Add contestant"}
          onClick={() => setContestantModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#02060f]/80 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-pop relative my-auto w-full max-w-xl overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-b from-[#0c2152] via-[#071636] to-[#050f28] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#f6c453]/30 bg-[#f6c453]/10 text-[#f6c453]">
                  {editingContestant ? (
                    <Pencil className="h-4 w-4" />
                  ) : (
                    <Plus className="h-5 w-5" />
                  )}
                </span>
                <div>
                  <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[#f6c453]">
                    {editingContestant ? t.updateCandidate : t.newCandidate}
                  </p>
                  <h3 className="font-serif text-2xl font-bold text-white">
                    {editingContestant ? t.editContestant : t.addContestantTitle}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setContestantModalOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-[#a9b6d4] transition hover:border-white/30 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveContestant} className="space-y-4 px-6 py-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cNumber" className={labelClass}>
                    {t.numberLabel}
                  </label>
                  <input
                    id="cNumber"
                    type="number"
                    min={1}
                    required
                    value={cNumber}
                    onChange={(e) => setCNumber(e.target.value)}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="cDivision" className={labelClass}>
                    {t.divisionLabel}
                  </label>
                  <select
                    id="cDivision"
                    value={cDivision}
                    onChange={(e) =>
                      setCDivision(
                        e.target.value === "Female" ? "Female" : "Male"
                      )
                    }
                    className={`${fieldClass} [&>option]:bg-[#071431] [&>option]:text-white`}
                  >
                    <option value="Male">{t.divisionMale}</option>
                    <option value="Female">{t.divisionFemale}</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cName" className={labelClass}>
                    {t.fullNameLabel}
                  </label>
                  <input
                    id="cName"
                    type="text"
                    required
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="cMajor" className={labelClass}>
                    {t.majorLabel}
                  </label>
                  <input
                    id="cMajor"
                    type="text"
                    required
                    value={cMajor}
                    onChange={(e) => setCMajor(e.target.value)}
                    className={fieldClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cBio" className={labelClass}>
                  {t.bioLabel}
                </label>
                <textarea
                  id="cBio"
                  rows={3}
                  value={cBio}
                  onChange={(e) => setCBio(e.target.value)}
                  className={`${fieldClass} resize-none`}
                />
              </div>

              <div>
                <label htmlFor="cImageUrl" className={labelClass}>
                  {t.imageUrlLabel}
                </label>
                <input
                  id="cImageUrl"
                  type="text"
                  value={cImageUrl}
                  onChange={(e) => setCImageUrl(e.target.value)}
                  placeholder="/images/male-1.svg"
                  className={`${fieldClass} font-mono text-xs`}
                />
              </div>

              <div>
                <label htmlFor="cPhoto" className={labelClass}>
                  {t.uploadPhotoLabel}
                </label>
                <input
                  id="cPhoto"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.svg"
                  onChange={(e) => setCPhotoFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-2xl border border-dashed border-white/15 bg-[#030918]/50 p-2 text-xs text-[#8d9cbd] file:mr-3 file:cursor-pointer file:rounded-xl file:border-0 file:bg-[#f6c453]/15 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#ffe08a] hover:file:bg-[#f6c453]/25"
                />
              </div>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setContestantModalOpen(false)}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-[#f8f5ee] transition hover:bg-white/10 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingContestant}
                  className="btn-gold inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold transition duration-300 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  {savingContestant ? t.saving : t.saveContestant}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
