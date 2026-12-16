import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signToken } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { ApiError, handleApiError, successResponse } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`auth:login:${ip}`, 30, 15 * 60 * 1000);
    if (!rate.allowed) {
      throw new ApiError(
        `Terlalu banyak percobaan login. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        429
      );
    }

    const body: unknown = await request.json().catch(() => {
      throw new ApiError("Body JSON tidak valid", 400);
    });
    const parsed = loginSchema.parse(body);

    const userRecord = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        role: true,
        createdAt: true,
      },
    });

    if (!userRecord) {
      throw new ApiError("Email atau password salah", 401);
    }

    const passwordMatches = await bcrypt.compare(parsed.password, userRecord.password);
    if (!passwordMatches) {
      throw new ApiError("Email atau password salah", 401);
    }

    const token = signToken({
      userId: userRecord.id,
      email: userRecord.email,
      role: userRecord.role,
    });

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      role: userRecord.role,
      createdAt: userRecord.createdAt,
    };

    return successResponse("Login berhasil", { token, user });
  } catch (error) {
    return handleApiError(error);
  }
}
