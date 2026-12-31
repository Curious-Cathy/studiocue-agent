import type { AgentResponseView } from "@fal-ai/client";

export interface SseHandlers {
  onSnapshot: (snapshot: AgentResponseView) => void;
  onError: (message: string) => void;
  onDone: () => void;
}

/**
 * Reads a text/event-stream response from our /api/agent/* routes
 * and dispatches parsed snapshot, error, and done events.
 */
export async function readAgentSseStream(
  res: Response,
  handlers: SseHandlers,
): Promise<void> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // Ignore JSON parse errors on non-JSON error bodies.
    }
    handlers.onError(message);
    return;
  }

  if (!res.body) {
    handlers.onError("No response stream received from server.");
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let receivedDone = false;

  const processBlock = (rawBlock: string) => {
    const lines = rawBlock.split(/\r?\n/);
    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join("\n");

    if (eventName === "snapshot") {
      const snapshot = JSON.parse(rawData) as AgentResponseView;
      handlers.onSnapshot(snapshot);
    } else if (eventName === "error") {
      const payload = JSON.parse(rawData) as { message?: string };
      handlers.onError(payload.message ?? "Agent stream error.");
    } else if (eventName === "done") {
      receivedDone = true;
      handlers.onDone();
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split(/\r?\n\r?\n/);
    buffer = blocks.pop() ?? "";

    for (const block of blocks) {
      if (block.trim()) processBlock(block);
    }
  }

  if (buffer.trim()) {
    processBlock(buffer);
  }

  if (!receivedDone) {
    handlers.onDone();
  }
}
