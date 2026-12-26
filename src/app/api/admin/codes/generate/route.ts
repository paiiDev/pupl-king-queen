import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { isAdminAuthenticated } from "@/lib/auth";
import { fetchAllRows, getServerSupabase } from "@/lib/supabase-db";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomSuffix(length = 6): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CHARS[bytes[i] % CHARS.length];
  }
  return out;
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const rawPrefix =
      typeof body?.prefix === "string" ? body.prefix.trim().toUpperCase() : "UNI";
    const prefix = rawPrefix.replace(/[^A-Z0-9_-]/g, "") || "UNI";
    const count = Number(body?.count);

    if (!Number.isInteger(count) || count < 1 || count > 5000) {
      return NextResponse.json(
        { error: "Count must be an integer between 1 and 5000." },
        { status: 400 }
      );
    }

    const supabase = await getServerSupabase();
    const { data: existingRows, error: fetchError } = await fetchAllRows<{ code: string }>(
      (from, to) => supabase.from("voter_codes").select("code").range(from, to)
    );

    if (fetchError) {
      return NextResponse.json({ error: fetchError }, { status: 500 });
    }

    const existing = new Set(existingRows.map((c) => c.code));
    const generated: string[] = [];
    let attempts = 0;
    const maxAttempts = count * 10;

    while (generated.length < count && attempts < maxAttempts) {
      attempts++;
      const candidate = `${prefix}-${randomSuffix(6)}`;
      if (!existing.has(candidate)) {
        existing.add(candidate);
        generated.push(candidate);
      }
    }

    const batchSize = 500;
    for (let i = 0; i < generated.length; i += batchSize) {
      const chunk = generated.slice(i, i + batchSize).map((code) => ({ code }));
      const { error: insertError } = await supabase
        .from("voter_codes")
        .insert(chunk);

      if (insertError) {
        return NextResponse.json({ error: insertError.message }, { status: 500 });
      }
    }

    return NextResponse.json({
      success: true,
      prefix,
      createdCount: generated.length,
      sample: generated.slice(0, 5),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate voter codes.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
