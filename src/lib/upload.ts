import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

export async function saveContestantPhoto(file: File): Promise<string> {
  if (file.size > MAX_PHOTO_BYTES) {
    throw new Error("Photo must be 5 MB or smaller.");
  }
  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(
      "Unsupported file type. Allowed: .jpg, .jpeg, .png, .webp"
    );
  }

  const uploadDir = path.join(
    process.cwd(),
    "public",
    "uploads",
    "contestants"
  );
  await fs.mkdir(uploadDir, { recursive: true });

  const filename = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
  const filepath = path.join(uploadDir, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(filepath, buffer);

  return `/uploads/contestants/${filename}`;
}
