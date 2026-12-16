import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { assertBucketOwnership } from "@/lib/ownership";
import { saveUploadedFile } from "@/lib/upload";
import { ApiError, handleApiError, successResponse } from "@/lib/response";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: { id: string };
}

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const user = await getUserFromRequest(request);
    const bucket = await assertBucketOwnership(params.id, user.id);

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const rawFolderId = searchParams.get("folderId");
    const hasFolderParam = searchParams.has("folderId");
    const includeAll = searchParams.get("all") === "true";

    let folderFilter: { folderId?: string | null } = {};
    if (!includeAll) {
      if (hasFolderParam && rawFolderId && rawFolderId !== "null" && rawFolderId !== "root") {
        folderFilter = { folderId: rawFolderId };
      } else if (!q) {
        folderFilter = { folderId: null };
      }
    }

    const files = await prisma.file.findMany({
      where: {
        bucketId: bucket.id,
        ...folderFilter,
        ...(q
          ? {
              originalName: {
                contains: q,
                mode: "insensitive",
              },
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        folder: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return successResponse("Daftar file berhasil diambil", { files });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const user = await getUserFromRequest(request);
    const bucket = await assertBucketOwnership(params.id, user.id);

    const formData = await request.formData().catch(() => {
      throw new ApiError("Format multipart/form-data tidak valid", 400);
    });

    const uploadedEntry = formData.get("file");
    if (!uploadedEntry || !(uploadedEntry instanceof File)) {
      throw new ApiError("Field 'file' wajib disertakan", 400);
    }

    const rawFolderId = formData.get("folderId");
    let folderId: string | null = null;
    if (typeof rawFolderId === "string" && rawFolderId.trim() !== "" && rawFolderId !== "null") {
      const targetFolder = await prisma.folder.findUnique({
        where: { id: rawFolderId.trim() },
        select: { id: true, bucketId: true },
      });
      if (!targetFolder || targetFolder.bucketId !== bucket.id) {
        throw new ApiError("Folder tujuan tidak ditemukan di bucket ini", 404);
      }
      folderId = targetFolder.id;
    }

    const saved = await saveUploadedFile(user.id, bucket.id, uploadedEntry);

    const createdFile = await prisma.file.create({
      data: {
        originalName: saved.originalName,
        storedName: saved.storedName,
        mimeType: saved.mimeType,
        extension: saved.extension,
        size: saved.size,
        storagePath: saved.storagePath,
        bucketId: bucket.id,
        folderId,
      },
      include: {
        folder: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return successResponse("File berhasil diunggah", { file: createdFile }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
