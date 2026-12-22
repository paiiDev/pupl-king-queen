import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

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

  const body = await request.json();
  const rawPrefix = typeof body?.prefix === "string" ? body.prefix.trim().toUpperCase() : "UNI";
  const prefix = rawPrefix.replace(/[^A-Z0-9_-]/g, "") || "UNI";
  const count = Number(body?.count);

  if (!Number.isInteger(count) || count < 1 || count > 5000) {
    return NextResponse.json(
      { error: "Count must be an integer between 1 and 5000." },
      { status: 400 }
    );
  }

  const existing = new Set(
    (await prisma.voterCode.findMany({ select: { code: true } })).map((c) => c.code)
  );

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

  await prisma.voterCode.createMany({
    data: generated.map((code) => ({ code })),
  });

  return NextResponse.json({
    success: true,
    createdCount: generated.length,
    sample: generated.slice(0, 5),
  });
}
