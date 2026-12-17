import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import { config } from "../config";
import { HttpError } from "./http";

const ALLOWED: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

/** Files are stored under UPLOAD_DIR/<area>/ with random names and served only through access-checked routes. */
export function uploader(area: "kyc" | "documents" | "proofs" | "updates" | "valuations" | "cv") {
  const dir = path.join(config.uploadDir, area);
  fs.mkdirSync(dir, { recursive: true });
  return multer({
    storage: multer.diskStorage({
      destination: dir,
      filename: (_req, file, cb) => cb(null, crypto.randomBytes(16).toString("hex") + ALLOWED[file.mimetype]),
    }),
    limits: { fileSize: 8 * 1024 * 1024, files: 6 },
    fileFilter: (_req, file, cb) => {
      if (ALLOWED[file.mimetype]) cb(null, true);
      else cb(new HttpError(415, "Upload a JPG, PNG, WEBP or PDF"));
    },
  });
}

export const relPath = (area: string, file?: Express.Multer.File) => (file ? `${area}/${file.filename}` : undefined);

export function absPath(rel: string) {
  const p = path.resolve(config.uploadDir, rel);
  if (!p.startsWith(config.uploadDir + path.sep)) throw new HttpError(400, "Bad file path");
  return p;
}
