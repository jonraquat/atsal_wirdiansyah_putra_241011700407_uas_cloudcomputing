import jwt, { type SignOptions } from "jsonwebtoken";
import { prisma } from "./prisma";
import { ApiError } from "./response";

export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: Date;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new ApiError("Konfigurasi JWT_SECRET server belum valid", 500);
  }
  return secret;
}

export function signToken(payload: JwtPayload): string {
  const secret = getJwtSecret();
  const expiresIn = (process.env.JWT_EXPIRES_IN || "7d") as SignOptions["expiresIn"];
  return jwt.sign(payload, secret, { expiresIn });
}

export function verifyToken(token: string): JwtPayload {
  const secret = getJwtSecret();
  try {
    const decoded = jwt.verify(token, secret);
    if (typeof decoded === "string" || !decoded || typeof decoded.userId !== "string") {
      throw new ApiError("Token tidak valid", 401);
    }
    return {
      userId: decoded.userId,
      email: typeof decoded.email === "string" ? decoded.email : "",
      role: typeof decoded.role === "string" ? decoded.role : "USER",
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError("Token tidak valid atau sudah kedaluwarsa", 401);
  }
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token.trim();
}

export async function getUserFromRequest(request: Request): Promise<AuthenticatedUser> {
  const token = extractBearerToken(request);
  if (!token) {
    throw new ApiError("Autentikasi diperlukan", 401);
  }

  const payload = verifyToken(token);
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new ApiError("Pengguna tidak ditemukan atau sesi tidak valid", 401);
  }

  return user;
}
