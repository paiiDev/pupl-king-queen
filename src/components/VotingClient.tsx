"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Crown,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  Lock,
  ShieldCheck,
  Vote as VoteIcon,
} from "lucide-react";
import {
  MALE_TITLES,
  FEMALE_TITLES,
  type AwardTitle,
} from "@/lib/award-titles";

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
}

export default function VotingClient({
  eventTitle,
  isVotingOpen,
  showResults,
  contestants,
}: VotingClientProps) {
  const [activeTab, setActiveTab] = useState<"Male" | "Female">("Male");
  const [selectedContestant, setSelectedContestant] =
    useState<PublicContestant | null>(null);
  const [selectedTitle, setSelectedTitle] = useState<AwardTitle>("King");
  const [voterCode, setVoterCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const filteredContestants = contestants.filter(
    (c) => c.division === activeTab
  );

  function openVoteModal(contestant: PublicContestant) {
    setSelectedContestant(contestant);
    setSelectedTitle(contestant.division === "Male" ? MALE_TITLES[0] : FEMALE_TITLES[0]);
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
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                {eventTitle}
              </h1>
              <p className="text-xs text-slate-400">
                Polytechnic University (Panglong) • King &amp; Queen Voting
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                isVotingOpen
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
              }`}
            >
              {isVotingOpen ? (
                <>
                  <Sparkles className="w-3.5 h-3.5" /> Voting Open
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" /> Voting Closed
                </>
              )}
            </span>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Division Tabs */}
        <div className="flex items-center justify-center mb-8">
          <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800">
            {(["Male", "Female"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition ${
                  activeTab === tab
                    ? tab === "Male"
                      ? "bg-blue-600 text-white shadow"
                      : "bg-pink-600 text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tab} Division
              </button>
            ))}
          </div>
        </div>

        {/* Contestants Grid */}
        {filteredContestants.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            No contestants found in the {activeTab} division.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredContestants.map((c) => {
              const titles = c.division === "Male" ? MALE_TITLES : FEMALE_TITLES;
              return (
                <div
                  key={c.id}
                  className="group rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col hover:border-slate-700 transition"
                >
                  <div className="relative aspect-square bg-slate-800 overflow-hidden">
                    <img
                      src={c.imageUrl}
                      alt={c.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur text-xs font-bold text-amber-400 border border-amber-500/30">
                      No. {c.number}
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <h2 className="text-lg font-bold text-white">{c.name}</h2>
                    <p className="text-xs font-medium text-amber-400/90 mt-0.5">
                      {c.major}
                    </p>
                    <p className="text-sm text-slate-400 mt-2.5 line-clamp-3 flex-1">
                      {c.bio}
                    </p>

                    {showResults && (
                      <div className="mt-4 pt-3 border-t border-slate-800 space-y-1">
                        <div className="text-xs font-semibold text-slate-300 mb-1">
                          Live Votes (Total: {c.voteCount})
                        </div>
                        <div className="grid grid-cols-3 gap-1 text-center">
                          {titles.map((t) => (
                            <div
                              key={t}
                              className="bg-slate-800/70 rounded-md px-1.5 py-1"
                            >
                              <div className="text-[10px] text-slate-400 truncate">
                                {t}
                              </div>
                              <div className="text-xs font-bold text-white">
                                {c.titleCounts[t] ?? 0}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      onClick={() => openVoteModal(c)}
                      disabled={!isVotingOpen}
                      className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 transition cursor-pointer disabled:cursor-not-allowed"
                    >
                      <VoteIcon className="w-4 h-4" />
                      {isVotingOpen ? "Vote" : "Voting Closed"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Vote Modal */}
      {selectedContestant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl relative">
            <button
              onClick={() => setSelectedContestant(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <img
                src={selectedContestant.imageUrl}
                alt={selectedContestant.name}
                className="w-12 h-12 rounded-xl object-cover border border-slate-700"
              />
              <div>
                <div className="text-xs text-amber-400 font-semibold">
                  Contestant #{selectedContestant.number} •{" "}
                  {selectedContestant.division}
                </div>
                <h3 className="text-lg font-bold text-white">
                  {selectedContestant.name}
                </h3>
              </div>
            </div>

            <form onSubmit={handleVoteSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Select Award Title
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {availableTitles.map((title) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => setSelectedTitle(title)}
                      className={`py-2 px-2 rounded-xl text-xs font-semibold border transition ${
                        selectedTitle === title
                          ? "bg-amber-500 text-slate-950 border-amber-400"
                          : "bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600"
                      }`}
                    >
                      {title}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="voterCode"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Voter Code
                </label>
                <input
                  id="voterCode"
                  type="text"
                  required
                  value={voterCode}
                  onChange={(e) => setVoterCode(e.target.value.toUpperCase())}
                  placeholder="e.g. UNI-001"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 uppercase tracking-wider"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Each code can vote once per award title (up to 6 titles total).
                </p>
              </div>

              {feedback && (
                <div
                  className={`flex items-start gap-2 p-3 rounded-xl text-xs ${
                    feedback.type === "success"
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                  }`}
                >
                  {feedback.type === "success" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition cursor-pointer"
              >
                {submitting ? "Submitting..." : `Confirm Vote for ${selectedTitle}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
