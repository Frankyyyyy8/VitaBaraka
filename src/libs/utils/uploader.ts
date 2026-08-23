/** Reusable image upload configuration required by member and supplement domains. */
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";
import AppError, { HttpCode, Message } from "../Errors";

export default function uploader(folder: "members" | "supplements") {
  const destination = path.resolve("uploads", folder);
  fs.mkdirSync(destination, { recursive: true });

  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, callback) => callback(null, destination),
      filename: (_req, file, callback) =>
        callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 5 * 1024 * 1024, files: 5 },
    fileFilter: (_req, file, callback) =>
      file.mimetype.startsWith("image/")
        ? callback(null, true)
        : callback(new AppError(HttpCode.BAD_REQUEST, Message.IMAGE_FILES_ONLY)),
  });
}
