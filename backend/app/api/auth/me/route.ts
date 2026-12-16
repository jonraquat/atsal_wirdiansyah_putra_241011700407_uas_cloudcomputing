import { getUserFromRequest } from "@/lib/auth";
import { handleApiError, successResponse } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    return successResponse("Data profil pengguna berhasil diambil", { user });
  } catch (error) {
    return handleApiError(error);
  }
}
