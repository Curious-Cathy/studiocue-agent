# StudioCue — AI Creative Agent

A conversational creative studio built with Next.js (App Router), TypeScript, Tailwind CSS, the **fal Agent SDK** (`@fal-ai/client@1.11.0-alpha.4`), and **Supabase** (`@supabase/supabase-js`). Users describe images, videos, audio, or 3D assets in plain English, watch live progress, attach reference images or videos, pick models, reuse skills, answer agent questions/approvals, and sync history across devices.

---

## Scope

### Version 1 (Core Product — Shipped)
1. **Chat thread with live progress** — Full-snapshot SSE streaming showing `Queued`, `Generating`, `Needs your input`, and per-operation progress.
2. **Image cards and video player with download** — Inline image cards (with full-size lightbox), HTML5 `<video>` player, and one-click file download.
3. **Attach an image by upload or URL** — Upload local image files via server-side `fal.storage.upload` (`<= 10 MB`) or attach public `http(s)` image URLs.
4. **Questions and approvals** — Interactive clarification cards (single/multi-select options and text answers) and approval buttons (`responses.answer()`) that resume streaming the same response.
5. **Conversation history & refresh recovery** — List, reopen, delete, and start conversations stored in `localStorage`, plus automatic reconnection (`responses.stream(responseId)`) on page refresh without duplicating paid tasks.
6. **Clear errors, retry, and cancel** — Human-readable error messages, cost-safe retry/reconnect, and live task cancellation (`responses.cancel()`).
7. **Empty-screen example prompts** — One-click starter prompts so first-time users can get a result immediately.

### Version 2 (Extended Capabilities — Shipped)
1. **Video upload (`input_file`)** — Upload videos (`<= 50 MB`) or paste video URLs so users can extend, edit, or reference existing clips.
2. **Login & database persistence (Supabase)** — Email/password Sign In & Create Account with Supabase Auth and a Row-Level-Secured `conversations` table (`supabase/schema.sql`), plus automatic **Guest mode (`localStorage`)** fallback so reviewers aren't locked out.
3. **Model picker** — Toggle between **Auto (Agent chooses)** and specific image or video models fetched from `agent.models.list()`.
4. **Saved skills & one-click recipes** — Activate/create fal Agent skills (`agent.skills`) or reuse local one-click prompt recipes.
5. **Audio & 3D output cards** — Inline HTML5 `<audio>` player and downloadable 3D asset cards (`.glb`, `.gltf`, `.obj`, `.fbx`, `.usdz`).

### What Would Come Next (Priority Order)
1. **Interactive 3D viewport & waveform preview** — Let users orbit 3D meshes directly in the browser instead of downloading first.
2. **Workspace projects & shared galleries** — Group multi-asset campaigns into shared folders with team/public share links.
3. **Cost & usage dashboard** — Show per-session spend estimates (`response.usage.cost`) and soft spending alerts before running heavy video generations.
4. **Server-side media proxy & permanent asset storage** — Mirror expiring CDN outputs into user storage so old conversations never lose media links.

---

## Requirements

- **Node.js** `22.22` or later (tested on `v24.18.0`)
- **fal API key** created with the **`AGENT`** permission preset
- **Supabase project** *(optional — required only for cloud login & database sync; without it, Guest mode uses `localStorage`)*

---

## Environment Variables

Copy `.env.example` to `.env.local`:

| Variable | Required? | Where it lives | Description |
| --- | --- | --- | --- |
| `FAL_KEY` | Yes | `.env.local` (server-only, never committed) | fal API key with the **AGENT** permission preset |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | `.env.local` | Your Supabase Project URL (`https://<project-id>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | `.env.local` | Your Supabase Publishable (`sb_publishable_...`) or `anon` public key |

> `FAL_KEY` is only read inside Next.js server API routes (`src/lib/fal-server.ts`) and is never exposed to the browser. Never put a Supabase `sb_secret_` / `service_role` key in `NEXT_PUBLIC_*`.

---

## Setup & How to Run

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure `.env.local`:**
   ```bash
   cp .env.example .env.local
   # Add your AGENT-preset FAL_KEY (and optional Supabase URL + Publishable/Anon key)
   ```

3. **Optional — Enable Supabase Login & Cloud Sync:**
   - Open your Supabase project's **SQL Editor** and run [supabase/schema.sql](supabase/schema.sql).
   - Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

5. **Checks & standalone SDK test script:**
   ```bash
   npm run typecheck
   npm run build
   npm run test:agent -- "Generate a minimal photo of a blue ceramic mug"
   ```

---

## Architecture Overview

- **Server Routes (`src/app/api/`):**
  - `POST /api/agent/stream` — Starts a turn (`agent.stream`), passing `input_image`, `input_file`, `preferredModels`, and `skills`, and streams full `AgentResponseView` snapshots via SSE.
  - `GET /api/agent/[responseId]/stream` — Reconnects to an existing response (`agent.responses.stream`) on reload or after answering input.
  - `POST /api/agent/[responseId]/answer` — Submits clarification answers or approvals (`agent.responses.answer`).
  - `POST /api/agent/[responseId]/cancel` — Cancels an active response (`agent.responses.cancel`).
  - `GET /api/agent/models` — Lists available image and video models (`agent.models.list`).
  - `GET / POST / DELETE /api/agent/skills` — Lists, creates, and removes saved skills (`agent.skills`).
  - `POST /api/upload` — Uploads image and video files to fal storage (`fal.storage.upload`).
- **Client UI & Persistence (`src/components/`, `src/lib/`, `src/app/page.tsx`):**
  - Supports **Guest mode (`localStorage`)** out of the box and **Supabase Auth + Postgres (`conversations` table with RLS)** when signed in.
  - Persists `falConversationId` and active `responseId` so page refreshes reconnect safely without creating duplicate paid tasks.
