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

export default function uploader(
  folder: "members" | "supplements",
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
