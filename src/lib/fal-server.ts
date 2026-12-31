import { AgentRequestError, createFalClient } from "@fal-ai/client";
import type { AgentResponseView } from "@fal-ai/client";

/**
 * Returns a configured server-only fal client using FAL_KEY from .env.local.
 * Throws if FAL_KEY is missing so routes fail fast before making API calls.
 */
export function getFalServerClient() {
  const apiKey = process.env.FAL_KEY?.trim();
  if (!apiKey) {
    throw new Error("FAL_KEY is not set in .env.local on the server.");
  }

  return createFalClient({
    credentials: apiKey,
    retry: { maxRetries: 2 },
  });
}

/**
 * Turns SDK / HTTP errors into a clean message and status code for API callers.
 */
export function getFalErrorDetails(error: unknown): {
  message: string;
  status: number;
  responseId?: string;
} {
  if (error instanceof AgentRequestError) {
    const status = error.status ?? 502;
    const message = error.message || "Agent request failed.";
    return { message, status, responseId: error.responseId };
  }

  if (error instanceof Error) {
    const status = error.message.includes("FAL_KEY") ? 500 : 500;
    return { message: error.message, status };
  }

  return { message: "Unexpected server error.", status: 500 };
}

/**
 * Materializes non-enumerable getters on AgentResponseView so JSON.stringify
 * preserves output_text, artifacts, final_artifacts, and pending_inputs.
 */
export function serializeAgentResponse(view: AgentResponseView): AgentResponseView {
  return {
    ...view,
    output_text: view.output_text,
    artifacts: view.artifacts,
    final_artifacts: view.final_artifacts,
    pending_inputs: view.pending_inputs,
  };
}

/**
 * Streams an AsyncIterable of full AgentResponseView snapshots over Server-Sent Events (SSE).
 */
export function createAgentSseResponse(
  stream: AsyncIterable<AgentResponseView>,
  signal: AbortSignal,
): Response {
  const encoder = new TextEncoder();

  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      const sendEvent = (event: string, data: unknown) => {
        const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
        controller.enqueue(encoder.encode(payload));
      };

      try {
        for await (const snapshot of stream) {
          if (signal.aborted) break;
          sendEvent("snapshot", serializeAgentResponse(snapshot));
        }
        if (!signal.aborted) {
          sendEvent("done", {});
        }
      } catch (error) {
        if (!signal.aborted) {
          sendEvent("error", getFalErrorDetails(error));
        }
      } finally {
        try {
          controller.close();
        } catch {
          // Stream may already be closed when the browser disconnects.
        }
      }
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
