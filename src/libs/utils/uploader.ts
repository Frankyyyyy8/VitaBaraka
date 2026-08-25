/** Reusable image upload configuration required by member and supplement domains. */
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";
import AppError, { HttpCode, Message } from "../Errors";

interface UploadOptions {
  maxFileSize?: number;
  maxFiles?: number;
}

const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Remove only files inside uploads/members; cleanup never overrides saved DB state. */
export async function removeUploadedMemberImage(imagePath?: string) {
  if (!imagePath?.startsWith("/uploads/members/")) return;
  const memberUploadRoot = path.resolve("uploads", "members");
  const filePath = path.resolve(memberUploadRoot, path.basename(imagePath));
  if (path.dirname(filePath) !== memberUploadRoot) return;
  try {
    await fs.promises.unlink(filePath);
  } catch {
    // Missing or locked files can be cleaned later without breaking the profile.
  }
}

export default function uploader(
  folder: "members" | "supplements" | "articles",
  options: UploadOptions = {},
) {
  const destination = path.resolve("uploads", folder);
  fs.mkdirSync(destination, { recursive: true });
  const maxFileSize = options.maxFileSize ?? 5 * 1024 * 1024;
  const maxFiles = options.maxFiles ?? 5;

  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, callback) => callback(null, destination),
      filename: (_req, file, callback) =>
        callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: maxFileSize, files: maxFiles },
    fileFilter: (_req, file, callback) =>
      allowedImageTypes.has(file.mimetype)
        ? callback(null, true)
        : callback(new AppError(HttpCode.BAD_REQUEST, Message.IMAGE_FILES_ONLY)),
  });
}
