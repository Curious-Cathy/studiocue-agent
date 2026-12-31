import { createAgentSseResponse, getFalErrorDetails, getFalServerClient } from "@/lib/fal-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ responseId: string }> },
) {
  const { responseId } = await context.params;
  if (!responseId) {
    return Response.json({ error: "Missing responseId." }, { status: 400 });
  }

  try {
    const { agent } = getFalServerClient();
    const stream = agent.responses.stream(responseId, { signal: request.signal });
    return createAgentSseResponse(stream, request.signal);
  } catch (error) {
    const details = getFalErrorDetails(error);
    return Response.json({ error: details.message }, { status: details.status });
  }
}
