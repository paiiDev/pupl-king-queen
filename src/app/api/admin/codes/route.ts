import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase-db";

export async function DELETE(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const unusedOnly = request.nextUrl.searchParams.get("unusedOnly") === "true";
  const rawId = request.nextUrl.searchParams.get("id");
  const supabase = await getServerSupabase();

  if (unusedOnly) {
    const { data, error } = await supabase
      .from("voter_codes")
      .delete()
      .eq("is_used", false)
      .select("id");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      deletedCount: data?.length ?? 0,
    });
  }

  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: "Valid voter code id or unusedOnly=true is required." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("voter_codes")
    .delete()
    .eq("id", id)
    .eq("is_used", false)
    .select("id");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data || data.length === 0) {
    return NextResponse.json(
      { error: "Code not found or already used." },
      { status: 409 }
    );
  }

  return NextResponse.json({ success: true, deleted: true });
}
