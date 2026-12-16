import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { assertBucketOwnership } from "@/lib/ownership";
import { createFolderSchema } from "@/lib/validators";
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
    const hasParentParam = searchParams.has("parentFolderId");
    const rawParent = searchParams.get("parentFolderId");

    let whereParent: string | null | undefined = undefined;
    if (hasParentParam) {
      whereParent =
        rawParent === null || rawParent === "" || rawParent === "null" || rawParent === "root"
          ? null
          : rawParent;
    }

    const folders = await prisma.folder.findMany({
      where: {
        bucketId: bucket.id,
        ...(hasParentParam ? { parentFolderId: whereParent } : {}),
      },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            files: true,
            subfolders: true,
          },
        },
      },
    });

    const formatted = folders.map((f) => ({
      id: f.id,
      name: f.name,
      bucketId: f.bucketId,
      parentFolderId: f.parentFolderId,
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
      fileCount: f._count.files,
      subfolderCount: f._count.subfolders,
    }));

    return successResponse("Daftar folder berhasil diambil", {
      folders: formatted,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const user = await getUserFromRequest(request);
    const bucket = await assertBucketOwnership(params.id, user.id);

    const body: unknown = await request.json().catch(() => {
      throw new ApiError("Body JSON tidak valid", 400);
    });
    const parsed = createFolderSchema.parse(body);
    const parentFolderId = parsed.parentFolderId ?? null;

    if (parentFolderId) {
      const parentFolder = await prisma.folder.findUnique({
        where: { id: parentFolderId },
        select: { id: true, bucketId: true },
      });
      if (!parentFolder || parentFolder.bucketId !== bucket.id) {
        throw new ApiError("Folder induk tidak ditemukan di bucket ini", 404);
      }
    }

    const existing = await prisma.folder.findFirst({
      where: {
        bucketId: bucket.id,
        parentFolderId,
        name: {
          equals: parsed.name,
          mode: "insensitive",
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ApiError(`Folder "${parsed.name}" sudah ada di lokasi ini`, 409);
    }

    const folder = await prisma.folder.create({
      data: {
        name: parsed.name,
        bucketId: bucket.id,
        parentFolderId,
      },
    });

    return successResponse(
      "Folder berhasil dibuat",
      {
        folder: {
          ...folder,
          fileCount: 0,
          subfolderCount: 0,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
