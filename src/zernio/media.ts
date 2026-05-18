import { readFile, stat } from "node:fs/promises";
import { basename, extname, isAbsolute, resolve } from "node:path";
import type { MediaType } from "./types.js";

interface MimeEntry {
  mime: string;
  type: MediaType;
}

const MIME_BY_EXT: Record<string, MimeEntry> = {
  // images
  ".jpg": { mime: "image/jpeg", type: "image" },
  ".jpeg": { mime: "image/jpeg", type: "image" },
  ".png": { mime: "image/png", type: "image" },
  ".gif": { mime: "image/gif", type: "image" },
  ".webp": { mime: "image/webp", type: "image" },
  // videos
  ".mp4": { mime: "video/mp4", type: "video" },
  ".mov": { mime: "video/quicktime", type: "video" },
  ".webm": { mime: "video/webm", type: "video" },
  ".avi": { mime: "video/x-msvideo", type: "video" },
  // documents (LinkedIn supports PDF)
  ".pdf": { mime: "application/pdf", type: "document" },
};

export interface ResolvedFile {
  absolutePath: string;
  filename: string;
  contentType: string;
  mediaType: MediaType;
  size: number;
  body: Buffer;
}

export async function resolveLocalFile(path: string): Promise<ResolvedFile> {
  const absolutePath = isAbsolute(path) ? path : resolve(process.cwd(), path);
  const info = await stat(absolutePath).catch((err) => {
    throw new Error(`Cannot stat file '${absolutePath}': ${(err as Error).message}`);
  });
  if (!info.isFile()) {
    throw new Error(`Path is not a regular file: ${absolutePath}`);
  }
  const ext = extname(absolutePath).toLowerCase();
  const entry = MIME_BY_EXT[ext];
  if (!entry) {
    throw new Error(
      `Unsupported file extension '${ext}'. Supported: ${Object.keys(MIME_BY_EXT).join(", ")}`
    );
  }
  const body = await readFile(absolutePath);
  return {
    absolutePath,
    filename: basename(absolutePath),
    contentType: entry.mime,
    mediaType: entry.type,
    size: info.size,
    body,
  };
}

export const SUPPORTED_EXTENSIONS = Object.keys(MIME_BY_EXT);
