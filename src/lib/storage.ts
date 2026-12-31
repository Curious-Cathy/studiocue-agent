import type { AgentResponseView } from "@fal-ai/client";
import type { ConversationRecord } from "@/lib/types";

const CONVERSATIONS_KEY = "studiocue.conversations.v1";
const ACTIVE_ID_KEY = "studiocue.activeId.v1";

export function isTerminalResponse(response?: AgentResponseView): boolean {
  if (!response) return false;
  return ["completed", "incomplete", "failed", "cancelled"].includes(
    response.status,
  );
}

/**
 * True when fal is actively working (queued, running, or cancelling)
 * and we should reconnect the live SSE stream on reload/reopen.
 */
export function isResponseInFlight(response?: AgentResponseView): boolean {
  if (!response) return false;
  if (isTerminalResponse(response)) return false;
  return response.fal.phase !== "waiting_for_input";
}

export function loadConversations(): ConversationRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ConversationRecord[];
    if (!Array.isArray(parsed)) return [];
    return [...parsed].sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveConversations(conversations: ConversationRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CONVERSATIONS_KEY,
      JSON.stringify(conversations),
    );
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function loadActiveConversationId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveConversationId(id: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_ID_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_ID_KEY);
    }
  } catch {
    // Ignore storage errors.
  }
}
