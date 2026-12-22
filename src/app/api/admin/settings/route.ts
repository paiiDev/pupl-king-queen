import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export async function PATCH(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSeeded();
  const body = await request.json();
  const settings = await prisma.eventSetting.findFirst();
  if (!settings) {
    return NextResponse.json({ error: "Settings not found" }, { status: 404 });
  }

  const updated = await prisma.eventSetting.update({
    where: { id: settings.id },
    data: {
      eventTitle:
        typeof body.eventTitle === "string" && body.eventTitle.trim()
          ? body.eventTitle.trim()
          : settings.eventTitle,
      isVotingOpen:
        typeof body.isVotingOpen === "boolean"
          ? body.isVotingOpen
          : settings.isVotingOpen,
      showResults:
        typeof body.showResults === "boolean"
          ? body.showResults
          : settings.showResults,
    },
  });

  return NextResponse.json({ success: true, settings: updated });
}
