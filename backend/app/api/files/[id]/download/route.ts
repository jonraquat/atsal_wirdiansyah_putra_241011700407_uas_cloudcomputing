import { getUserFromRequest } from "@/lib/auth";
import { assertFileOwnership } from "@/lib/ownership";
import { readStoredFileBuffer } from "@/lib/upload";
import { handleApiError } from "@/lib/response";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: { id: string };
}

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const user = await getUserFromRequest(request);
    const file = await assertFileOwnership(params.id, user.id);

    const fileBuffer = await readStoredFileBuffer(file.storagePath);
    const encodedFileName = encodeURIComponent(file.originalName);

    return new Response(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": file.mimeType || "application/octet-stream",
        "Content-Length": String(fileBuffer.byteLength),
        "Content-Disposition": `attachment; filename="${encodedFileName}"; filename*=UTF-8''${encodedFileName}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
