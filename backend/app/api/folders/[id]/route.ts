import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { assertFolderOwnership } from "@/lib/ownership";
import { deletePhysicalFile } from "@/lib/upload";
import { handleApiError, successResponse } from "@/lib/response";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: { id: string };
}

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const user = await getUserFromRequest(request);
    const rootFolder = await assertFolderOwnership(params.id, user.id);

    // Kumpulkan semua subfolder secara rekursif (BFS) agar file fisik ikut terhapus
    const allFolderIds: string[] = [rootFolder.id];
    let frontier: string[] = [rootFolder.id];

    while (frontier.length > 0) {
      const children = await prisma.folder.findMany({
        where: { parentFolderId: { in: frontier } },
        select: { id: true },
      });
      const childIds = children.map((c) => c.id);
      if (childIds.length > 0) {
        allFolderIds.push(...childIds);
      }
      frontier = childIds;
    }

    const filesToDelete = await prisma.file.findMany({
      where: { folderId: { in: allFolderIds } },
      select: { storagePath: true },
    });

    await prisma.$transaction(async (tx) => {
      await tx.file.deleteMany({
        where: { folderId: { in: allFolderIds } },
      });
      await tx.folder.delete({
        where: { id: rootFolder.id },
      });
    });

    await Promise.all(filesToDelete.map((f) => deletePhysicalFile(f.storagePath)));

    return successResponse(`Folder "${rootFolder.name}" berhasil dihapus`, {
      id: rootFolder.id,
      deletedFolders: allFolderIds.length,
      deletedFiles: filesToDelete.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
