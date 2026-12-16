import { successResponse } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET() {
  return successResponse("Kampus Cloud Storage API aktif", {
    service: "kampus-cloud-storage-backend",
    project: "Atsal Wirdiansyah Putra_241011700407_UAS_Cloud Computing",
    timestamp: new Date().toISOString(),
  });
}
