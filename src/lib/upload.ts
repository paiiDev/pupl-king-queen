import crypto from "crypto";
import { getServerSupabase } from "@/lib/supabase-db";

const BUCKET_NAME = "contestants";
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

function getExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot >= 0 ? filename.slice(dot).toLowerCase() : "";
}

function extractStoragePath(imageUrl: string): string | null {
  const marker = `/storage/v1/object/public/${BUCKET_NAME}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = imageUrl.slice(idx + marker.length).split("?")[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

export async function saveContestantPhoto(file: File): Promise<string> {
  if (file.size > MAX_PHOTO_BYTES) {
    throw new Error("Photo must be 5 MB or smaller.");
  }

  const ext = getExtension(file.name);
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    throw new Error("Unsupported file type. Allowed: .jpg, .jpeg, .png, .webp");
  }

  const storagePath = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabase = await getServerSupabase();
  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, buffer, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Failed to upload photo: ${error.message}`);
  }

  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(storagePath);
  return data.publicUrl;
}

export async function deleteContestantPhoto(imageUrl: string): Promise<void> {
  const storagePath = extractStoragePath(imageUrl);
  if (!storagePath) return;

  try {
    const supabase = await getServerSupabase();
    await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
  } catch {
    // Ignore cleanup errors so contestant delete/replace never fails
  }
}
