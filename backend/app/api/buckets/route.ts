import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { createBucketSchema } from "@/lib/validators";
import { ApiError, handleApiError, successResponse } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);

    const buckets = await prisma.bucket.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: {
            files: true,
            folders: true,
          },
        },
      },
    });

    const sizeGroups = await prisma.file.groupBy({
      by: ["bucketId"],
      where: {
        bucket: { userId: user.id },
      },
      _sum: {
        size: true,
      },
    });

    const sizeByBucket = new Map<string, number>();
    for (const group of sizeGroups) {
      sizeByBucket.set(group.bucketId, group._sum.size ?? 0);
    }

    const formatted = buckets.map((b) => ({
      id: b.id,
      name: b.name,
      description: b.description,
      userId: b.userId,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
      fileCount: b._count.files,
      folderCount: b._count.folders,
      totalSize: sizeByBucket.get(b.id) ?? 0,
    }));

    return successResponse("Daftar bucket berhasil diambil", {
      buckets: formatted,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    const body: unknown = await request.json().catch(() => {
      throw new ApiError("Body JSON tidak valid", 400);
    });
    const parsed = createBucketSchema.parse(body);

    const existing = await prisma.bucket.findUnique({
      where: {
        userId_name: {
          userId: user.id,
          name: parsed.name,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ApiError(`Bucket "${parsed.name}" sudah ada`, 409);
    }

    const bucket = await prisma.bucket.create({
      data: {
        name: parsed.name,
        description: parsed.description ?? null,
        userId: user.id,
      },
    });

    return successResponse(
      "Bucket berhasil dibuat",
      {
        bucket: {
          ...bucket,
          fileCount: 0,
          folderCount: 0,
          totalSize: 0,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
