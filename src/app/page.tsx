"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentAnswer, AgentResponseView } from "@fal-ai/client";
import { AuthModal } from "@/components/AuthModal";
import { ChatThread } from "@/components/ChatThread";
import { Composer } from "@/components/Composer";
import { EmptyState } from "@/components/EmptyState";
import { Sidebar } from "@/components/Sidebar";
import { readAgentSseStream } from "@/lib/sse-client";
import {
  isResponseInFlight,
  isTerminalResponse,
  loadActiveConversationId,
  loadConversations,
  saveActiveConversationId,
  saveConversations,
} from "@/lib/storage";
import {
  deleteUserConversation,
  fetchUserConversations,
  getSupabaseClient,
  isSupabaseConfigured,
  upsertUserConversation,
} from "@/lib/supabase";
import type { ChatMessage, ConversationRecord, MediaAttachment } from "@/lib/types";

function buildConversationTitle(
  prompt: string,
  attachments: MediaAttachment[],
): string {
  const trimmed = prompt.trim();
  if (trimmed) return trimmed.slice(0, 42);
  if (attachments.some((a) => a.kind === "video")) return "Video edit session";
  return attachments.length > 0 ? "Image edit session" : "New Creation";
}

export default function HomePage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [streamingConversationId, setStreamingConversationId] = useState<string | null>(
    null,
  );
  const supabaseEnabled = isSupabaseConfigured();

  const abortControllerRef = useRef<AbortController | null>(null);
  const recoveredResponseRef = useRef<string | null>(null);
  const syncedTimestampsRef = useRef<Map<string, number>>(new Map());

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? null;
  const messages = activeConversation?.messages ?? [];
  const falConversationId = activeConversation?.falConversationId;
  const isStreaming =
    streamingConversationId !== null && streamingConversationId === activeId;

  const stopLocalObservation = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setStreamingConversationId(null);
  };

  const updateAssistantMessage = useCallback(
    (
      convId: string,
      assistantId: string,
      updater: (msg: ChatMessage) => ChatMessage,
    ) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== convId) return conv;
          let nextFalConvId = conv.falConversationId;
          let nextActiveResponseId = conv.activeResponseId;

          const nextMessages = conv.messages.map((msg) => {
            if (msg.id !== assistantId) return msg;
            const updated = updater(msg);
            if (updated.response?.fal.conversation_id) {
              nextFalConvId = updated.response.fal.conversation_id;
            }
            if (updated.response) {
              nextActiveResponseId = isTerminalResponse(updated.response)
                ? undefined
                : updated.response.id;
            }
            return updated;
          });

          return {
            ...conv,
            falConversationId: nextFalConvId,
            activeResponseId: nextActiveResponseId,
            updatedAt: Date.now(),
            messages: nextMessages,
          };
        }),
      );
    },
    [],
  );

  const consumeSse = useCallback(
    async (res: Response, convId: string, assistantId: string) => {
      await readAgentSseStream(res, {
        onSnapshot: (snapshot: AgentResponseView) => {
          // Replace the full snapshot on each update (never append).
          updateAssistantMessage(convId, assistantId, (msg) => ({
            ...msg,
            response: snapshot,
            text: snapshot.output_text,
            error: undefined,
          }));
        },
        onError: (errorMessage: string) => {
          updateAssistantMessage(convId, assistantId, (msg) => ({
            ...msg,
            error: errorMessage,
          }));
        },
        onDone: () => {
          setStreamingConversationId((curr) => (curr === convId ? null : curr));
        },
      });
    },
    [updateAssistantMessage],
  );

  const startAgentStream = useCallback(
    async (
      convId: string,
      assistantId: string,
      payload: {
        prompt: string;
        attachments: MediaAttachment[];
        conversationId?: string;
        imageModel?: string;
        videoModel?: string;
        skills?: string[];
      },
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setStreamingConversationId(convId);

      try {
        const res = await fetch("/api/agent/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify(payload),
        });
        await consumeSse(res, convId, assistantId);
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error
            ? err.message
            : "Network error while contacting server.";
        updateAssistantMessage(convId, assistantId, (msg) => ({
          ...msg,
          error: message,
        }));
        setStreamingConversationId((curr) => (curr === convId ? null : curr));
      }
    },
    [consumeSse, updateAssistantMessage],
  );

  const resumeStream = useCallback(
    async (convId: string, assistantId: string, responseId: string) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setStreamingConversationId(convId);

      try {
        const res = await fetch(
          `/api/agent/${encodeURIComponent(responseId)}/stream`,
          { signal: controller.signal },
        );
        await consumeSse(res, convId, assistantId);
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error
            ? err.message
            : "Network error while resuming stream.";
        updateAssistantMessage(convId, assistantId, (msg) => ({
          ...msg,
          error: message,
        }));
        setStreamingConversationId((curr) => (curr === convId ? null : curr));
      }
    },
    [consumeSse, updateAssistantMessage],
  );

  // Hydrate conversations from Supabase (when signed in) or localStorage on mount.
  useEffect(() => {
    const supabase = getSupabaseClient();

    const loadInitial = async (uid: string | null) => {
      const saved = uid ? await fetchUserConversations(uid) : loadConversations();
      const savedActiveId = loadActiveConversationId();
      const initialActive =
        saved.find((c) => c.id === savedActiveId)?.id ?? saved[0]?.id ?? null;

      if (uid) {
        const synced = new Map<string, number>();
        for (const conv of saved) {
          synced.set(conv.id, conv.updatedAt);
        }
        syncedTimestampsRef.current = synced;
      }

      setConversations(saved);
      setActiveId(initialActive);
      setHydrated(true);

      const active = saved.find((c) => c.id === initialActive);
      const lastAssistant = [...(active?.messages ?? [])]
        .reverse()
        .find((m) => m.role === "assistant");

      if (
        active &&
        lastAssistant?.response &&
        isResponseInFlight(lastAssistant.response) &&
        recoveredResponseRef.current !== lastAssistant.response.id
      ) {
        recoveredResponseRef.current = lastAssistant.response.id;
        void resumeStream(active.id, lastAssistant.id, lastAssistant.response.id);
      }
    };

    if (!supabase) {
      void loadInitial(null);
      return () => {
        abortControllerRef.current?.abort();
      };
    }

    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      const sessionUser = data.session?.user ?? null;
      setUserId(sessionUser?.id ?? null);
      setUserEmail(sessionUser?.email ?? null);
      void loadInitial(sessionUser?.id ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      const nextUser = session?.user ?? null;
      setUserId(nextUser?.id ?? null);
      setUserEmail(nextUser?.email ?? null);
      void loadInitial(nextUser?.id ?? null);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
      abortControllerRef.current?.abort();
    };
  }, [resumeStream]);

  // Persist conversations (localStorage in guest mode, Supabase when signed in).
  useEffect(() => {
    if (!hydrated) return;
    if (!userId) {
      saveConversations(conversations);
      return;
    }

    const dirty = conversations.filter(
      (c) => syncedTimestampsRef.current.get(c.id) !== c.updatedAt,
    );
    if (dirty.length === 0) return;

    const timer = window.setTimeout(() => {
      for (const conv of dirty) {
        syncedTimestampsRef.current.set(conv.id, conv.updatedAt);
        void upsertUserConversation(userId, conv);
      }
    }, 450);

    return () => window.clearTimeout(timer);
  }, [conversations, hydrated, userId]);

  useEffect(() => {
    if (!hydrated) return;
    saveActiveConversationId(activeId);
  }, [activeId, hydrated]);

  const handleNewChat = () => {
    stopLocalObservation();
    setActiveId(null);
  };

  const handleSelectChat = (id: string) => {
    if (id === activeId) return;
    stopLocalObservation();
    setActiveId(id);

    const target = conversations.find((c) => c.id === id);
    const lastAssistant = [...(target?.messages ?? [])]
      .reverse()
      .find((m) => m.role === "assistant");

    if (target && lastAssistant?.response && isResponseInFlight(lastAssistant.response)) {
      void resumeStream(target.id, lastAssistant.id, lastAssistant.response.id);
    }
  };

  const handleDeleteChat = (id: string) => {
    if (id === activeId) {
      stopLocalObservation();
    }
    if (userId) {
      void deleteUserConversation(userId, id);
    }
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (id === activeId) {
        setActiveId(remaining[0]?.id ?? null);
      }
      return remaining;
    });
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    stopLocalObservation();
    await supabase.auth.signOut();
  };

  const handleSend = async ({
    prompt,
    attachments,
    imageModel,
    videoModel,
    skills,
  }: {
    prompt: string;
    attachments: MediaAttachment[];
    imageModel?: string;
    videoModel?: string;
    skills?: string[];
  }) => {
    const now = Date.now();
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text: prompt,
      attachments: attachments.length > 0 ? attachments : undefined,
      createdAt: now,
    };

    const assistantId = crypto.randomUUID();
    const assistantMessage: ChatMessage = {
      id: assistantId,
      role: "assistant",
      text: "",
      createdAt: now,
    };

    let targetConvId = activeId;
    let existingFalConvId = falConversationId;

    if (!targetConvId) {
      targetConvId = crypto.randomUUID();
      existingFalConvId = undefined;
      const newConversation: ConversationRecord = {
        id: targetConvId,
        title: buildConversationTitle(prompt, attachments),
        updatedAt: now,
        messages: [userMessage, assistantMessage],
      };
      setConversations((prev) => [newConversation, ...prev]);
      setActiveId(targetConvId);
    } else {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === targetConvId
            ? {
                ...conv,
                updatedAt: now,
                messages: [...conv.messages, userMessage, assistantMessage],
              }
            : conv,
        ),
      );
    }

    await startAgentStream(targetConvId, assistantId, {
      prompt,
      attachments,
      conversationId: existingFalConvId,
      imageModel,
      videoModel,
      skills,
    });
  };

  const handleAnswerInput = async (
    assistantMessageId: string,
    responseId: string,
    inputRequestId: string,
    answer: AgentAnswer,
  ) => {
    if (!activeId) return;
    const convId = activeId;

    try {
      const res = await fetch(
        `/api/agent/${encodeURIComponent(responseId)}/answer`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            input_request_id: inputRequestId,
            answer,
          }),
        },
      );

      const data = (await res.json()) as AgentResponseView & { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? `Failed to submit answer (${res.status})`);
      }

      updateAssistantMessage(convId, assistantMessageId, (msg) => ({
        ...msg,
        response: data,
        text: data.output_text,
        error: undefined,
      }));

      await resumeStream(convId, assistantMessageId, responseId);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to send your answer.";
      updateAssistantMessage(convId, assistantMessageId, (msg) => ({
        ...msg,
        error: message,
      }));
    }
  };

  const handleCancelResponse = async (
    assistantMessageId: string,
    responseId: string,
  ) => {
    if (!activeId) return;
    const convId = activeId;

    try {
      const res = await fetch(
        `/api/agent/${encodeURIComponent(responseId)}/cancel`,
        { method: "POST" },
      );

      const data = (await res.json()) as AgentResponseView & { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? `Failed to cancel task (${res.status})`);
      }

      updateAssistantMessage(convId, assistantMessageId, (msg) => ({
        ...msg,
        response: data,
        text: data.output_text,
        error: undefined,
      }));

      if (isTerminalResponse(data)) {
        stopLocalObservation();
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not cancel the running task.";
      updateAssistantMessage(convId, assistantMessageId, (msg) => ({
        ...msg,
        error: message,
      }));
    }
  };

  const handleRetryMessage = async (assistantMessageId: string) => {
    if (!activeConversation) return;
    const convId = activeConversation.id;
    const msgIndex = activeConversation.messages.findIndex(
      (m) => m.id === assistantMessageId,
    );
    if (msgIndex === -1) return;

    const failedMsg = activeConversation.messages[msgIndex];
    // If fal already created an unfinished response, reconnect instead of creating a duplicate.
    if (failedMsg.response?.id && !isTerminalResponse(failedMsg.response)) {
      updateAssistantMessage(convId, assistantMessageId, (msg) => ({
        ...msg,
        error: undefined,
      }));
      await resumeStream(convId, assistantMessageId, failedMsg.response.id);
      return;
    }

    const prevUserMsg = [...activeConversation.messages.slice(0, msgIndex)]
      .reverse()
      .find((m) => m.role === "user");
    if (!prevUserMsg) return;

    updateAssistantMessage(convId, assistantMessageId, (msg) => ({
      ...msg,
      text: "",
      response: undefined,
      error: undefined,
    }));

    const retryAttachments: MediaAttachment[] =
      prevUserMsg.attachments ??
      (prevUserMsg.imageUrls ?? []).map((url) => ({
        url,
        kind: "image",
        label: "Image",
      }));

    await startAgentStream(convId, assistantMessageId, {
      prompt: prevUserMsg.text,
      attachments: retryAttachments,
      conversationId: activeConversation.falConversationId,
    });
  };

  const sortedConversations = [...conversations].sort(
    (a, b) => b.updatedAt - a.updatedAt,
  );

  const sidebarItems = sortedConversations.map((conv) => {
    const lastAssistant = [...conv.messages]
      .reverse()
      .find((m) => m.role === "assistant");
    return {
      id: conv.id,
      title: conv.title,
      updatedAt: conv.updatedAt,
      messageCount: conv.messages.length,
      inFlight: isResponseInFlight(lastAssistant?.response),
    };
  });

  const currentTitle = activeConversation?.title ?? "Creative Workspace";

  return (
    <div className="flex h-screen overflow-hidden bg-[#07090E] text-slate-100">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        items={sidebarItems}
        activeId={activeId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        supabaseEnabled={supabaseEnabled}
        userEmail={userEmail}
        onOpenAuth={() => setAuthOpen(true)}
        onSignOut={() => void handleSignOut()}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.14),transparent_65%)]"
        />

        <header className="relative z-10 flex h-14 shrink-0 items-center justify-between border-b border-slate-800/80 bg-[#07090E]/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="rounded-lg border border-slate-800 bg-[#111622] px-2.5 py-1.5 text-xs text-slate-300 hover:text-white lg:hidden"
            >
              ☰
            </button>
            <h1 className="truncate text-sm font-semibold text-slate-100">
              {currentTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {isStreaming ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-200">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400" />
                Working
              </span>
            ) : falConversationId ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Session active
              </span>
            ) : (
              <span className="hidden rounded-full border border-slate-800 bg-[#111622] px-3 py-1 text-xs text-slate-400 sm:inline-flex">
                Ready
              </span>
            )}

            {supabaseEnabled &&
              (userEmail ? (
                <div className="flex items-center gap-2 rounded-full border border-slate-800 bg-[#111622] py-1 pl-1.5 pr-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/25 text-[11px] font-bold uppercase text-indigo-200">
                    {userEmail[0]}
                  </span>
                  <span className="hidden max-w-[140px] truncate text-xs text-slate-200 sm:inline">
                    {userEmail}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="text-[11px] font-medium text-slate-400 transition hover:text-white"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500"
                >
                  Sign in
                </button>
              ))}
          </div>
        </header>

        <main className="relative flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <EmptyState
              onSelectPrompt={(prompt) =>
                void handleSend({ prompt, attachments: [] })
              }
            />
          ) : (
            <ChatThread
              messages={messages}
              disabled={isStreaming}
              onAnswerInput={handleAnswerInput}
              onCancelResponse={handleCancelResponse}
              onRetryMessage={(id) => void handleRetryMessage(id)}
            />
          )}
        </main>

        <footer className="relative shrink-0 border-t border-slate-800/70 bg-[#07090E]/90 backdrop-blur-md">
          <Composer disabled={isStreaming} onSend={handleSend} />
        </footer>
      </div>
    </div>
  );
}
