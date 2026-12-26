import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const contestantId = Number(body?.contestantId);
    const category = typeof body?.category === "string" ? body.category.trim() : "";
    const rawCode =
      typeof body?.voterCode === "string"
        ? body.voterCode.trim().toUpperCase()
        : "";

    if (
      !Number.isInteger(contestantId) ||
      contestantId <= 0 ||
      !category ||
      !rawCode
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Contestant, award title, and voter code are required.",
        },
        { status: 400 }
      );
    }

    const supabase = await getServerSupabase();
    const { data, error } = await supabase.rpc("cast_vote", {
      p_contestant_id: contestantId,
      p_category: category,
      p_voter_code: rawCode,
    });

    if (error) {
      console.error("Supabase cast_vote RPC error:", error);
      return NextResponse.json(
        {
          success: false,
          message: error.message || "Failed to record vote in database.",
        },
        { status: 500 }
      );
    }

    const result = data as {
      status?: number;
      success?: boolean;
      message?: string;
    } | null;

    const status = typeof result?.status === "number" ? result.status : 500;
    return NextResponse.json(
      {
        success: Boolean(result?.success),
        message: result?.message ?? "Unexpected response while casting vote.",
      },
      { status }
    );
  } catch (error) {
    console.error("Vote error:", error);
    return NextResponse.json(
      { success: false, message: "An error occurred while recording your vote." },
      { status: 500 }
    );
  }
}
