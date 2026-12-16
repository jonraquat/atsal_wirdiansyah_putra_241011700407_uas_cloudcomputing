import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { assertFileOwnership } from "@/lib/ownership";
import { deletePhysicalFile } from "@/lib/upload";
import { handleApiError, successResponse } from "@/lib/response";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: { id: string };
}

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const user = await getUserFromRequest(request);
    const file = await assertFileOwnership(params.id, user.id);

    await prisma.file.delete({
      where: { id: file.id },
    });

    await deletePhysicalFile(file.storagePath);

    return successResponse(`File "${file.originalName}" berhasil dihapus`, {
      id: file.id,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
