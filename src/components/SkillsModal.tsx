"use client";

import { useEffect, useState } from "react";

export interface AgentSkillSummary {
  id: string;
  name: string;
  description: string;
  body: string;
  origin: "fal" | "user";
}

interface LocalRecipe {
  id: string;
  name: string;
  description: string;
  promptTemplate: string;
}

const LOCAL_RECIPES_KEY = "studiocue.recipes.v1";

const DEFAULT_RECIPES: LocalRecipe[] = [
  {
    id: "recipe-packshot",
    name: "Clean Product Packshot",
    description: "Studio lighting, soft natural shadow, minimal surface.",
    promptTemplate:
      "Create a crisp studio product photo with soft diffused lighting, subtle shadow on a clean matte surface, and sharp focus on: ",
  },
  {
    id: "recipe-reel",
    name: "Cinematic Vertical Reel",
    description: "9:16 smooth slow-motion camera push-in.",
    promptTemplate:
      "Create a 5-second vertical 9:16 cinematic video with smooth slow-motion camera movement and golden hour lighting showing: ",
  },
];

interface SkillsModalProps {
  open: boolean;
  onClose: () => void;
  activeSkills: string[];
  onToggleSkill: (skillName: string) => void;
  onApplyRecipe: (promptPrefix: string) => void;
}

export function SkillsModal({
  open,
  onClose,
  activeSkills,
  onToggleSkill,
  onApplyRecipe,
}: SkillsModalProps) {
  const [falAvailable, setFalAvailable] = useState(false);
  const [falSkills, setFalSkills] = useState<AgentSkillSummary[]>([]);
  const [recipes, setRecipes] = useState<LocalRecipe[]>(DEFAULT_RECIPES);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LOCAL_RECIPES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalRecipe[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRecipes(parsed);
        }
      }
    } catch {
      // Ignore storage errors.
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    fetch("/api/agent/skills")
      .then((res) => res.json())
      .then((data: { available?: boolean; skills?: AgentSkillSummary[] }) => {
        setFalAvailable(Boolean(data.available));
        setFalSkills(data.skills ?? []);
      })
      .catch(() => {
        setFalAvailable(false);
      });
  }, [open]);

  if (!open) return null;

  const saveLocalRecipes = (next: LocalRecipe[]) => {
    setRecipes(next);
    try {
      window.localStorage.setItem(LOCAL_RECIPES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    const d = description.trim();
    const b = instructions.trim();
    if (!n || !d || !b) {
      setError("Please fill in all fields.");
      return;
    }

    setError(null);
    setSaving(true);

    try {
      if (falAvailable) {
        const res = await fetch("/api/agent/skills", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: n, description: d, body: b }),
        });
        const data = (await res.json()) as {
          skill?: AgentSkillSummary;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error ?? "Failed to create fal skill.");
        }
        if (data.skill) {
          setFalSkills((prev) => [{ ...data.skill!, origin: "user" }, ...prev]);
          onToggleSkill(data.skill.name);
        }
      } else {
        const newRecipe: LocalRecipe = {
          id: crypto.randomUUID(),
          name: n,
          description: d,
          promptTemplate: b,
        };
        saveLocalRecipes([newRecipe, ...recipes]);
      }

      setName("");
      setDescription("");
      setInstructions("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save skill.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0D111A] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Saved Skills &amp; Recipes
            </h2>
            <p className="text-xs text-slate-400">
              Reuse styles and creative workflows in one click.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {falAvailable && falSkills.length > 0 && (
            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                fal Agent Skills (Toggle to activate)
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {falSkills.map((skill) => {
                  const active = activeSkills.includes(skill.name);
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => onToggleSkill(skill.name)}
                      className={`rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-indigo-400 bg-indigo-500/15 text-white"
                          : "border-slate-800 bg-[#111622] text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{skill.name}</span>
                        <span className="text-[10px] uppercase text-indigo-300">
                          {active ? "Active" : skill.origin}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {skill.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          <section>
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              One-Click Prompt Recipes
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {recipes.map((recipe) => (
                <div
                  key={recipe.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#111622] p-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {recipe.name}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {recipe.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyRecipe(recipe.promptTemplate);
                      onClose();
                    }}
                    className="mt-3 self-start rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500"
                  >
                    Use recipe
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-800 bg-[#111622] p-4">
            <h3 className="text-xs font-semibold text-white">
              Create {falAvailable ? "fal Skill" : "Local Recipe"}
            </h3>
            <form onSubmit={handleCreate} className="mt-3 space-y-2.5">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Skill name (e.g. sneaker-studio)"
                className="w-full rounded-lg border border-slate-800 bg-[#07090E] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description"
                className="w-full rounded-lg border border-slate-800 bg-[#07090E] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Instructions or prompt template..."
                className="w-full rounded-lg border border-slate-800 bg-[#07090E] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              {error && <p className="text-xs text-rose-300">{error}</p>}
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save skill"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
