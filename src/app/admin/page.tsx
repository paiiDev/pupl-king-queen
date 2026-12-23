import { Suspense } from "react";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { prisma } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { ALL_TITLES } from "@/lib/award-titles";
import AdminDashboardClient from "@/components/AdminDashboardClient";

export const instant = false;

function AdminLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="h-10 w-10 animate-spin rounded-full border-2 border-[#f6c453]/25 border-t-[#f6c453]" />
        <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-[#f6c453]">
          Preparing organizer console
        </p>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  // Session expiry uses Date.now(), so resolve this at request time instead of
  // during prerendering (Cache Components blocks synchronous time reads).
  await io();

  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  await ensureSeeded();

  const [
    settings,
    contestants,
    totalVotes,
    totalCodes,
    recentCodes,
    groupedVotes,
    kingUsed,
    princeUsed,
    mrPopularUsed,
    queenUsed,
    princessUsed,
    msPopularUsed,
  ] = await Promise.all([
    prisma.eventSetting.findFirst(),
    prisma.contestant.findMany({
      orderBy: [{ division: "asc" }, { number: "asc" }],
    }),
    prisma.vote.count(),
    prisma.voterCode.count(),
    prisma.voterCode.findMany({
      orderBy: { id: "desc" },
      take: 25,
    }),
    prisma.vote.groupBy({
      by: ["contestantId", "category"],
      _count: { id: true },
    }),
    prisma.voterCode.count({ where: { isUsedForKing: true } }),
    prisma.voterCode.count({ where: { isUsedForPrince: true } }),
    prisma.voterCode.count({ where: { isUsedForMrPopular: true } }),
    prisma.voterCode.count({ where: { isUsedForQueen: true } }),
    prisma.voterCode.count({ where: { isUsedForPrincess: true } }),
    prisma.voterCode.count({ where: { isUsedForMsPopular: true } }),
  ]);

  const contestantMap = new Map(contestants.map((c) => [c.id, c]));

  const leaderboards: Record<
    string,
    Array<{ id: number; number: number; name: string; major: string; votes: number }>
  > = {};

  for (const title of ALL_TITLES) {
    leaderboards[title] = [];
  }

  for (const row of groupedVotes) {
    const c = contestantMap.get(row.contestantId);
    if (!c) continue;
    if (!leaderboards[row.category]) leaderboards[row.category] = [];
    leaderboards[row.category].push({
      id: c.id,
      number: c.number,
      name: c.name,
      major: c.major,
      votes: row._count.id,
    });
  }

  for (const title of ALL_TITLES) {
    leaderboards[title].sort((a, b) => b.votes - a.votes);
  }

  const usedPerTitle = {
    King: kingUsed,
    Prince: princeUsed,
    "Mr. Popular": mrPopularUsed,
    Queen: queenUsed,
    Princess: princessUsed,
    "Ms. Popular": msPopularUsed,
  };

  return (
    <AdminDashboardClient
      initialSettings={{
        eventTitle: settings?.eventTitle ?? "University Fresher Welcome 2026",
        isVotingOpen: settings?.isVotingOpen ?? true,
        showResults: settings?.showResults ?? false,
      }}
      initialContestants={contestants}
      stats={{
        totalVotes,
        totalCodes,
        usedPerTitle,
      }}
      recentCodes={recentCodes.map((c) => ({
        id: c.id,
        code: c.code,
        isUsedForKing: c.isUsedForKing,
        isUsedForPrince: c.isUsedForPrince,
        isUsedForMrPopular: c.isUsedForMrPopular,
        isUsedForQueen: c.isUsedForQueen,
        isUsedForPrincess: c.isUsedForPrincess,
        isUsedForMsPopular: c.isUsedForMsPopular,
      }))}
      leaderboards={leaderboards}
    />
  );
}
