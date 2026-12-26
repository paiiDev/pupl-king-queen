import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteContestantPhoto, saveContestantPhoto } from "@/lib/upload";
import { getServerSupabase } from "@/lib/supabase-db";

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
    const supabase = await getServerSupabase();
    const { data: existing, error: fetchError } = await supabase
      .from("contestants")
      .select("*")
      .eq("id", contestantId)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }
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

    let imageUrl = imageUrlInput || existing.image_url;
    let uploadedNewPhoto = false;
    if (photoFile instanceof File && photoFile.size > 0) {
      imageUrl = await saveContestantPhoto(photoFile);
      uploadedNewPhoto = true;
    }

    const { data: contestant, error: updateError } = await supabase
      .from("contestants")
      .update({
        number,
        name,
        division,
        major,
        bio,
        image_url: imageUrl,
      })
      .eq("id", contestantId)
      .select("*")
      .single();

    if (updateError) {
      if (uploadedNewPhoto) {
        await deleteContestantPhoto(imageUrl);
      }
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    if (uploadedNewPhoto && existing.image_url !== imageUrl) {
      await deleteContestantPhoto(existing.image_url);
    }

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

  const supabase = await getServerSupabase();
  const { data: existing } = await supabase
    .from("contestants")
    .select("image_url")
    .eq("id", contestantId)
    .maybeSingle();

  const { error } = await supabase
    .from("contestants")
    .delete()
    .eq("id", contestantId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (existing?.image_url) {
    await deleteContestantPhoto(existing.image_url);
  }

  return NextResponse.json({ success: true });
}
