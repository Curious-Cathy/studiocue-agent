import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ChatMessage, ConversationRecord } from "@/lib/types";

let cachedClient: SupabaseClient | null = null;

function getNormalizedSupabaseUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    getNormalizedSupabaseUrl() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  const url = getNormalizedSupabaseUrl();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return null;
  if (!cachedClient) {
    cachedClient = createClient(url, key);
  }
  return cachedClient;
}

interface ConversationRow {
  id: string;
  user_id: string;
  title: string;
  fal_conversation_id: string | null;
  active_response_id: string | null;
  messages: ChatMessage[];
  updated_at: number;
}

export async function fetchUserConversations(
  userId: string,
): Promise<ConversationRecord[]> {
  const client = getSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from("conversations")
    .select("id, user_id, title, fal_conversation_id, active_response_id, messages, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error || !data) return [];

  return (data as ConversationRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    falConversationId: row.fal_conversation_id ?? undefined,
    activeResponseId: row.active_response_id ?? undefined,
    updatedAt: Number(row.updated_at),
    messages: Array.isArray(row.messages) ? row.messages : [],
  }));
}

export async function upsertUserConversation(
  userId: string,
  conv: ConversationRecord,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await client.from("conversations").upsert({
    id: conv.id,
    user_id: userId,
    title: conv.title,
    fal_conversation_id: conv.falConversationId ?? null,
    active_response_id: conv.activeResponseId ?? null,
    messages: conv.messages,
    updated_at: conv.updatedAt,
  });
}

export async function deleteUserConversation(
  userId: string,
  convId: string,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await client
    .from("conversations")
    .delete()
    .eq("id", convId)
    .eq("user_id", userId);
}
