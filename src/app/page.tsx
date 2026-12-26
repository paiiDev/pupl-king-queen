import { Suspense } from "react";
import { io } from "next/cache";
import { fetchAllRows, getServerSupabase } from "@/lib/supabase-db";
import VotingClient, { type PublicContestant } from "@/components/VotingClient";

export const instant = false;

export default function HomePage() {
  return (
    <Suspense>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  await io();
  const supabase = await getServerSupabase();

  const [settingsRes, contestantsRes] = await Promise.all([
    supabase.from("event_settings").select("*").limit(1).maybeSingle(),
    supabase
      .from("contestants")
      .select("*")
      .order("division", { ascending: true })
      .order("number", { ascending: true }),
  ]);

  const loadError =
    settingsRes.error?.message || contestantsRes.error?.message || null;

  const settings = settingsRes.data;
  const contestants = contestantsRes.data ?? [];
  const showResults = settings?.show_results ?? false;

  const titleCountsMap = new Map<number, Record<string, number>>();
  let votesError: string | null = null;

  if (showResults && !loadError) {
    const votesRes = await fetchAllRows<{
      contestant_id: number;
      category: string;
    }>((from, to) =>
      supabase.from("votes").select("contestant_id, category").range(from, to)
    );

    if (votesRes.error) {
      votesError = votesRes.error;
    } else {
      for (const row of votesRes.data) {
        const existing = titleCountsMap.get(row.contestant_id) ?? {};
        existing[row.category] = (existing[row.category] ?? 0) + 1;
        titleCountsMap.set(row.contestant_id, existing);
      }
    }
  }

  const publicContestants: PublicContestant[] = contestants.map((c) => ({
    id: c.id,
    number: c.number,
    name: c.name,
    division: c.division,
    major: c.major,
    bio: c.bio,
    imageUrl: c.image_url,
    voteCount: c.vote_count,
    titleCounts: titleCountsMap.get(c.id) ?? {},
  }));

  return (
    <VotingClient
      eventTitle={settings?.event_title ?? "University Fresher Welcome 2027"}
      isVotingOpen={settings?.is_voting_open ?? true}
      showResults={showResults}
      contestants={publicContestants}
      loadError={loadError || votesError}
    />
  );
}
