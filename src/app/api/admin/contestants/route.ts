import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { saveContestantPhoto } from "@/lib/upload";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contestants = await prisma.contestant.findMany({
    orderBy: [{ division: "asc" }, { number: "asc" }],
  });
  return NextResponse.json({ contestants });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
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
        { error: "Number, name, valid division (Male/Female), and major are required." },
        { status: 400 }
      );
    }

    let imageUrl = imageUrlInput || `/images/${division.toLowerCase()}-1.svg`;
    if (photoFile instanceof File && photoFile.size > 0) {
      imageUrl = await saveContestantPhoto(photoFile);
    }

    const contestant = await prisma.contestant.create({
      data: {
        number,
        name,
        division,
        major,
        bio,
        imageUrl,
      },
    });

    return NextResponse.json({ success: true, contestant }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create contestant.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
