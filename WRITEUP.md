# StudioCue — Product Engineering Write-Up

## 1. User Problems Focused On

First-time users trying generative image and video tools usually hit three friction points:

1. **Blank-page paralysis and model guesswork:** Beginners don't know which model ID to pick or how to write technical prompts. StudioCue defaults to **Auto (Agent chooses)**, gives clickable starter prompts on the empty screen, and lets more experienced users opt into specific models or reusable prompt recipes when they want finer control.
2. **Silence during slow media runs and lost work on refresh:** Image and video generation takes seconds to minutes. Showing live phase updates (`Queued` → `Generating` → `Completed`) and operation progress reassures the user the app hasn't frozen—and reconnecting to the saved `responseId` after a page refresh prevents lost progress or accidental duplicate billing.
3. **Iterating without starting over:** Real creative work happens in revisions. Keeping the `conversation_id` across turns, supporting both image and video uploads/URLs, and handling agent questions/approvals inline keeps the entire creative loop in one thread.

---

## 2. Version 1 & Version 2 — What I Built and Why

### Version 1 (Core End-to-End Experience)
- **Chat thread with live full-snapshot progress:** Replaces state on every SSE snapshot from `agent.stream()` (and materializes non-enumerable `AgentResponseView` getters on the server) so the thread never duplicates or drops text.
- **Image cards, video player, and one-click download:** Renders images with an expand lightbox and videos in an HTML5 player, with a blob-based download helper that handles cross-origin CDN files cleanly.
- **Image attachments (upload + URL):** Routes local uploads through a Next.js server endpoint (`fal.storage.upload`) so `FAL_KEY` never touches the browser.
- **Inline questions and approvals:** Handles `fal.phase === "waiting_for_input"` with clickable option cards, text inputs, and Approve/Reject actions (`responses.answer()`), then resumes streaming the same response ID.
- **History, refresh recovery, errors, retry, cancel & empty-state prompts:** Stores conversations and active `responseId`s locally, auto-reconnects on reload instead of re-sending prompts, translates raw SDK errors into plain English, and supports live cancellation (`responses.cancel()`).

### Version 2 (Expanded Creative Controls & Cloud Sync)
- **Video upload + Audio & 3D cards:** Extends `/api/upload` and `input_file` support for video clips, plus `<audio>` playback and downloadable 3D asset cards.
- **Optional model picker:** Fetches live image/video models (`agent.models.list()`) behind an uncluttered **Models: Auto** toggle.
- **Saved skills & recipes:** Integrates `agent.skills` alongside one-click local prompt recipes.
- **Supabase login & database sync (with Guest fallback):** Adds email/password auth and a Row-Level-Secured `conversations` table in Supabase, while preserving instant Guest mode (`localStorage`) so reviewers can test the app without creating an account.

---

## 3. What I Would Pick Up Next (Priority Order)

1. **Interactive 3D viewport & waveform preview** — Let users inspect generated 3D meshes directly in the browser without downloading first.
2. **Workspace projects & shared galleries** — Group campaign iterations into shareable collections for teams and clients.
3. **Cost & usage dashboard** — Surface per-session spend estimates (`response.usage.cost`) and optional budget guardrails before heavy video runs.
4. **Permanent asset mirroring** — Copy expiring CDN media into long-lived user storage so older threads remain intact indefinitely.

---

## 4. What I Learned

- **Alpha SDKs need early testing.** The docs asked for an AGENT key preset that I couldn't find in the dashboard, and my calls failed with a 403. I'd test access on day one next time.
- **Streaming here isn't token by token.** Each update is a full snapshot of the response, so the UI replaces what it shows instead of appending.
- **Secret keys belong on the server.** `FAL_KEY` and the Supabase secret key can spend money or expose data, so the browser only talks to my own API routes.
- **A mock mode kept me moving.** It let me build the chat UI while live access was blocked, though it can't prove the real integration works.
- **Login shouldn't block a first try.** I kept Guest mode alongside Supabase login so a new user can start without an account.
