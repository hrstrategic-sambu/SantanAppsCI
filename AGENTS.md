# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

This file is supplied as project instructions at the start of each task. Do not reread it before opening source.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; imports `src/index.css` and mounts `src/App.tsx` into the `#root` element
- `src/App.tsx` - Primary application component and the usual starting point for UI work (starts as a minimal stub that can be replaced directly for self-contained prototypes)
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Dependencies

- Runtime: React 19 and React DOM 19
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

Tailwind emits utility classes in `@layer utilities`, and CSS outside any cascade layer overrides every layer regardless of specificity. Put global element styles, such as resets and defaults for `body`, headings, `button`, or `input`, inside `@layer base { ... }` so utility classes on those elements still apply. Tailwind's Preflight already applies `box-sizing: border-box`, removes default margins, and sets `font: inherit` on form controls, so do not repeat those rules.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.

## Backend & Data Rules (SANTAN)

Apply these rules to every feature, now and in future tasks.

### Serverless Function budget (max 11)

- Vercel deploys every file directly under `api/` as a Serverless Function. Keep **at most 11** such files. Currently there are 10: `auth`, `dashboard`, `ide`, `implementasi`, `charter`, `sesi`, `hasil`, `poin`, `rekap`, `master`.
- Never add a new route file or folder under `api/`. Add a new **action** to the closest existing group instead:
  1. Put the handler in `api/_handlers/<group>/<action>.ts`. Folders that start with `_` are not deployed as functions.
  2. Register it in `api/<group>.ts` with `buatRouter(...)` (`api/_lib/router.ts`), and document the method plus params in that file's header comment.
  3. Call it from the frontend only through `apiUrl('<group>', '<action>', params)` in `src/app/api/klien.ts`. Do not hard-code `/api/...` strings.
- Former path params (`idea_code`, `id`, `kunci`, `kode`, `sesi_id`) are passed as query params and read with `kueri(req, name)`.
- Shared server logic goes in `api/_lib/`. Never put shared code in a non-underscore folder under `api/`.
- Large files (attachments) must not go through a function body, because Vercel limits it to about 4.5 MB. Request a signed upload URL from the backend instead (for example `ide?action=lampiran-unggah`). Then upload directly to the private Supabase bucket `santan-lampiran`.

### Persistence: no local-only business data

- Any data that must survive a reload or be shared across users or devices must be saved through the backend and Supabase database or storage. This covers submissions, attachments, passwords, settings, statuses, notifications, master data, and similar records.
- The browser (`localStorage`, `sessionStorage`, in-memory state) may hold only:
  - UI preferences (language) and short-lived UI state;
  - a **cache** of the server session (`santan_sesi_v1`), which is always re-validated with `auth?action=sesi`; the HttpOnly cookie is the source of truth;
  - **offline demo fallback** that is used only when `/api` is unavailable, meaning `HasilApi.offline === true`, as in the Figma Make preview;
  - **dummy data** (`src/app/data/demo*.ts`, constants named `*_DEMO`), clearly labelled `DATA DUMMY` in the UI.
- Every screen that reads or writes data calls the real API first and falls back to dummy or demo data only when `offline` is true. Show server errors (`kode: pesan`) instead of silently using local data.
- The Supabase service-role key is only used server-side (`api/_lib/supabase.ts`). Never expose it in `VITE_*` variables or frontend code.
- Rich-text fields are stored as HTML. Render them only through `src/app/components/ui/RichTextView.tsx`, which sanitizes the HTML. Validate that required rich-text fields are not empty on the server with `htmlKosong`.
- Schema changes go in a new SQL file under `docs/sql/`. Update `docs/API_SANTAN_ID.md` when an action is added or changed.
