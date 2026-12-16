import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { assertBucketOwnership } from "@/lib/ownership";
import { deleteBucketDirectory, deletePhysicalFile } from "@/lib/upload";
import { handleApiError, successResponse } from "@/lib/response";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: { id: string };
}

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const user = await getUserFromRequest(request);
    const bucket = await assertBucketOwnership(params.id, user.id);

    const files = await prisma.file.findMany({
      where: { bucketId: bucket.id },
      select: { storagePath: true },
    });

    await prisma.$transaction(async (tx) => {
      await tx.file.deleteMany({ where: { bucketId: bucket.id } });
      await tx.folder.deleteMany({ where: { bucketId: bucket.id } });
      await tx.bucket.delete({ where: { id: bucket.id } });
    });

    await Promise.all(files.map((f) => deletePhysicalFile(f.storagePath)));
    await deleteBucketDirectory(user.id, bucket.id);

    return successResponse(`Bucket "${bucket.name}" berhasil dihapus`, {
      id: bucket.id,
      deletedFiles: files.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
