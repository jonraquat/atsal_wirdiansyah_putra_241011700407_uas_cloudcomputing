import { prisma } from "./prisma";
import { ApiError } from "./response";

export async function assertBucketOwnership(bucketId: string, userId: string) {
  const bucket = await prisma.bucket.findUnique({
    where: { id: bucketId },
  });

  if (!bucket || bucket.userId !== userId) {
    throw new ApiError("Bucket tidak ditemukan", 404);
  }

  return bucket;
}

export async function assertFolderOwnership(folderId: string, userId: string) {
  const folder = await prisma.folder.findUnique({
    where: { id: folderId },
    include: {
      bucket: {
        select: {
          id: true,
          userId: true,
          name: true,
        },
      },
    },
  });

  if (!folder || folder.bucket.userId !== userId) {
    throw new ApiError("Folder tidak ditemukan", 404);
  }

  return folder;
}

export async function assertFileOwnership(fileId: string, userId: string) {
  const file = await prisma.file.findUnique({
    where: { id: fileId },
    include: {
      bucket: {
        select: {
          id: true,
          userId: true,
          name: true,
        },
      },
    },
  });

  if (!file || file.bucket.userId !== userId) {
    throw new ApiError("File tidak ditemukan", 404);
  }

  return file;
}
