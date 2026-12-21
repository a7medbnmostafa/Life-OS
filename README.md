# LifeOS

Personal Life Management System — frontend-first foundation (Phase 0).

## Tech Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS v4, shadcn/ui
- Axios + TanStack Query + Zustand
- Zod, React Hook Form, next-intl, next-themes
- date-fns, Framer Motion, Recharts, lucide-react, @dnd-kit
- Sonner (notifications)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000/en](http://localhost:3000/en) (English) or
[http://localhost:3000/ar](http://localhost:3000/ar) (Arabic).

## Environment

Copy `.env.example` to `.env.local` and adjust:

```bash
cp .env.example .env.local
```

Key variables:

- `NEXT_PUBLIC_API_MODE` — `mock` (default) or `real`.
- `NEXT_PUBLIC_API_BASE_URL` — backend base URL for Real Mode.
- `NEXT_PUBLIC_APP_TIMEZONE` — `Africa/Cairo` (default).

The frontend runs entirely in Mock Mode without a backend. See
[ARCHITECTURE.md](./ARCHITECTURE.md) for the API contract and the backend
integration boundary.

## Scripts

```bash
npm run dev       # start dev server
npm run build     # production build
npm run start     # start production server
npm run lint      # ESLint
npm run tsc       # TypeScript type-check  (alias for npx tsc --noEmit)
npm test          # foundation test suite
```

## Phase 0 Scope

This phase establishes the shared technical infrastructure only:

- Locale-aware routing (`/en`, `/ar`), RTL/LTR, translations.
- Light/Dark/System theme, Inter + Cairo typography.
- Design tokens (Tailwind v4) compatible with shadcn/ui.
- Centralized Axios client with Mock/Real transport abstraction.
- Typed, deterministic Mock Data (Life Vision as the architecture example).
- TanStack Query + provider hierarchy.
- Centralized date/time (Africa/Cairo, Friday-based weeks).
- Zod validation + normalized API errors.
- Environment configuration and documentation.

No product screens (Dashboard, Tasks, Goals, …), no authentication, no
database, and no backend code are included. The Backend is implemented later
by the project owner.

## Verification

```bash
npx tsc --noEmit
npx eslint .
npm run build
npm test
```

All must pass. `npm test` covers the critical foundation rules
(29 assertions) without requiring a backend or a browser.
