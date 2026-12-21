# LifeOS — Architecture Documentation (Phase 0)

This document describes the stable frontend foundation established in Phase 0.
The frontend is developed first with realistic Mock Data; the Backend is
implemented later by the project owner based on the approved UI/UX and API
contracts.

## 1. Goals (Phase 0)

- Establish a scalable, maintainable frontend foundation.
- Do NOT depend on a backend that does not exist yet.
- Mock Data must simulate realistic backend responses and be fully replaceable.
- API architecture must allow swapping Mock Transport for Real HTTP Transport
  centrally.
- UI components must never import Mock Data directly.
- Domain logic and data contracts must remain independent of the mock.
- Future Backend integration must not require rewriting the UI.
- Do NOT build product screens (Dashboard, Tasks, etc.) in Phase 0.

## 2. Folder Architecture

```
src/
  app/
    [locale]/           Locale-aware App Router segment (/en, /ar)
      layout.tsx        Root layout: lang/dir, fonts, providers
      page.tsx          Locale home page (infrastructure-level example only)
    globals.css         Tailwind v4 + design tokens + dir-based fonts
    fonts/
      inter.tsx         Inter (Latin/numbers) via next/font
      cairo.tsx         Cairo (Arabic) via next/font
  components/
    ui/                 shadcn/ui primitives (unchanged)
  config/
    api.config.ts       isApiMock, apiBaseUrl, appTimezone (from env)
  i18n/
    routing.ts          next-intl routing (locales, defaultLocale)
    request.ts          getRequestConfig: locales + per-locale messages
  lib/
    env.ts              Validated env (NEXT_PUBLIC_API_MODE, ...)
    apiError.ts         ApiError contract + normalizeError()
    date.ts             Centralized date/time (Africa/Cairo, Friday week)
  mock/
    lifeVision.ts       Typed, deterministic Mock Data (Life Vision only)
  services/
    api.client.ts       Centralized Axios client (adapter = mock or real)
    transport/
      mockTransport.ts  Axios adapter simulating a backend (delay, errors)
    lifeVision/
      lifeVision.service.ts Canonical feature-service example
  shared/
    types/
      lifeVision.ts     Zod schemas + inferred TS types
  providers/
    QueryProvider.tsx   TanStack Query (mounted once)
    ThemeProvider.tsx   next-themes (light/dark/system)
locales/
  en.json               English messages (namespaced)
  ar.json               Arabic messages (namespaced)
middleware.ts           next-intl middleware (locale detection/redirect)
.env.example            Safe environment template
```

### Layer boundaries

- **App routing & layouts**: `src/app/[locale]/layout.tsx` is the root layout.
  Sets `<html lang>` and `<html dir>` server-side from the route locale.
- **Features**: Each future feature owns components, hooks, services, types,
  schemas, and feature-specific state under `src/services/<feature>/`.
- **Shared UI**: `src/components/ui/` (shadcn/ui).
- **Domain types & business rules**: `src/shared/types/` (Zod schemas).
- **API services**: `src/services/<feature>/<feature>.service.ts` call the
  centralized `api` client only.
- **API transport**: `src/services/api.client.ts` + `transport/mockTransport.ts`.
  Mode selected centrally; never in feature code.
- **Providers**: `src/providers/` (Query, Theme). Mounted once in the layout.
- **Configuration**: `src/config/api.config.ts` + `src/lib/env.ts`.
- **Utilities**: `src/lib/` (env, apiError, date, utils).

## 3. Internationalization (next-intl v4.17.4)

- Locales: `en` (default), `ar`.
- Routes: `/en`, `/ar`. Middleware redirects `/` → `/en` and rewrites
  `/:locale/*` to the `[locale]` App Router segment.
- `src/i18n/routing.ts` defines `routing` (consumed by middleware).
- `src/i18n/request.ts` is `getRequestConfig`; it returns locales and the
  per-locale messages from `src/locales/[locale].json`.
- `<html lang>` and `<html dir>` are set **server-side** in
  `[locale]/layout.tsx` (no client-side DOM mutation, no hydration mismatch):
  - `en`: `lang="en" dir="ltr"`
  - `ar`: `lang="ar" dir="rtl"`
- `NextIntlClientProvider` (server variant) provides messages + locale to the
  client tree so `useLocale()` / `useTranslations()` work on client and server.
- Messages are namespaced: `common`, `navigation`, `actions`, `errors`,
  `status`, `settings`. `en.json` and `ar.json` have matching key structures.
- Language switching preserves the current route path where possible.

## 4. Theme & Typography

- Theme: `next-themes` (`ThemeProvider`) mounted once inside `<body>`.
  Supports `light`, `dark`, `system`. Persisted in `localStorage` (`lifeos-theme`).
  The `dark` class is applied to `<html>`; Tailwind `.dark` tokens in
  `globals.css` take effect. No client provider wraps `<html>`.
- Typography: `next/font`.
  - `Inter` (Latin/numbers) → `--font-inter`, used for `dir="ltr"`.
  - `Cairo` (Arabic) → `--font-cairo`, used for `dir="rtl"`.
  - Font selection follows the server-rendered `dir` via CSS in `globals.css`.
- Design tokens: semantic CSS variables (oklch) for Background, Foreground,
  Card, Popover, Primary, Secondary, Muted, Accent, Border, Input, Ring plus
  functional colors Success, Danger, Warning, Information — each with light
  and dark values. Tailwind v4 (`@import "tailwindcss"`, `@theme inline`).
- No legacy `tailwind.config.js`.

## 5. API Architecture (Mock First, Real Backend Later)

### Axios client (`src/services/api.client.ts`)

