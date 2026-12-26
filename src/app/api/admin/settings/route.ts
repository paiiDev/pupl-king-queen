import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase-db";

export async function PATCH(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const supabase = await getServerSupabase();

    const { data: existing, error: fetchError } = await supabase
      .from("event_settings")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    const nextTitle =
      typeof body.eventTitle === "string" && body.eventTitle.trim()
        ? body.eventTitle.trim()
        : existing?.event_title ?? "University Fresher Welcome 2027";
    const nextVotingOpen =
      typeof body.isVotingOpen === "boolean"
        ? body.isVotingOpen
        : existing?.is_voting_open ?? true;
    const nextShowResults =
      typeof body.showResults === "boolean"
        ? body.showResults
        : existing?.show_results ?? false;

    if (!existing) {
      const { data: inserted, error: insertError } = await supabase
        .from("event_settings")
        .insert({
          event_title: nextTitle,
          is_voting_open: nextVotingOpen,
          show_results: nextShowResults,
        })
        .select("*")
        .single();

      if (insertError) {
        return NextResponse.json({ error: insertError.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, settings: inserted });
    }

    const { data: updated, error: updateError } = await supabase
      .from("event_settings")
      .update({
        event_title: nextTitle,
        is_voting_open: nextVotingOpen,
        show_results: nextShowResults,
      })
      .eq("id", existing.id)
      .select("*")
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, settings: updated });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update settings.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
