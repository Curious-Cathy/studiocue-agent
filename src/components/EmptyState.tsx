"use client";

interface EmptyStateProps {
  onSelectPrompt: (prompt: string) => void;
}

const CAPABILITIES = [
  {
    badge: "Text -> Image",
    title: "Studio Product & Concept Art",
    desc: "Generate crisp product photos, posters, or concept frames from plain descriptions.",
  },
  {
    badge: "Edit & Refine",
    title: "Conversational Revisions",
    desc: "Attach photos or ask for lighting tweaks and background swaps in follow-up replies.",
  },
  {
    badge: "Text / Image -> Video",
    title: "Short Cinematic Motion",
    desc: "Turn ideas or still frames into smooth, shareable video clips.",
  },
];

const EXAMPLE_PROMPTS = [
  {
    tag: "Product Photo",
    prompt:
      "Create a studio product photo of a matte black coffee tumbler on warm oak wood with soft morning light",
  },
  {
    tag: "Video",
    prompt:
      "Make a 5-second cinematic slow-motion video of ocean waves hitting dark basalt rocks at sunset",
  },
  {
    tag: "Illustration",
    prompt:
      "Generate a dreamy watercolor illustration of a cozy corner bookshop on a rainy evening",
  },
  {
    tag: "Poster Design",
    prompt:
      "Design a bold minimalist poster for a rooftop jazz night using deep indigo and warm gold",
  },
];

export function EmptyState({ onSelectPrompt }: EmptyStateProps) {
  return (
    <div className="mx-auto flex min-h-full max-w-4xl flex-col justify-center px-4 py-10 sm:px-8">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
          AI Creative Studio
        </div>
        <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Bring your visual ideas to life.
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
          Describe the image or video you want to make. StudioCue plans the
          steps, picks the right models, asks if anything is unclear, and lets
          you refine results in conversation.
        </p>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        {CAPABILITIES.map((cap) => (
          <div
            key={cap.title}
            className="rounded-2xl border border-slate-800/80 bg-[#111622]/90 p-4 shadow-lg shadow-black/20"
          >
            <span className="inline-block rounded-md border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
              {cap.badge}
            </span>
            <h3 className="mt-2.5 text-sm font-semibold text-white">
              {cap.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {cap.desc}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Try an example
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {EXAMPLE_PROMPTS.map((item) => (
            <button
              key={item.tag}
              type="button"
              onClick={() => onSelectPrompt(item.prompt)}
              className="group flex flex-col items-start rounded-xl border border-slate-800/90 bg-[#0D111A] p-3.5 text-left transition hover:border-indigo-500/50 hover:bg-[#131927]"
            >
              <span className="rounded-md bg-slate-800/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-300 group-hover:bg-indigo-500/20">
                {item.tag}
              </span>
              <span className="mt-2 text-xs leading-relaxed text-slate-300 group-hover:text-white">
                {item.prompt}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
