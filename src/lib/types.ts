import type { AgentResponseView } from "@fal-ai/client";

export interface MediaAttachment {
  url: string;
  kind: "image" | "video";
  mimeType?: string;
  label: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: number;
  /** Kept for backwards compatibility with Step 5 localStorage chats. */
  imageUrls?: string[];
  attachments?: MediaAttachment[];
  /** Latest full snapshot from fal Agent SDK (replaced on every stream update, never appended). */
  response?: AgentResponseView;
  error?: string;
}

export interface ConversationRecord {
  id: string;
  title: string;
  falConversationId?: string;
  activeResponseId?: string;
  updatedAt: number;
  messages: ChatMessage[];
}
