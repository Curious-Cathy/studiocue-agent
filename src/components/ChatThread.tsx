"use client";

import type {
  AgentAnswer,
  AgentOperation,
  AgentResponseView,
} from "@fal-ai/client";
import { InputRequestCard } from "@/components/InputRequestCard";
import { MediaCard } from "@/components/MediaCard";
import { isTerminalResponse } from "@/lib/storage";
import type { ChatMessage } from "@/lib/types";

interface ChatThreadProps {
  messages: ChatMessage[];
  disabled?: boolean;
  onAnswerInput?: (
    assistantMessageId: string,
    responseId: string,
    inputRequestId: string,
    answer: AgentAnswer,
  ) => Promise<void>;
  onCancelResponse?: (assistantMessageId: string, responseId: string) => Promise<void>;
  onRetryMessage?: (assistantMessageId: string) => void;
}

const PHASE_STYLES: Record<
  AgentResponseView["fal"]["phase"],
  { label: string; dot: string; badge: string }
> = {
  queued: {
    label: "Queued",
    dot: "bg-slate-400 animate-pulse",
    badge: "border-slate-700 bg-slate-800/70 text-slate-300",
  },
  running: {
    label: "Generating",
    dot: "bg-indigo-400 animate-pulse",
    badge: "border-indigo-500/30 bg-indigo-500/10 text-indigo-200",
  },
  waiting_for_input: {
    label: "Needs your input",
    dot: "bg-amber-400 animate-pulse",
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-200",
  },
  cancelling: {
    label: "Cancelling",
    dot: "bg-rose-400",
    badge: "border-rose-500/30 bg-rose-500/10 text-rose-200",
  },
  finished: {
    label: "Completed",
    dot: "bg-emerald-400",
    badge: "border-emerald-500/25 bg-emerald-500/10 text-emerald-200",
  },
};

function formatFriendlyError(raw: string): { title: string; detail: string } {
  const lower = raw.toLowerCase();
  if (lower.includes("agent preset")) {
    return {
      title: "API key needs Agent permissions",
      detail:
        "Update FAL_KEY in .env.local to a key created with the AGENT permission preset, then retry.",
    };
  }
  if (lower.includes("fal_key")) {
    return {
      title: "Missing server API key",
      detail: "Add FAL_KEY to .env.local on the server and restart the dev server.",
    };
  }
  if (lower.includes("429") || lower.includes("rate")) {
    return {
      title: "Too many requests right now",
      detail: "Wait a few seconds and click Retry.",
    };
  }
  if (lower.includes("network") || lower.includes("failed to fetch")) {
    return {
      title: "Connection interrupted",
      detail: "Check your internet connection and click Retry.",
    };
  }
  return {
    title: "Request could not complete",
    detail: raw,
  };
}

