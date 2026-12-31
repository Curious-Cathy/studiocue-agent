import {
  getFalErrorDetails,
  getFalServerClient,
  serializeAgentResponse,
} from "@/lib/fal-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ responseId: string }> },
) {
  const { responseId } = await context.params;
  if (!responseId) {
    return Response.json({ error: "Missing responseId." }, { status: 400 });
  }

  try {
    const { agent } = getFalServerClient();
    const updated = await agent.responses.cancel(responseId);
    return Response.json(serializeAgentResponse(updated));
  } catch (error) {
    const details = getFalErrorDetails(error);
    return Response.json({ error: details.message }, { status: details.status });
  }
}
