"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Crown,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Download,
  Ticket,
  Trophy,
  Settings,
  Users,
  ExternalLink,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { ALL_TITLES } from "@/lib/award-titles";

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
  leaderboards: Record<string, LeaderboardEntry[]>;
}

export default function AdminDashboardClient({
  initialSettings,
  initialContestants,
  stats,
  recentCodes,
  leaderboards,
}: AdminDashboardClientProps) {
  const router = useRouter();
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

  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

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
        showToast("success", `Generated ${data.createdCount} voter codes.`);
        router.refresh();
      } else {
        showToast("error", data.error || "Failed to generate codes.");
      }
    } finally {
      setGeneratingCodes(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Admin Dashboard</h1>
              <p className="text-xs text-slate-400">{settings.eventTitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Page
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl border text-sm bg-slate-900 border-slate-700">
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <div className="text-xs text-slate-400">Total Votes Cast</div>
            <div className="text-3xl font-bold text-white mt-1">
              {stats.totalVotes}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <div className="text-xs text-slate-400">Total Voter Codes</div>
            <div className="text-3xl font-bold text-white mt-1">
              {stats.totalCodes}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:col-span-2">
            <div className="text-xs text-slate-400 mb-2">
              Used Codes Per Title
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {ALL_TITLES.map((title) => (
                <div
                  key={title}
                  className="bg-slate-950 rounded-xl p-2 text-center border border-slate-800"
                >
                  <div className="text-[10px] text-slate-400 truncate">
                    {title}
                  </div>
                  <div className="text-sm font-bold text-amber-400">
                    {stats.usedPerTitle[title] ?? 0}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Event Settings & Voter Code Generator */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Event Settings */}
          <form
            onSubmit={handleSaveSettings}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-white font-semibold">
              <Settings className="w-4 h-4 text-amber-400" />
              Event Settings
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Event Title
              </label>
              <input
                type="text"
                value={settings.eventTitle}
                onChange={(e) =>
                  setSettings({ ...settings, eventTitle: e.target.value })
                }
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.isVotingOpen}
                  onChange={(e) =>
                    setSettings({ ...settings, isVotingOpen: e.target.checked })
                  }
                  className="rounded accent-amber-500 w-4 h-4"
                />
                <span>Voting Open</span>
              </label>

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showResults}
                  onChange={(e) =>
                    setSettings({ ...settings, showResults: e.target.checked })
                  }
                  className="rounded accent-amber-500 w-4 h-4"
                />
                <span>Show Public Results</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition cursor-pointer"
            >
              {savingSettings ? "Saving..." : "Save Settings"}
            </button>
          </form>

          {/* Voter Code Generator */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-semibold">
                <Ticket className="w-4 h-4 text-amber-400" />
                Voter Codes
              </div>
              <a
                href="/api/admin/codes/export"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </a>
            </div>

            <form
              onSubmit={handleGenerateCodes}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Prefix
                </label>
                <input
                  type="text"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white uppercase"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Count (1–5000)
                </label>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={codeCount}
                  onChange={(e) => setCodeCount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={generatingCodes}
                  className="w-full py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition cursor-pointer"
                >
                  {generatingCodes ? "Generating..." : "Generate"}
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Live Leaderboards */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
          <div className="flex items-center gap-2 text-white font-semibold mb-4">
            <Trophy className="w-4 h-4 text-amber-400" />
            Live Leaderboards
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ALL_TITLES.map((title) => {
              const rows = leaderboards[title] ?? [];
              return (
                <div
                  key={title}
                  className="rounded-xl bg-slate-950 border border-slate-800 p-4"
                >
                  <h3 className="text-sm font-bold text-amber-400 mb-3">
                    {title}
                  </h3>
                  {rows.length === 0 ? (
                    <p className="text-xs text-slate-500">No votes yet.</p>
                  ) : (
                    <ol className="space-y-2">
                      {rows.map((entry, idx) => (
                        <li
                          key={entry.id}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="truncate pr-2">
                            <span className="text-slate-500 mr-1.5">
                              {idx + 1}.
                            </span>
                            <span className="text-slate-200 font-medium">
                              #{entry.number} {entry.name}
                            </span>
                          </span>
                          <span className="font-bold text-white shrink-0">
                            {entry.votes}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Contestants Management */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-white font-semibold">
              <Users className="w-4 h-4 text-amber-400" />
              Contestants ({initialContestants.length})
            </div>
            <button
              onClick={openAddContestant}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Contestant
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-4">No.</th>
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Division</th>
                  <th className="py-2.5 pr-4">Major</th>
                  <th className="py-2.5 pr-4">Total Votes</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {initialContestants.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4 font-bold text-amber-400">
                      #{c.number}
                    </td>
                    <td className="py-3 pr-4 font-medium text-white">
                      {c.name}
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{c.division}</td>
                    <td className="py-3 pr-4 text-slate-400">{c.major}</td>
                    <td className="py-3 pr-4 font-semibold text-white">
                      {c.voteCount}
                    </td>
                    <td className="py-3 text-right space-x-2">
                      <button
                        onClick={() => openEditContestant(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteContestant(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-xs text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Voter Codes */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6">
          <h2 className="text-sm font-semibold text-white mb-3">
            Recent Voter Codes (Latest 25)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-3">King</th>
                  <th className="py-2 pr-3">Prince</th>
                  <th className="py-2 pr-3">Mr. Pop</th>
                  <th className="py-2 pr-3">Queen</th>
                  <th className="py-2 pr-3">Princess</th>
                  <th className="py-2 pr-3">Ms. Pop</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {recentCodes.map((vc) => (
                  <tr key={vc.id}>
                    <td className="py-2 pr-4 font-mono font-semibold text-amber-400">
                      {vc.code}
                    </td>
                    {[
                      vc.isUsedForKing,
                      vc.isUsedForPrince,
                      vc.isUsedForMrPopular,
                      vc.isUsedForQueen,
                      vc.isUsedForPrincess,
                      vc.isUsedForMsPopular,
                    ].map((used, i) => (
                      <td key={i} className="py-2 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                            used
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-slate-800 text-slate-500"
                          }`}
                        >
                          {used ? "Used" : "Unused"}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Contestant Add/Edit Modal */}
      {contestantModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl relative">
            <button
              onClick={() => setContestantModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-white mb-4">
              {editingContestant ? "Edit Contestant" : "Add Contestant"}
            </h3>

            <form onSubmit={handleSaveContestant} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Number
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={cNumber}
                    onChange={(e) => setCNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Division
                  </label>
                  <select
                    value={cDivision}
                    onChange={(e) =>
                      setCDivision(e.target.value === "Female" ? "Female" : "Male")
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Major / Department
                </label>
                <input
                  type="text"
                  required
                  value={cMajor}
                  onChange={(e) => setCMajor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Bio</label>
                <textarea
                  rows={2}
                  value={cBio}
                  onChange={(e) => setCBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Image URL (or upload a file below)
                </label>
                <input
                  type="text"
                  value={cImageUrl}
                  onChange={(e) => setCImageUrl(e.target.value)}
                  placeholder="/images/male-1.svg"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Upload Photo (.jpg, .png, .webp, .svg)
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.svg"
                  onChange={(e) => setCPhotoFile(e.target.files?.[0] ?? null)}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-slate-200"
                />
              </div>

              <button
                type="submit"
                disabled={savingContestant}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition cursor-pointer mt-2"
              >
                {savingContestant ? "Saving..." : "Save Contestant"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
