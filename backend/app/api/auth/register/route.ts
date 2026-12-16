import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signToken } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { ApiError, handleApiError, successResponse } from "@/lib/response";
import { DEFAULT_BUCKETS_SEED } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`auth:register:${ip}`, 20, 15 * 60 * 1000);
    if (!rate.allowed) {
      throw new ApiError(
        `Terlalu banyak percobaan registrasi. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        429
      );
    }

    const body: unknown = await request.json().catch(() => {
      throw new ApiError("Body JSON tidak valid", 400);
    });
    const parsed = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: { id: true },
    });
    if (existing) {
      throw new ApiError("Email sudah terdaftar", 409);
    }

    const hashedPassword = await bcrypt.hash(parsed.password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: parsed.name,
          email: parsed.email,
          password: hashedPassword,
          role: "USER",
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      });

      for (const seedBucket of DEFAULT_BUCKETS_SEED) {
        const createdBucket = await tx.bucket.create({
          data: {
            name: seedBucket.name,
            description: seedBucket.description,
            userId: createdUser.id,
          },
          select: { id: true },
        });

        await tx.folder.createMany({
          data: seedBucket.folders.map((folderName) => ({
            name: folderName,
            bucketId: createdBucket.id,
            parentFolderId: null,
          })),
        });
      }

      return createdUser;
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return successResponse(
      "Registrasi berhasil. 5 bucket default dan folder awal telah dibuat.",
      { token, user },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
