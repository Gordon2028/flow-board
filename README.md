# FlowBoard

A Kanban board built with React 19, Vite and Supabase. Sign in, create boards, and drag cards between **Backlog**, **In Progress**, **In Review** and **Done**. Changes sync live between browser tabs.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and publishable key (Project Settings > API). For production builds also set `VITE_SITE_URL` to the public site URL (on Vercel production builds it defaults to the project's production domain); it enables the canonical link, `og:url`, `robots.txt`'s sitemap line and `sitemap.xml`.
3. Apply the SQL in `supabase/migrations/` to your project, in filename order (Supabase SQL editor, or `supabase db push`).
4. `npm run dev` and open http://localhost:5173.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run typecheck` | Type-check the project (`tsc -b`) |
| `npm test` | Run all tests once (Vitest). Supabase is mocked; no network or secrets needed |
| `npm run test:watch` | Re-run tests as you edit |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |

## Tests

`npm test` runs unit, component and regression tests with Vitest and React Testing Library against an in-memory fake of the Supabase client (`src/test/fakeSupabase.ts`), so tests never touch a real database. The fake also enforces the database's column permissions and "only the creator can delete a board" rule.

- `src/lib/*.test.ts`, `src/components/**/*.test.tsx`, `src/pages/*.test.tsx` – behaviour: creating, editing, moving, reordering and deleting cards, boards, sign-in, dialogs, toasts
- `src/regression/` – locks in the security, accessibility (WCAG 2.2 AA) and SEO fixes: colour-contrast ratios, CSS safeguards, database migrations, input limits, axe accessibility scans, and the SEO build plugin

Tests run automatically in GitHub Actions on every push and pull request (`.github/workflows/ci.yml`), and `vercel.json` runs them before every Vercel build, so a failing test blocks the deploy.

## Project layout

- `src/pages/` – screens (login, boards list, board view)
- `src/components/` – feature components; `src/components/ui/` – shared UI primitives
- `src/lib/` – Supabase client, data access (`boardsApi`, `cardsApi`), and pure helpers (`order`, `filterCards`, `labels`, `dueDate`)
- `src/styles/` – design tokens and base styles
- `supabase/migrations/` – database schema changes

## Accessibility

The app targets WCAG 2.2 AA: keyboard operation (including moving and reordering cards without dragging), visible focus, labelled form fields, and live announcements for status changes.

## Environment

Only the Supabase URL and the **publishable** key belong in `.env.local`; never put a service-role key in this project. `.env.local` is git-ignored.
