import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { handleApiError, successResponse } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";

    const files = await prisma.file.findMany({
      where: {
        bucket: {
          userId: user.id,
        },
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
      take: 100,
      include: {
        bucket: {
          select: {
            id: true,
            name: true,
          },
        },
        folder: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return successResponse("Pencarian file selesai", {
      query: q,
      total: files.length,
      files,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
