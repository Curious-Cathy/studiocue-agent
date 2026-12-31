"use client";

import { useState } from "react";
import type { AgentAnswer, AgentInputRequest } from "@fal-ai/client";

interface InputRequestCardProps {
  request: AgentInputRequest;
  disabled: boolean;
  onSubmit: (inputRequestId: string, answer: AgentAnswer) => Promise<void>;
}

export function InputRequestCard({
  request,
  disabled,
  onSubmit,
}: InputRequestCardProps) {
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (request.status !== "pending") return null;

  const isBusy = disabled || submitting;

  const toggleOption = (questionId: string, optionId: string, multiple: boolean) => {
    setSelected((prev) => {
      const current = prev[questionId] ?? [];
      if (!multiple) {
        return { ...prev, [questionId]: [optionId] };
      }
      const exists = current.includes(optionId);
      return {
        ...prev,
        [questionId]: exists
          ? current.filter((id) => id !== optionId)
          : [...current, optionId],
      };
    });
  };

  const handleApproval = async (decision: "approve" | "reject") => {
    setSubmitting(true);
    try {
      await onSubmit(request.id, { kind: "approval", decision });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClarificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (request.kind !== "clarification") return;

    setSubmitting(true);
    try {
      await onSubmit(request.id, {
        kind: "answers",
        answers: request.questions.map((q) => {
          const text = textAnswers[q.id]?.trim();
          return {
            question_id: q.id,
            selected_option_ids: selected[q.id] ?? [],
            ...(text ? { text } : {}),
          };
        }),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/5 p-4">
      <div className="mb-2 flex items-center gap-2">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
        <span className="text-xs font-semibold uppercase tracking-wide text-amber-300">
          {request.kind === "approval" ? "Approval needed" : "Quick question"}
        </span>
      </div>

      {request.prompt && (
        <p className="text-sm font-medium text-slate-100">{request.prompt}</p>
      )}

      {request.kind === "approval" ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {request.accepted_answers.includes("approve") && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleApproval("approve")}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {submitting ? "Sending..." : "Approve & Continue"}
            </button>
          )}
          {request.accepted_answers.includes("reject") && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleApproval("reject")}
              className="rounded-xl border border-slate-700 bg-[#151B29] px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-rose-500/50 hover:text-rose-200 disabled:opacity-50"
            >
              Reject
            </button>
          )}
        </div>
      ) : (
        <form onSubmit={handleClarificationSubmit} className="mt-3 space-y-4">
          {request.questions.map((q) => {
            const chosen = selected[q.id] ?? [];
            return (
              <div key={q.id} className="space-y-2">
                <p className="text-xs font-medium text-slate-200">{q.text}</p>

                {q.options.length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt) => {
                      const active = chosen.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isBusy}
                          onClick={() => toggleOption(q.id, opt.id, q.multiple)}
                          className={`rounded-xl border px-3 py-2 text-left transition ${
                            active
                              ? "border-indigo-400 bg-indigo-500/20 text-white"
                              : "border-slate-800 bg-[#0B0E16] text-slate-300 hover:border-slate-700"
                          }`}
                        >
                          <div className="text-xs font-medium">{opt.label}</div>
                          {opt.description && (
                            <div className="mt-0.5 text-[11px] text-slate-400">
                              {opt.description}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {(q.allow_text || q.options.length === 0) && (
                  <input
                    type="text"
                    disabled={isBusy}
                    value={textAnswers[q.id] ?? ""}
                    onChange={(e) =>
                      setTextAnswers((prev) => ({
                        ...prev,
                        [q.id]: e.target.value,
                      }))
                    }
                    placeholder="Type your answer..."
                    className="w-full rounded-xl border border-slate-800 bg-[#0B0E16] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                )}
              </div>
            );
          })}

          <button
            type="submit"
            disabled={isBusy}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Send answer & continue"}
          </button>
        </form>
      )}
    </div>
  );
}
