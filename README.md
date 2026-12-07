# FlowBoard

A Kanban board built with React 19, Vite and Supabase. Sign in, create boards, and drag cards between **To Do**, **In Progress** and **Done**. Changes sync live between browser tabs.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and publishable key (Project Settings > API).
3. Apply the SQL in `supabase/migrations/` to your project, in filename order (Supabase SQL editor, or `supabase db push`).
4. `npm run dev` and open http://localhost:5173.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run typecheck` | Type-check the project (`tsc -b`) |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |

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
