# Carousel Studio

**Open source (MIT)** — self-host it, fork it, build on it. Bring your own OpenRouter
key and Supabase project; there are no pricing tiers and no lock-in.

The AI design studio for high-performing social media carousels. AI writes the copy
using proven conversion frameworks, templates render it, a full canvas editor lets you
change everything, and it exports to PNG / JPG / PDF / editable PPTX.

**No pricing, no payments** — bring your own OpenRouter API key.

## Features

- **AI Writer** — Hook→Problem→Solution→CTA, AIDA, PAS, Before-After-Bridge, Listicle frameworks. Generates headlines, slide bodies, CTA, caption, and hashtags as structured JSON.
- **AI Research** — optional web-aware research pass (e.g. `perplexity/sonar`) before writing.
- **Every model, one key** — all text models on OpenRouter plus image-output models (e.g. `google/gemini-2.5-flash-image` / "Nano Banana"). Auto-routing per task with per-user overrides in Settings and per-generation overrides in the wizard.
- **Canvas editor** — Konva-based: drag, resize, rotate, layers, inline text editing, fonts, colors, undo/redo, autosave, keyboard shortcuts (Del, Ctrl+Z/Y, Ctrl+D).
- **AI editing on layers** — select text → shorter/longer/punchier/tone/translate; select an image → regenerate in place.
- **Brand kits** — colors, fonts, logo, voice. Applied to templates and injected into every AI prompt.
- **16 seed templates** across Instagram, LinkedIn, X, TikTok, Pinterest.
- **Exports** — PNG/JPG (zipped for multi-slide), PDF, editable PPTX, at 1x–3x resolution.
- **AI Copywriter** — captions (3 angles), hooks, hashtags; every result is editable inline and copyable, with one-click AI improvements (shorter, emojis, stronger hook, translate).
- **Onboarding** — 60-second post-signup flow: brand setup → first carousel.
- **Content calendar** — monthly calendar view of scheduled posts; direct social APIs marked coming soon.
- **Analytics stub** — AI usage log per task/model.

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the whole contents of `supabase/migrations/0001_init.sql`
   (tables, RLS policies, storage buckets).
3. In **Authentication → Providers**, email/password is on by default. Optionally enable
   **Google** (add OAuth credentials) for the "Continue with Google" button.
4. (Recommended for local dev) In **Authentication → Settings**, disable "Confirm email"
   so signups log in immediately.

### 2. OpenRouter

Create an API key at [openrouter.ai/keys](https://openrouter.ai/keys) and add some credits.

### 3. Environment

```bash
cp .env.example .env.local
```

Fill in:

```
OPENROUTER_API_KEY=sk-or-v1-...
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### 4. Run

```bash
npm install
npm run dev
```

Open http://localhost:3000, sign up, and create your first carousel.

## Default model routing

| Task | Default model | Change it |
| --- | --- | --- |
| Writing | `anthropic/claude-sonnet-4.5` | Settings → AI model routing |
| Research | `perplexity/sonar` | any `:online` model works |
| Images | `openai/gpt-5.4-image-2` | must be an image-output model (Gemini image models also work) |
| Quick edits | `google/gemini-2.5-flash` | any fast/cheap model |

Flux, Ideogram, and Recraft are not on OpenRouter; the image layer is isolated in
`src/lib/ai/openrouter.ts` (`generateImage`) so a fal.ai/Replicate provider can be added
later without touching the rest of the app.

## Architecture

```
src/lib/templates/schema.ts   ← one zod schema shared by templates, editor, exports
src/lib/templates/seeds.ts    ← 16 starter templates (cover/content/CTA blueprints)
src/lib/templates/mapCopy.ts  ← maps AI copy into template slots + font auto-fit
src/lib/ai/                   ← OpenRouter client, task routing, framework prompts
src/app/api/ai/               ← write / image / models / edit (key stays server-side)
src/stores/editorStore.ts     ← zustand editor state + undo/redo history
src/components/editor/        ← Konva canvas, panels, toolbar, export dialog
src/lib/export/               ← offscreen renderer, PNG/JPG/PDF/PPTX exporters
supabase/migrations/          ← schema + RLS + storage policies
```
