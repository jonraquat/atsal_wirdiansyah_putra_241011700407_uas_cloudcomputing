import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { assertBucketOwnership } from "@/lib/ownership";
import { handleApiError, successResponse } from "@/lib/response";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: { id: string };
}

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const user = await getUserFromRequest(request);
    const bucket = await assertBucketOwnership(params.id, user.id);

    const [aggregate, folderCount, latestFile] = await Promise.all([
      prisma.file.aggregate({
        where: { bucketId: bucket.id },
        _count: { id: true },
        _sum: { size: true },
      }),
      prisma.folder.count({
        where: { bucketId: bucket.id },
      }),
      prisma.file.findFirst({
        where: { bucketId: bucket.id },
        orderBy: { updatedAt: "desc" },
        select: { updatedAt: true },
      }),
    ]);

    return successResponse("Statistik bucket berhasil diambil", {
      bucketId: bucket.id,
      name: bucket.name,
      totalFiles: aggregate._count.id,
      totalFolders: folderCount,
      totalSize: aggregate._sum.size ?? 0,
      lastUpdatedAt: latestFile?.updatedAt ?? bucket.updatedAt,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
