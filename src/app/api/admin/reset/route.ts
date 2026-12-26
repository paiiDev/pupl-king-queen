import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase-db";

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await getServerSupabase();

  const { error: votesError } = await supabase
    .from("votes")
    .delete()
    .gt("id", 0);
  if (votesError) {
    return NextResponse.json({ error: votesError.message }, { status: 500 });
  }

  const { error: codesError } = await supabase
    .from("voter_codes")
    .delete()
    .gt("id", 0);
  if (codesError) {
    return NextResponse.json({ error: codesError.message }, { status: 500 });
  }

  const { error: contestantsError } = await supabase
    .from("contestants")
    .delete()
    .gt("id", 0);
  if (contestantsError) {
    return NextResponse.json(
      { error: contestantsError.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
