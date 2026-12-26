import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { type DbVoterCode, fetchAllRows, getServerSupabase } from "@/lib/supabase-db";

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawPrefix = request.nextUrl.searchParams.get("prefix");
  const normalizedPrefix =
    typeof rawPrefix === "string"
      ? rawPrefix.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "")
      : "";
  const filterPrefix =
    normalizedPrefix && normalizedPrefix !== "ALL" ? normalizedPrefix : "";
  const escapedPrefix = filterPrefix.replace(/[\\%_]/g, "\\$&");

  const supabase = await getServerSupabase();
  const { data: codes, error } = await fetchAllRows<DbVoterCode>((from, to) => {
    let query = supabase
      .from("voter_codes")
      .select("*")
      .order("id", { ascending: true })
      .range(from, to);

    if (escapedPrefix) {
      query = query.like("code", `${escapedPrefix}-%`);
    }
    return query;
  });

  if (error) {
    return NextResponse.json({ error }, { status: 500 });
  }

  const filename = filterPrefix
    ? `voter-codes-${filterPrefix}.csv`
    : "voter-codes.csv";

  const header = [
    "Id",
    "Code",
    "King",
    "Prince",
    "MrPopular",
    "Queen",
    "Princess",
    "MsPopular",
    "CreatedAt",
  ].join(",");

  const rows = (codes ?? []).map((c) =>
    [
      c.id,
      `"${String(c.code).replace(/"/g, '""')}"`,
      c.is_used_for_king,
      c.is_used_for_prince,
      c.is_used_for_mr_popular,
      c.is_used_for_queen,
      c.is_used_for_princess,
      c.is_used_for_ms_popular,
      c.created_at,
    ].join(",")
  );

  const csv = [header, ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
