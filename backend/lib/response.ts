import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export interface ApiResponsePayload<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 400, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function successResponse<T>(
  message: string,
  data?: T,
  status = 200
): NextResponse<ApiResponsePayload<T>> {
  const payload: ApiResponsePayload<T> = {
    success: true,
    message,
  };
  if (data !== undefined) {
    payload.data = data;
  }
  return NextResponse.json(payload, { status });
}

export function errorResponse(
  message: string,
  status = 400,
  details?: unknown
): NextResponse<ApiResponsePayload<unknown>> {
  const payload: ApiResponsePayload<unknown> = {
    success: false,
    message,
  };
  if (details !== undefined) {
    payload.data = details;
  }
  return NextResponse.json(payload, { status });
}

export function handleApiError(error: unknown): NextResponse<ApiResponsePayload<unknown>> {
  if (error instanceof ApiError) {
    return errorResponse(error.message, error.statusCode, error.details);
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    const message = firstIssue
      ? `${firstIssue.path.join(".") || "input"}: ${firstIssue.message}`
      : "Validasi input gagal";
    return errorResponse(message, 400, { issues: error.issues });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return errorResponse("Data sudah ada (duplikat)", 409);
    }
    if (error.code === "P2025") {
      return errorResponse("Data tidak ditemukan", 404);
    }
  }

  console.error("[API_ERROR]", error);
  return errorResponse("Terjadi kesalahan internal server", 500);
}
