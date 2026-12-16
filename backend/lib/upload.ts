import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { del, get, put } from "@vercel/blob";
import { ApiError } from "./response";

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_FILE_TYPES: Record<string, readonly string[]> = {
  pdf: ["application/pdf"],
  docx: [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  xlsx: [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
};

function isVercelBlobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function getBlobAccess(): "private" | "public" {
  return process.env.BLOB_ACCESS === "public" ? "public" : "private";
}

export function isRemoteStoragePath(storagePath: string): boolean {
  return storagePath.startsWith("http://") || storagePath.startsWith("https://");
}

export function getUploadRoot(): string {
  if (process.env.UPLOAD_DIR) {
    return path.resolve(process.cwd(), process.env.UPLOAD_DIR);
  }
  if (process.env.VERCEL === "1") {
    return path.resolve("/tmp", "uploads");
  }
  return path.resolve(process.cwd(), "./uploads");
}

export function sanitizeFileName(rawName: string): string {
  const baseName = path.basename(rawName).trim();
  const parsed = path.parse(baseName);
  const cleanStem = parsed.name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[_.-]+|[_.-]+$/g, "")
    .slice(0, 100);
  const cleanExt = parsed.ext.toLowerCase().replace(/[^a-z0-9.]/g, "");
  return `${cleanStem || "file"}${cleanExt}`;
}

export function validateUploadedFile(file: File): {
  extension: string;
  mimeType: string;
  sanitizedName: string;
} {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new ApiError("File wajib diunggah", 400);
  }

  if (file.size <= 0) {
    throw new ApiError("File tidak boleh kosong", 400);
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new ApiError("Ukuran file maksimal 10 MB", 400);
  }

  const sanitizedName = sanitizeFileName(file.name);
  const extWithDot = path.extname(sanitizedName).toLowerCase();
  const extension = extWithDot.startsWith(".") ? extWithDot.slice(1) : extWithDot;

  const allowedMimes = ALLOWED_FILE_TYPES[extension];
  if (!allowedMimes) {
    throw new ApiError(
      "Ekstensi file tidak diizinkan. Gunakan PDF, DOCX, XLSX, atau JPG/JPEG",
      400
    );
  }

  const mimeType = (file.type || "").toLowerCase();
  if (!allowedMimes.includes(mimeType)) {
    throw new ApiError(
      `Tipe MIME (${mimeType || "tidak diketahui"}) tidak sesuai untuk file .${extension}`,
      400
    );
  }

  return { extension, mimeType, sanitizedName };
}

export function resolveSafeStoragePath(relativePath: string): string {
  const uploadRoot = getUploadRoot();
  const normalizedRel = relativePath.replace(/^[/\\]+/, "");
  const resolved = path.resolve(uploadRoot, normalizedRel);
  if (!resolved.startsWith(uploadRoot + path.sep)) {
    throw new ApiError("Path file tidak valid", 400);
  }
  return resolved;
}

export async function saveUploadedFile(
  userId: string,
  bucketId: string,
  file: File
): Promise<{
  originalName: string;
  storedName: string;
  mimeType: string;
  extension: string;
  size: number;
  storagePath: string;
}> {
  const { extension, mimeType, sanitizedName } = validateUploadedFile(file);
  const storedName = `${crypto.randomUUID()}-${sanitizedName}`;
  const relativePath = path.posix.join(userId, bucketId, storedName);
  const buffer = Buffer.from(await file.arrayBuffer());

  if (isVercelBlobEnabled()) {
    const blob = await put(`uploads/${relativePath}`, buffer, {
      access: getBlobAccess(),
      contentType: mimeType,
      addRandomSuffix: false,
    });
    return {
      originalName: path.basename(file.name).trim() || sanitizedName,
      storedName,
      mimeType,
      extension,
      size: buffer.byteLength,
      storagePath: blob.url,
    };
  }

  const absolutePath = resolveSafeStoragePath(relativePath);
  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, buffer);

  return {
    originalName: path.basename(file.name).trim() || sanitizedName,
    storedName,
    mimeType,
    extension,
    size: buffer.byteLength,
    storagePath: relativePath,
  };
}

export async function readStoredFileBuffer(storagePath: string): Promise<Buffer> {
  if (isRemoteStoragePath(storagePath)) {
    if (isVercelBlobEnabled()) {
      const result = await get(storagePath, { access: getBlobAccess() });
      if (!result || result.statusCode !== 200 || !result.stream) {
        throw new ApiError("File fisik tidak ditemukan di cloud storage", 404);
      }
      const arrayBuffer = await new Response(result.stream).arrayBuffer();
      return Buffer.from(arrayBuffer);
    }

    const response = await fetch(storagePath, { cache: "no-store" });
    if (!response.ok) {
      throw new ApiError("File fisik tidak ditemukan di cloud storage", 404);
    }
    return Buffer.from(await response.arrayBuffer());
  }

  const absolutePath = resolveSafeStoragePath(storagePath);
  return fs.readFile(absolutePath).catch(() => {
    throw new ApiError("File fisik tidak ditemukan di penyimpanan", 404);
  });
}

export async function deletePhysicalFile(storagePath: string): Promise<void> {
  if (isRemoteStoragePath(storagePath)) {
    if (!isVercelBlobEnabled()) return;
    try {
      await del(storagePath);
    } catch (err) {
      console.error("[DELETE_BLOB_WARNING]", storagePath, err);
    }
    return;
  }

  try {
    const absolutePath = resolveSafeStoragePath(storagePath);
    await fs.unlink(absolutePath);
  } catch (err) {
    const nodeErr = err as NodeJS.ErrnoException;
    if (nodeErr.code !== "ENOENT") {
      console.error("[DELETE_FILE_WARNING]", storagePath, err);
    }
  }
}

export async function deleteBucketDirectory(userId: string, bucketId: string): Promise<void> {
  if (isVercelBlobEnabled()) {
    // File blob individu sudah dihapus via deletePhysicalFile pada loop penghapusan bucket
    return;
  }
  try {
    const relativeDir = path.posix.join(userId, bucketId);
    const absoluteDir = resolveSafeStoragePath(relativeDir);
    await fs.rm(absoluteDir, { recursive: true, force: true });
  } catch (err) {
    console.error("[DELETE_BUCKET_DIR_WARNING]", bucketId, err);
  }
}
