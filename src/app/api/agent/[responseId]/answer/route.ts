import type { AgentAnswer } from "@fal-ai/client";
import {
  getFalErrorDetails,
  getFalServerClient,
  serializeAgentResponse,
} from "@/lib/fal-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface AnswerBody {
  input_request_id?: string;
  answer?: AgentAnswer;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ responseId: string }> },
) {
  const { responseId } = await context.params;
  if (!responseId) {
    return Response.json({ error: "Missing responseId." }, { status: 400 });
  }

  let body: AnswerBody;
  try {
    body = (await request.json()) as AnswerBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.input_request_id || !body.answer) {
    return Response.json(
      { error: "input_request_id and answer are required." },
      { status: 400 },
    );
  }

  try {
    const { agent } = getFalServerClient();
    const updated = await agent.responses.answer(responseId, {
      input_request_id: body.input_request_id,
      answer: body.answer,
    });
    return Response.json(serializeAgentResponse(updated));
  } catch (error) {
    const details = getFalErrorDetails(error);
    return Response.json({ error: details.message }, { status: details.status });
  }
}
