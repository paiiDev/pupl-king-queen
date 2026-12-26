import { Suspense } from "react";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { isAdminAuthenticated } from "@/lib/auth";
import { ALL_TITLES } from "@/lib/award-titles";
import { fetchAllRows, getServerSupabase } from "@/lib/supabase-db";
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
  await io();

  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  const supabase = await getServerSupabase();

  const [
    settingsRes,
    contestantsRes,
    votesRes,
    codesRes,
    recentCodesRes,
    kingUsedRes,
    princeUsedRes,
    mrPopularUsedRes,
    queenUsedRes,
    princessUsedRes,
    msPopularUsedRes,
  ] = await Promise.all([
    supabase.from("event_settings").select("*").limit(1).maybeSingle(),
    supabase
      .from("contestants")
      .select("*")
      .order("division", { ascending: true })
      .order("number", { ascending: true }),
    fetchAllRows<{ contestant_id: number; category: string }>((from, to) =>
      supabase.from("votes").select("contestant_id, category").range(from, to)
    ),
    fetchAllRows<{ code: string }>((from, to) =>
      supabase.from("voter_codes").select("code").range(from, to)
    ),
    supabase
      .from("voter_codes")
      .select("*")
      .order("id", { ascending: false })
      .limit(25),
    supabase
      .from("voter_codes")
      .select("id", { count: "exact", head: true })
      .eq("is_used_for_king", true),
    supabase
      .from("voter_codes")
      .select("id", { count: "exact", head: true })
      .eq("is_used_for_prince", true),
    supabase
      .from("voter_codes")
      .select("id", { count: "exact", head: true })
      .eq("is_used_for_mr_popular", true),
    supabase
      .from("voter_codes")
      .select("id", { count: "exact", head: true })
      .eq("is_used_for_queen", true),
    supabase
      .from("voter_codes")
      .select("id", { count: "exact", head: true })
      .eq("is_used_for_princess", true),
    supabase
      .from("voter_codes")
      .select("id", { count: "exact", head: true })
      .eq("is_used_for_ms_popular", true),
  ]);

  const loadError =
    settingsRes.error?.message ||
    contestantsRes.error?.message ||
    votesRes.error ||
    codesRes.error ||
    recentCodesRes.error?.message ||
    null;

  const settings = settingsRes.data;
  const rawContestants = contestantsRes.data ?? [];
  const contestants = rawContestants.map((c) => ({
    id: c.id,
    number: c.number,
    name: c.name,
    division: c.division,
    major: c.major,
    bio: c.bio,
    imageUrl: c.image_url,
    voteCount: c.vote_count,
  }));

  const contestantMap = new Map(contestants.map((c) => [c.id, c]));
  const leaderboards: Record<
    string,
    Array<{
      id: number;
      number: number;
      name: string;
      major: string;
      votes: number;
    }>
  > = {};

  for (const title of ALL_TITLES) {
    leaderboards[title] = [];
  }

  const countsByContestantCategory = new Map<string, number>();
  for (const row of votesRes.data ?? []) {
    const key = `${row.contestant_id}::${row.category}`;
    countsByContestantCategory.set(
      key,
      (countsByContestantCategory.get(key) ?? 0) + 1
    );
  }

  for (const [key, count] of countsByContestantCategory.entries()) {
    const [cidStr, category] = key.split("::");
    const c = contestantMap.get(Number(cidStr));
    if (!c) continue;
    if (!leaderboards[category]) leaderboards[category] = [];
    leaderboards[category].push({
      id: c.id,
      number: c.number,
      name: c.name,
      major: c.major,
      votes: count,
    });
  }

  for (const title of ALL_TITLES) {
    leaderboards[title].sort((a, b) => b.votes - a.votes);
  }

  const allCodeStrings = codesRes.data ?? [];
  const codePrefixes = Array.from(
    new Set(
      allCodeStrings
        .map((c) => {
          const dashIdx = c.code.lastIndexOf("-");
          return dashIdx > 0 ? c.code.slice(0, dashIdx) : "";
        })
        .filter(Boolean)
    )
  ).sort();

  const usedPerTitle = {
    King: kingUsedRes.count ?? 0,
    Prince: princeUsedRes.count ?? 0,
    "Mr. Popular": mrPopularUsedRes.count ?? 0,
    Queen: queenUsedRes.count ?? 0,
    Princess: princessUsedRes.count ?? 0,
    "Ms. Popular": msPopularUsedRes.count ?? 0,
  };

  return (
    <AdminDashboardClient
      initialSettings={{
        eventTitle: settings?.event_title ?? "University Fresher Welcome 2027",
        isVotingOpen: settings?.is_voting_open ?? true,
        showResults: settings?.show_results ?? false,
      }}
      initialContestants={contestants}
      stats={{
        totalVotes: votesRes.data?.length ?? 0,
        totalCodes: allCodeStrings.length,
        usedPerTitle,
      }}
      recentCodes={(recentCodesRes.data ?? []).map((c) => ({
        id: c.id,
        code: c.code,
        isUsedForKing: c.is_used_for_king,
        isUsedForPrince: c.is_used_for_prince,
        isUsedForMrPopular: c.is_used_for_mr_popular,
        isUsedForQueen: c.is_used_for_queen,
        isUsedForPrincess: c.is_used_for_princess,
        isUsedForMsPopular: c.is_used_for_ms_popular,
        isUsed: c.is_used,
      }))}
      codePrefixes={codePrefixes}
      leaderboards={leaderboards}
      loadError={loadError}
    />
  );
}
