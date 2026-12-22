import { prisma } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import VotingClient, { type PublicContestant } from "@/components/VotingClient";

export const instant = false;

export default async function HomePage() {
  await ensureSeeded();

  const [settings, contestants] = await Promise.all([
    prisma.eventSetting.findFirst(),
    prisma.contestant.findMany({
      orderBy: [{ division: "asc" }, { number: "asc" }],
    }),
  ]);

  const showResults = settings?.showResults ?? false;
  const titleCountsMap = new Map<number, Record<string, number>>();

  if (showResults) {
    const grouped = await prisma.vote.groupBy({
      by: ["contestantId", "category"],
      _count: { id: true },
    });
    for (const row of grouped) {
      const existing = titleCountsMap.get(row.contestantId) ?? {};
      existing[row.category] = row._count.id;
      titleCountsMap.set(row.contestantId, existing);
    }
  }

  const publicContestants: PublicContestant[] = contestants.map((c) => ({
    id: c.id,
    number: c.number,
    name: c.name,
    division: c.division,
    major: c.major,
    bio: c.bio,
    imageUrl: c.imageUrl,
    voteCount: c.voteCount,
    titleCounts: titleCountsMap.get(c.id) ?? {},
  }));

  return (
    <VotingClient
      eventTitle={settings?.eventTitle ?? "University Fresher Welcome 2026"}
      isVotingOpen={settings?.isVotingOpen ?? true}
      showResults={showResults}
      contestants={publicContestants}
    />
  );
}
