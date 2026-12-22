import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { saveContestantPhoto } from "@/lib/upload";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const contestantId = Number(id);
  if (!Number.isInteger(contestantId) || contestantId <= 0) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  try {
    const existing = await prisma.contestant.findUnique({
      where: { id: contestantId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Contestant not found" }, { status: 404 });
    }

    const formData = await request.formData();
    const number = Number(formData.get("number"));
    const name = String(formData.get("name") || "").trim();
    const division = String(formData.get("division") || "").trim();
    const major = String(formData.get("major") || "").trim();
    const bio = String(formData.get("bio") || "").trim();
    const imageUrlInput = String(formData.get("imageUrl") || "").trim();
    const photoFile = formData.get("photo");

    if (
      !Number.isInteger(number) ||
      number <= 0 ||
      !name ||
      (division !== "Male" && division !== "Female") ||
      !major
    ) {
      return NextResponse.json(
        { error: "Number, name, valid division, and major are required." },
        { status: 400 }
      );
    }

    let imageUrl = imageUrlInput || existing.imageUrl;
    if (photoFile instanceof File && photoFile.size > 0) {
      imageUrl = await saveContestantPhoto(photoFile);
    }

    const contestant = await prisma.contestant.update({
      where: { id: contestantId },
      data: { number, name, division, major, bio, imageUrl },
    });

    return NextResponse.json({ success: true, contestant });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update contestant.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const contestantId = Number(id);
  if (!Number.isInteger(contestantId) || contestantId <= 0) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  await prisma.contestant.delete({
    where: { id: contestantId },
  });

  return NextResponse.json({ success: true });
}
