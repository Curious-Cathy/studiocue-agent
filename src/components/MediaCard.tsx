"use client";

import { useState } from "react";
import type { AgentArtifact } from "@fal-ai/client";

interface MediaCardProps {
  artifact: AgentArtifact;
}

function getExtensionFromMime(mimeType: string, fallback: string): string {
  const subtype = mimeType.split("/")[1]?.split(";")[0]?.trim();
  if (!subtype) return fallback;
  if (subtype === "jpeg") return "jpg";
  if (subtype === "gltf-binary") return "glb";
  return subtype;
}

function getFileExtensionFromUrl(url: string): string | null {
  const clean = url.split("?")[0] ?? "";
  const dot = clean.lastIndexOf(".");
  if (dot === -1) return null;
  return clean.slice(dot + 1).toLowerCase();
}

async function downloadFile(url: string, filename: string) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Fetch failed");
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  } catch {
    // Fallback when cross-origin headers block blob download.
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export function MediaCard({ artifact }: MediaCardProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);

  const files = artifact.files ?? [];
  if (files.length === 0) return null;

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {files.map((file, index) => {
          const urlExt = getFileExtensionFromUrl(file.url);
          const isVideo =
            artifact.media_type === "video" || file.mime_type.startsWith("video/");
          const isAudio =
            !isVideo &&
            (artifact.media_type === "audio" || file.mime_type.startsWith("audio/"));
          const is3D =
            !isVideo &&
            !isAudio &&
            (artifact.media_type === "3d" ||
              file.mime_type.startsWith("model/") ||
              ["glb", "gltf", "obj", "fbx", "usdz"].includes(urlExt ?? ""));
          const isImage =
            !isVideo &&
            !isAudio &&
            !is3D &&
            (artifact.media_type === "image" || file.mime_type.startsWith("image/"));

          const fallbackExt = isVideo
            ? "mp4"
            : isAudio
              ? "mp3"
              : is3D
                ? (urlExt ?? "glb")
                : isImage
                  ? "png"
                  : "bin";
          const ext = getExtensionFromMime(file.mime_type, fallbackExt);
          const filename = `studiocue-${artifact.id}-${index + 1}.${ext}`;
          const isDownloading = downloadingUrl === file.url;

          const badgeLabel = isVideo
            ? "Video"
            : isAudio
              ? "Audio"
              : is3D
                ? "3D Model"
                : isImage
                  ? "Image"
                  : "File";

          const handleDownload = async () => {
            setDownloadingUrl(file.url);
            await downloadFile(file.url, filename);
            setDownloadingUrl(null);
          };

          return (
            <div
              key={`${artifact.id}-${file.role}-${index}`}
              className="group overflow-hidden rounded-xl border border-slate-800 bg-[#0B0E16] shadow-md shadow-black/25"
            >
              <div className="relative bg-black/50">
                {isImage ? (
                  <button
                    type="button"
                    onClick={() => setPreviewUrl(file.url)}
                    className="block w-full cursor-zoom-in overflow-hidden"
                    title="Click to inspect full size"
                  >
                    <img
                      src={file.url}
                      alt={`Generated image ${index + 1}`}
                      className="max-h-80 w-full object-contain transition duration-200 group-hover:scale-[1.01]"
                    />
                  </button>
                ) : isVideo ? (
                  <video
                    src={file.url}
                    controls
                    playsInline
                    preload="metadata"
                    className="max-h-80 w-full bg-black"
                  />
                ) : isAudio ? (
                  <div className="flex flex-col gap-3 bg-[#0E1320] p-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-xs font-bold text-indigo-300">
                        ♪
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-200">
                          Generated audio track
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {file.mime_type}
                        </p>
                      </div>
                    </div>
                    <audio src={file.url} controls className="w-full" />
                  </div>
                ) : is3D ? (
                  <div className="flex flex-col items-start gap-2 bg-gradient-to-br from-[#101626] to-[#0B0E16] p-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-xs font-bold text-indigo-300">
                        3D
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-slate-100">
                          3D Asset Ready ({ext.toUpperCase()})
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Download to open in Blender, macOS Quick Look, or any 3D viewer.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-36 items-center justify-center px-4 text-xs text-slate-400">
                    Generated file ({file.mime_type})
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
                    {badgeLabel}
                  </span>
                  {file.role && (
                    <span className="text-[11px] capitalize text-slate-500">
                      {file.role}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {isImage && (
                    <button
                      type="button"
                      onClick={() => setPreviewUrl(file.url)}
                      className="rounded-lg border border-slate-700/80 bg-[#151B29] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
                    >
                      Expand
                    </button>
                  )}
                  {is3D && (
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-slate-700/80 bg-[#151B29] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
                    >
                      Open
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={isDownloading}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
                  >
                    {isDownloading ? "Saving..." : "Download"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {previewUrl && (
        <div
          onClick={() => setPreviewUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl border border-slate-800 bg-[#0B0E16] p-2 shadow-2xl"
          >
            <img
              src={previewUrl}
              alt="Expanded preview"
              className="max-h-[82vh] w-auto rounded-xl object-contain"
            />
            <div className="mt-2 flex items-center justify-end gap-2 px-1 pb-1">
              <button
                type="button"
                onClick={() => downloadFile(previewUrl, `studiocue-${artifact.id}.png`)}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Download
              </button>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
