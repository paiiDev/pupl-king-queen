import { ALL_TITLES, FEMALE_TITLES, MALE_TITLES } from "@/lib/award-titles";

export interface ArchivableContestant {
  id: number;
  number: number;
  name: string;
  division: string;
  major: string;
  bio: string;
  imageUrl: string;
  voteCount: number;
}

export interface ArchivableLeaderboardEntry {
  id: number;
  number: number;
  name: string;
  major: string;
  votes: number;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Builds a CSV containing all contestants, their eligible award titles,
 * per-title vote counts, and total votes.
 */
export function buildFinalResultsCsv(
  contestants: ArchivableContestant[],
  leaderboards: Record<string, ArchivableLeaderboardEntry[]>
): string {
  const votesByTitleAndContestant = new Map<string, Map<number, number>>();
  for (const title of ALL_TITLES) {
    const titleMap = new Map<number, number>();
    for (const entry of leaderboards[title] ?? []) {
      titleMap.set(entry.id, entry.votes);
    }
    votesByTitleAndContestant.set(title, titleMap);
  }

  const header = [
    "Number",
    "Name",
    "Division",
    "Major",
    "Award Titles",
    ...ALL_TITLES,
    "Total Votes",
  ]
    .map(escapeCsvCell)
    .join(",");

  const rows = contestants.map((c) => {
    const eligibleTitles =
      c.division === "Female" ? FEMALE_TITLES : MALE_TITLES;
    const titleCounts = ALL_TITLES.map(
      (title) => votesByTitleAndContestant.get(title)?.get(c.id) ?? 0
    );

    return [
      String(c.number).padStart(2, "0"),
      c.name,
      c.division,
      c.major,
      eligibleTitles.join(" | "),
      ...titleCounts,
      c.voteCount,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  const winnerHeader = [
    "Award Title",
    "Winner(s)",
    "Division",
    "Major",
    "Votes",
  ]
    .map(escapeCsvCell)
    .join(",");

  const winnerRows = ALL_TITLES.map((title) => {
    const entries = leaderboards[title] ?? [];
    const topVotes = entries[0]?.votes ?? 0;
    const division = (FEMALE_TITLES as readonly string[]).includes(title)
      ? "Female"
      : "Male";

    if (topVotes <= 0) {
      return [title, "No votes", division, "-", 0]
        .map(escapeCsvCell)
        .join(",");
    }

    const winners = entries.filter((e) => e.votes === topVotes);
    return [
      title,
      winners.map((w) => `#${String(w.number).padStart(2, "0")} ${w.name}`).join(" & "),
      division,
      winners.map((w) => w.major).join(" & "),
      topVotes,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [
    "Winner Summary",
    winnerHeader,
    ...winnerRows,
    "",
    "Contestant Results",
    header,
    ...rows,
  ].join("\n");
}

/**
 * Triggers a browser download of the final results CSV.
 */
export function downloadFinalResultsCsv(
  contestants: ArchivableContestant[],
  leaderboards: Record<string, ArchivableLeaderboardEntry[]>
): void {
  if (typeof window === "undefined") return;
  const csv = buildFinalResultsCsv(contestants, leaderboards);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);

  const link = document.createElement("a");
  link.href = url;
  link.download = `final-results-${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Clears all votes, used/unused voter codes, and contestants in Supabase
 * so the app is ready for the next event.
 */
export async function resetForNewEvent(): Promise<{
  success: boolean;
  error?: string;
}> {
  const res = await fetch("/api/admin/reset", { method: "POST" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      success: false,
      error: data.error || "Failed to reset event data.",
    };
  }
  return { success: true };
}