Single Axios instance created once. Transport chosen centrally via the `adapter`
option:
- Mock Mode (`NEXT_PUBLIC_API_MODE=mock`): `adapter = mockTransport`.
- Real Mode (`NEXT_PUBLIC_API_MODE=real`): no adapter → real HTTP to
  `NEXT_PUBLIC_API_BASE_URL`.

Feature services import `api` and call `api.get/post/put/patch/delete` without
any environment checks. Axios methods are never manually replaced.

### Mock Transport (`src/services/transport/mockTransport.ts`)

A real Axios adapter that simulates a backend:
- Fixed simulated delay (~400 ms) on every request.
- Deterministic, typed mock data from `src/mock/lifeVision.ts` (no random
  generation).
- Realistic HTTP status codes (200, 201, 404, 400 with field errors).
- GET / POST / PUT / PATCH / DELETE for Life Vision.

### Real Mode

Uses the same `api` client over real HTTP to `NEXT_PUBLIC_API_BASE_URL`.
Mock handlers are never called. A connection failure (no backend running) is
correctly normalized by `normalizeError()` — acceptable and documented.

### Error normalization (`src/lib/apiError.ts`)

Every failure → `ApiError`:
- `status` (number | null), `code`, `message`, `fieldErrors?`, `details?`,
  `isNetworkError`.
- Handles network failures, timeouts, HTTP errors, validation errors, and
  unexpected responses. Errors are never silently swallowed.

### Feature service example (`src/services/lifeVision/lifeVision.service.ts`)

`lifeVisionService.getAll() / getById(id) / create(payload) / update(id, payload) /
patch(id, payload) / remove(id)`. Identical code in Mock and Real modes.
Response bodies validated with Zod schemas (`lifeVisionItemSchema`,
`lifeVisionListSchema`).

### Environment variables

- `NEXT_PUBLIC_API_MODE` — `mock` (default) | `real`.
- `NEXT_PUBLIC_API_BASE_URL` — base URL for Real Mode.
- `NEXT_PUBLIC_APP_TIMEZONE` — IANA time zone, default `Africa/Cairo`.
- Validated once at load via `src/lib/env.ts` (Zod). Missing/invalid → fail
  fast with a clear error.
- Never put secrets in `NEXT_PUBLIC_*` variables.

## 6. State Management

- **TanStack Query** (`QueryProvider`) for all server/API state. Mounted once.
  Defaults: `staleTime: 5 min`, `gcTime: 10 min`, `retry: 2`,
  `refetchOnWindowFocus: true`, `refetchOnReconnect: true`, mutations `retry: false`.
- **Zustand** reserved for shared client-side UI state only (sidebar, UI
  preferences). No business-data stores, no API responses in Zustand.
- `QueryClient` created once at module scope (not recreated per render).

## 7. Date & Time (`src/lib/date.ts`)

- Time zone: `Africa/Cairo` (centralized, configurable via `APP_TIMEZONE`).
- Powered by `date-fns` + `@date-fns/tz` (`TZDate`) so calendar math happens
  in the app time zone — no accidental UTC/local shifts.
- A day: 00:00:00.000 → 23:59:59.999 (`dayStart` / `dayEnd`).
- Week: starts Friday, ends Thursday (`weekStartsOn: 5`).
- Friday is the weekly review/planning boundary (`isFriday`).
- Timestamps in future API contracts: ISO 8601 UTC (`Z`). Conversion to/from
  UTC is `toISOString()` / `new Date(iso)`; only calendar-field interpretation
  is time-zone aware.
- Default currency: `EGP`.

## 8. Validation & Error Handling

- Zod for API request/response payloads and shared input schemas; TS types
  inferred via `z.infer`.
- Schemas live close to their domain (`src/shared/types/`).
- API errors normalized to `ApiError` (see §5).
- Sonner installed for toast notifications (`src/components/ui/sonner.tsx`).
- Conventions (documented for future features):
  - Loading → skeleton/spinner + `isPending` from TanStack Query.
  - Success → data rendered or toast via Sonner.
  - Empty → "No items found" state.
  - Error → normalized `ApiError.message` shown to user; field errors for forms.

## 9. Future Backend Integration Boundary

The project owner implements the Backend later. To integrate:

1. Implement the backend API at `NEXT_PUBLIC_API_BASE_URL` following the
   Life Vision contract (`GET/POST/PUT/PATCH/DELETE /life-vision[/:id]`).
2. Set `NEXT_PUBLIC_API_MODE=real` and `NEXT_PUBLIC_API_BASE_URL` in the
   environment.
3. No frontend code changes required — `lifeVisionService` and other feature
   services use the same `api` client interface.
4. Add new features by creating `src/services/<feature>/` with a service that
   calls `api`; mock data (optional) goes in `src/mock/<feature>/`.

No Prisma/Drizzle/PostgreSQL/MongoDB, no authentication, no database code in
Phase 0.

## 10. Adding a New Feature

1. Create `src/shared/types/<feature>.ts` — Zod schemas + inferred types.
2. (Optional) Create `src/mock/<feature>.ts` — deterministic typed mock data.
3. Add mock routes to `src/services/transport/mockTransport.ts` (or a dedicated
   transport file).
4. Create `src/services/<feature>/<feature>.service.ts` calling the `api`
   client, validating with Zod.
5. Import the service in future feature components via TanStack Query.

## 11. Verification

- `npx tsc --noEmit` — TypeScript, exit 0.
- `npx eslint .` — ESLint, exit 0.
- `npm run build` — Next.js production build, exit 0.
- `npm test` — foundation test suite (29 assertions): Friday-week rules,
  day boundaries, locale validation, translation structure, Zod validation,
  Mock API success/failure, error normalization, mock transport behavior.
