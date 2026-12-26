import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient as createSsrClient } from "@/lib/server";

export interface DbEventSetting {
  id: number;
  event_title: string;
  is_voting_open: boolean;
  show_results: boolean;
  updated_at: string;
}

export interface DbContestant {
  id: number;
  number: number;
  name: string;
  division: string;
  major: string;
  bio: string;
  image_url: string;
  vote_count: number;
  created_at: string;
  updated_at: string;
}

export interface DbVoterCode {
  id: number;
  code: string;
  is_used_for_king: boolean;
  is_used_for_prince: boolean;
  is_used_for_mr_popular: boolean;
  is_used_for_queen: boolean;
  is_used_for_princess: boolean;
  is_used_for_ms_popular: boolean;
  is_used: boolean;
  created_at: string;
}

export interface DbVote {
  id: number;
  voter_code_id: number;
  contestant_id: number;
  category: string;
  created_at: string;
}

/**
 * Returns a server-side Supabase client.
 * Uses SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) when configured for
 * server-only admin/ballot operations, and falls back to the SSR publishable
 * key client from @/lib/server.
 */
export async function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (url && serviceKey) {
    return createSupabaseClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return createSsrClient();
}

/**
 * Fetches all rows from a Supabase query by paging in 1000-row chunks,
 * avoiding PostgREST's default 1000-row cap.
 */
export async function fetchAllRows<T>(
  fetchPage: (
    from: number,
    to: number
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<{ data: T[]; error: string | null }> {
  const pageSize = 1000;
  const all: T[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await fetchPage(from, from + pageSize - 1);
    if (error) return { data: all, error: error.message };
    const rows = data ?? [];
    all.push(...rows);
    if (rows.length < pageSize) break;
    from += pageSize;
  }

  return { data: all, error: null };
}
