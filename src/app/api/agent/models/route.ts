import { getFalErrorDetails, getFalServerClient } from "@/lib/fal-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { agent } = getFalServerClient();
    const [imagePage, videoPage] = await Promise.all([
      agent.models.list({ categories: ["text-to-image"], limit: 15 }),
      agent.models.list({ categories: ["text-to-video"], limit: 15 }),
    ]);

    return Response.json({
      available: true,
      imageModels: imagePage.items.map((m) => ({
        id: m.modelId || m.id,
        title: m.title || m.modelId || m.id,
      })),
      videoModels: videoPage.items.map((m) => ({
        id: m.modelId || m.id,
        title: m.title || m.modelId || m.id,
      })),
    });
  } catch (error) {
    const details = getFalErrorDetails(error);
    return Response.json({
      available: false,
      imageModels: [],
      videoModels: [],
      error: details.message,
    });
  }
}