function LiveProgressCard({
  response,
  onCancel,
}: {
  response: AgentResponseView;
  onCancel?: () => void;
}) {
  const operations = response.output.filter(
    (item): item is AgentOperation => item.type === "fal.operation",
  );
  const activities = response.fal.activities ?? [];
  const active = response.fal.phase !== "finished";
  const canCancel =
    onCancel &&
    (response.fal.phase === "queued" ||
      response.fal.phase === "running" ||
      response.fal.phase === "waiting_for_input");
  const phase = PHASE_STYLES[response.fal.phase];

  if (!active && operations.length === 0) return null;

  return (
    <div className="mb-4 overflow-hidden rounded-xl border border-slate-800/90 bg-[#0B0F18]">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 px-3.5 py-2.5 text-xs">
        <span
          className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-0.5 font-medium ${phase.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${phase.dot}`} />
          {phase.label}
        </span>

        <div className="flex items-center gap-2.5">
          <span className="text-[11px] capitalize text-slate-500">
            {response.status.replace("_", " ")}
          </span>
          {canCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-200 transition hover:bg-rose-500/20"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {active && (
        <div className="h-0.5 w-full overflow-hidden bg-slate-800">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
        </div>
      )}

      {(operations.length > 0 || (active && activities.length > 0)) && (
        <div className="space-y-2 p-3 text-xs">
          {operations.map((op) => (
            <div
              key={op.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-800/70 bg-[#121724] px-3 py-2"
            >
              <div className="flex items-center gap-2 truncate">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    op.status === "completed"
                      ? "bg-emerald-400"
                      : op.status === "failed"
                        ? "bg-rose-400"
                        : "bg-indigo-400 animate-pulse"
                  }`}
                />
                <span className="truncate font-medium text-slate-200">
                  {op.name}
                </span>
              </div>
              <span className="shrink-0 text-[11px] text-slate-400">
                {op.progress?.message ?? op.status}
              </span>
            </div>
          ))}

          {active && operations.length === 0 && activities.length > 0 && (
            <p className="truncate px-1 text-slate-400">
              {activities[activities.length - 1]?.label}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function ChatThread({
  messages,
  disabled = false,
  onAnswerInput,
  onCancelResponse,
  onRetryMessage,
}: ChatThreadProps) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-7 sm:px-8">
      {messages.map((message) => {
        if (message.role === "user") {
          return (
            <div key={message.id} className="flex justify-end">
              <div className="max-w-[80%] space-y-1.5">
                <div className="flex items-center justify-end gap-2 px-1">
                  <span className="text-[11px] font-medium text-slate-500">
                    You
                  </span>
                </div>
                <div className="rounded-2xl rounded-tr-sm bg-gradient-to-br from-indigo-600 to-violet-600 px-4 py-3 text-sm leading-relaxed text-white shadow-lg shadow-indigo-950/40">
                  {((message.attachments && message.attachments.length > 0) ||
                    (message.imageUrls && message.imageUrls.length > 0)) && (
                    <div className="mb-2.5 flex flex-wrap gap-2">
                      {(message.attachments ?? []).map((item, idx) =>
                        item.kind === "video" ? (
                          <video
                            key={`${item.url}-${idx}`}
                            src={item.url}
                            controls
                            playsInline
                            className="h-28 w-44 rounded-xl border border-white/20 bg-black object-cover"
                          />
                        ) : (
                          <img
                            key={`${item.url}-${idx}`}
                            src={item.url}
                            alt={item.label || `Attached image ${idx + 1}`}
                            className="h-24 w-24 rounded-xl border border-white/20 object-cover"
                          />
                        ),
                      )}
                      {!message.attachments &&
                        (message.imageUrls ?? []).map((url, idx) => (
                          <img
                            key={`${url}-${idx}`}
                            src={url}
                            alt={`Attached reference ${idx + 1}`}
                            className="h-24 w-24 rounded-xl border border-white/20 object-cover"
                          />
                        ))}
                    </div>
                  )}
                  {message.text && (
                    <p className="whitespace-pre-wrap">{message.text}</p>
                  )}
                </div>
              </div>
            </div>
          );
        }

        const response = message.response;
        const text = response?.output_text || message.text;
        const artifacts = (response?.artifacts ?? []).filter(
          (artifact) => (artifact.files?.length ?? 0) > 0,
        );
        const pendingInputs =
          response?.fal.phase === "waiting_for_input"
            ? (response.pending_inputs ?? [])
            : [];
        const rawError = message.error ?? response?.error?.message;
        const isCancelled = response?.status === "cancelled";
        const canRetry =
          Boolean(onRetryMessage) &&
          !disabled &&
          (Boolean(rawError) || response?.status === "failed" || isCancelled);
        const isReconnectRetry =
          Boolean(response?.id) && !isTerminalResponse(response);
        const friendlyError = rawError ? formatFriendlyError(rawError) : null;

        return (
          <div key={message.id} className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/25 to-violet-500/25 text-xs font-bold text-indigo-300 ring-1 ring-indigo-500/30">
              S
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2 px-0.5">
                <span className="text-xs font-medium text-slate-300">
                  StudioCue Agent
                </span>
                <span className="text-[11px] text-slate-600">
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>

              <div className="rounded-2xl rounded-tl-sm border border-slate-800/90 bg-[#111622] px-4 py-4 text-sm text-slate-100 shadow-md shadow-black/20">
                {response && (
                  <LiveProgressCard
                    response={response}
                    onCancel={
                      onCancelResponse
                        ? () => void onCancelResponse(message.id, response.id)
                        : undefined
                    }
                  />
                )}

                {text ? (
                  <p className="whitespace-pre-wrap leading-relaxed text-slate-100">
                    {text}
                  </p>
                ) : (
                  !friendlyError &&
                  !isCancelled && (
                    <p className="text-slate-400">
                      Planning your creative request...
                    </p>
                  )
                )}

                {isCancelled && !friendlyError && (
                  <p className="mt-2 text-xs text-slate-400">
                    Task cancelled before completion.
                  </p>
                )}

                {artifacts.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {artifacts.map((artifact) => (
                      <MediaCard key={artifact.id} artifact={artifact} />
                    ))}
                  </div>
                )}

                {response && pendingInputs.length > 0 && onAnswerInput && (
                  <div className="space-y-3">
                    {pendingInputs.map((req) => (
                      <InputRequestCard
                        key={req.id}
                        request={req}
                        disabled={disabled}
                        onSubmit={(inputRequestId, answer) =>
                          onAnswerInput(
                            message.id,
                            response.id,
                            inputRequestId,
                            answer,
                          )
                        }
                      />
                    ))}
                  </div>
                )}

                {(friendlyError || canRetry) && (
                  <div
                    className={`mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                      friendlyError
                        ? "border-rose-500/30 bg-rose-950/35 text-rose-200"
                        : "border-slate-800 bg-[#0B0E16] text-slate-300"
                    }`}
                  >
                    <div className="min-w-0 flex-1 leading-relaxed">
                      {friendlyError ? (
                        <>
                          <p className="font-semibold text-rose-100">
                            {friendlyError.title}
                          </p>
                          <p className="mt-0.5 text-rose-200/90">
                            {friendlyError.detail}
                          </p>
                        </>
                      ) : (
                        <p>Want to run this request again?</p>
                      )}
                    </div>

                    {canRetry && (
                      <button
                        type="button"
                        onClick={() => onRetryMessage?.(message.id)}
                        className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
                      >
                        {isReconnectRetry ? "Reconnect" : "Retry"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
