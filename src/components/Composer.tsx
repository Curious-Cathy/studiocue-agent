"use client";

import { useEffect, useRef, useState } from "react";
import { SkillsModal } from "@/components/SkillsModal";
import type { MediaAttachment } from "@/lib/types";

interface ModelOption {
  id: string;
  title: string;
}

interface ComposerProps {
  disabled: boolean;
  onSend: (payload: {
    prompt: string;
    attachments: MediaAttachment[];
    imageModel?: string;
    videoModel?: string;
    skills?: string[];
  }) => void;
}

function guessKindFromUrl(url: string): "image" | "video" {
  const clean = url.split("?")[0]?.toLowerCase() ?? "";
  if (/\.(mp4|webm|mov|m4v)$/.test(clean)) return "video";
  return "image";
}

export function Composer({ disabled, onSend }: ComposerProps) {
  const [prompt, setPrompt] = useState("");
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
  const [showUrlBox, setShowUrlBox] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [urlKind, setUrlKind] = useState<"image" | "video">("image");
  const [uploading, setUploading] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);

  const [showModels, setShowModels] = useState(false);
  const [imageModels, setImageModels] = useState<ModelOption[]>([]);
  const [videoModels, setVideoModels] = useState<ModelOption[]>([]);
  const [modelsAvailable, setModelsAvailable] = useState(true);
  const [imageModel, setImageModel] = useState("");
  const [videoModel, setVideoModel] = useState("");
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [activeSkills, setActiveSkills] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/agent/models")
      .then((res) => res.json())
      .then(
        (data: {
          available?: boolean;
          imageModels?: ModelOption[];
          videoModels?: ModelOption[];
        }) => {
          if (!active) return;
          setModelsAvailable(Boolean(data.available));
          setImageModels(data.imageModels ?? []);
          setVideoModels(data.videoModels ?? []);
        },
      )
      .catch(() => {
        if (!active) return;
        setModelsAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const canSend =
    !disabled && !uploading && (Boolean(prompt.trim()) || attachments.length > 0);
  const hasModelOverride = Boolean(imageModel || videoModel);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSend) return;

    onSend({
      prompt: prompt.trim(),
      attachments,
      imageModel: imageModel || undefined,
      videoModel: videoModel || undefined,
      skills: activeSkills.length > 0 ? activeSkills : undefined,
    });

    setPrompt("");
    setAttachments([]);
    setShowUrlBox(false);
    setUrlInput("");
    setAttachError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setAttachError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        url?: string;
        kind?: "image" | "video";
        mimeType?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        throw new Error(data.error ?? "Could not upload file.");
      }

      setAttachments((prev) => [
        ...prev,
        {
          url: data.url!,
          kind: data.kind ?? (file.type.startsWith("video/") ? "video" : "image"),
          mimeType: data.mimeType ?? file.type,
          label: file.name,
        },
      ]);
    } catch (err) {
      setAttachError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setAttachError("Media URL must start with http:// or https://");
        return;
      }
    } catch {
      setAttachError("Please enter a valid media URL.");
      return;
    }

    setAttachError(null);
    setAttachments((prev) => [
      ...prev,
      {
        url: trimmed,
        kind: urlKind,
        label: urlKind === "video" ? "Video URL" : "Image URL",
      },
    ]);
    setUrlInput("");
    setShowUrlBox(false);
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-4xl px-4 pb-5 pt-3 sm:px-8"
    >
      <div className="rounded-2xl border border-slate-800 bg-[#111622] p-3 shadow-2xl shadow-black/40 transition focus-within:border-indigo-500/70 focus-within:ring-2 focus-within:ring-indigo-500/20">
        {attachments.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-2 border-b border-slate-800/80 pb-2.5">
            {attachments.map((item, idx) => (
              <div
                key={`${item.url}-${idx}`}
                className="group relative flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0B0E16] p-1.5 pr-7"
              >
                {item.kind === "video" ? (
                  <video
                    src={item.url}
                    muted
                    playsInline
                    className="h-10 w-10 rounded-lg bg-black object-cover"
                  />
                ) : (
                  <img
                    src={item.url}
                    alt={item.label}
                    className="h-10 w-10 rounded-lg object-cover"
                  />
                )}
                <div className="min-w-0">
                  <span className="block max-w-[120px] truncate text-[11px] text-slate-200">
                    {item.label}
                  </span>
                  <span className="text-[10px] uppercase text-indigo-300">
                    {item.kind}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeAttachment(idx)}
                  aria-label="Remove attachment"
                  className="absolute right-1.5 top-1.5 rounded-md px-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {showUrlBox && (
          <div className="mb-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#0B0E16] p-2">
            <select
              value={urlKind}
              onChange={(e) => setUrlKind(e.target.value as "image" | "video")}
              className="rounded-lg border border-slate-700 bg-[#111622] px-2 py-1 text-xs text-slate-200 focus:outline-none"
            >
              <option value="image">Image</option>
              <option value="video">Video</option>
            </select>
            <input
              type="url"
              value={urlInput}
              onChange={(e) => {
                const val = e.target.value;
                setUrlInput(val);
                setUrlKind(guessKindFromUrl(val));
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddUrl();
                }
              }}
              placeholder="Paste a public image or video URL (https://...)"
              className="min-w-0 flex-1 bg-transparent px-1 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddUrl}
              className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-500"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setShowUrlBox(false);
                setAttachError(null);
              }}
              className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
        )}

        {showModels && (
          <div className="mb-2.5 space-y-2 rounded-xl border border-slate-800 bg-[#0B0E16] p-2.5 text-xs">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-slate-400">
                  Image model
                </span>
                <select
                  value={imageModel}
                  onChange={(e) => setImageModel(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Auto (Agent chooses)</option>
                  {imageModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-slate-400">
                  Video model
                </span>
                <select
                  value={videoModel}
                  onChange={(e) => setVideoModel(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Auto (Agent chooses)</option>
                  {videoModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {!modelsAvailable && (
              <p className="text-[11px] text-slate-500">
                Live model catalog loads automatically once your AGENT key is active in .env.local.
              </p>
            )}
          </div>
        )}

        {attachError && (
          <p className="mb-2 rounded-lg border border-rose-500/30 bg-rose-950/40 px-2.5 py-1.5 text-xs text-rose-200">
            {attachError}
          </p>
        )}

        <textarea
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Describe an image, video, audio, or 3D asset—or attach a photo/video to edit..."
          className="max-h-40 w-full resize-none bg-transparent px-1.5 py-1 text-sm text-slate-100 placeholder-slate-500 focus:outline-none disabled:opacity-60"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white disabled:opacity-50"
            >
              <span>{uploading ? "Uploading..." : "Upload image / video"}</span>
            </button>

            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => {
                setShowUrlBox((prev) => !prev);
                setAttachError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B0E16] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white disabled:opacity-50"
            >
              <span>Paste URL</span>
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => setShowModels((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                hasModelOverride
                  ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-200"
                  : "border-slate-800 bg-[#0B0E16] text-slate-300 hover:border-slate-700 hover:text-white"
              }`}
            >
              <span>{hasModelOverride ? "Models: Custom" : "Models: Auto"}</span>
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => setSkillsOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                activeSkills.length > 0
                  ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-200"
                  : "border-slate-800 bg-[#0B0E16] text-slate-300 hover:border-slate-700 hover:text-white"
              }`}
            >
              <span>
                {activeSkills.length > 0
                  ? `Skills (${activeSkills.length})`
                  : "Skills"}
              </span>
            </button>
          </div>

          <button
            type="submit"
            disabled={!canSend}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-950/50 transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>{disabled ? "Generating..." : "Create"}</span>
            {!disabled && (
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z"
                  clipRule="evenodd"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      <SkillsModal
        open={skillsOpen}
        onClose={() => setSkillsOpen(false)}
        activeSkills={activeSkills}
        onToggleSkill={(skillName) =>
          setActiveSkills((prev) =>
            prev.includes(skillName)
              ? prev.filter((s) => s !== skillName)
              : [...prev, skillName],
          )
        }
        onApplyRecipe={(prefix) =>
          setPrompt((prev) => (prev.trim() ? `${prefix}${prev}` : prefix))
        }
      />
    </form>
  );
}
