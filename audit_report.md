# LifeOS — Task 01: Project Audit & Architecture Planning

## Executive Audit

### 1. Current Project Status

**Technology Stack (as declared in package.json):**
- Next.js 16.5.3 with App Router
- React 19.3.1, TypeScript 5.x
- Tailwind CSS v4.3.3
- shadcn/ui (base-nova style, RSC enabled)
- Zustand 5.1.0
- Axios 1.22.0
- Zod 4.6.7
- React Hook Form 7.94.0
- Framer Motion 15.0.3
- Recharts 3.11.3
- date-fns 4.4.0
- lucide-react 1.94.0
- i18next 27.2.15, react-i18next 18.0.4
- dnd-kit/core 6.3.1, dnd-kit/sortable 10.0.0, dnd-kit/utilities 3.2.2
- next-themes 0.4.6, sonner 2.0.8, clsx 2.1.1, tailwind-merge 3.7.3, cmdk 1.1.1

**Project Structure (inspected):**
```
src/
  app/
    layout.tsx       → Root layout, Geist fonts, minimal metadata
    page.tsx         → Home page ( starter template )
    globals.css      → Tailwind v4 + shadcn overrides + custom dark mode
  components/
    ui/              → 21 shadcn/ui components (button, card, etc.)
  lib/
    utils.ts         → re-exports cn from "cn"
```

**Key Observations:**
- No feature modules exist yet (dashboard, goals, tasks, etc.)
- No i18next configuration despite dependency being installed
- No theme provider at RootLayout level (next-themes only used in sonner.tsx)
- No API layer, mock or real
- No Zustand stores
- No domain types or schemas
- No hooks directory
- No localization files or directories

### 2. Problems Discovered

| # | Problem | Severity | Impact |
|---|---------|----------|--------|
| 1 | **i18next not configured** — dependency installed but no `i18nProvider`, no language resources, no `lng`/`locale` state | High | Cannot support Arabic/English or RTL/LTR without major rework later |
| 2 | **Theme provider missing** — `next-themes` only used in `sonner.tsx`, not at root layout | Medium | Inconsistent theming, cannot toggle light/dark programmatically at app level |
| 3 | **Font mismatch** — `Geist` installed but requirements specify `Inter` (English) + `Arabic` (Cairo) | High | Will need font swap; better to set correct fonts now |
| 4 | **No mock API layer** — Requirements explicitly require "Mock API Layer that simulates real HTTP requests" | High | Frontend cannot be decoupled from backend; switching backends will require UI changes |
| 5 | **No feature-based architecture** — All code would end up in app/ or components/ui/ | High | Hard to maintain as app grows to 12+ domains |
| 6 | **No domain types/services** — No Zod schemas, no API services, no Zustand stores | High | Business logic will be scattered or missing |
| 7 | **No RTL/LTR handling** — `components.json rtl: false`, no `dir` attribute handling | Medium | Arabic support will break without RTL infrastructure |
| 8 | **Design tokens not organized** — Tailwind config uses OKLCH defaults, not the specified monochrome + functional color palette | Medium | Will need custom design system on top of shadcn/ui |
| 9 | **No hooks directory** — `components.json` aliases `hooks: "@/hooks"` but directory doesn't exist | Low | Inconsistent with configured aliases |
| 10 | **eslint config minimal** — Only Next.js defaults, no LifeOS-specific rules | Low | Linting quality will degrade as team grows |

### 3. Recommended Architecture

#### Philosophy: Feature-Based Architecture with Clean Layers

```
src/
  app/              → Next.js App Router routes, layouts, page components
  features/         → Feature modules (dashboard, goals, tasks, etc.)
    <feature>/
      api/          → Feature-specific API clients & mock implementations
      components/   → Feature-specific UI composites
      hooks/        → Feature-specific hooks
      types.ts      → Feature-specific Zod schemas + TypeScript types
      services.ts   → Feature API service (mock or real)
  shared/           → Shared infrastructure, independent of features
    ui/             → Generic UI primitives, higher-order components
    lib/            → Utilities, formatters, helpers
    api/            → Central API client (mock ↔ real switchable)
    types/          → Global domain types (enums, constants)
    design/         → Design tokens, CSS variables, typography
    hooks/          → Shared hooks used across features
  providers/        → Root providers (i18n, theme, state)
  locales/          → i18next language JSON files
  types/            → Global type extensions (if needed)
```

#### Responsibility Matrix

| Directory | Responsibility |
|-----------|---------------|
| `app/` | Next.js routing, root layout, global loading, error boundaries, not feature logic |
| `features/` | **Each feature is a self-contained module** with its own API, types, UI, and hooks. Features import from `shared` but never the other way around. |
| `shared/ui/` | Generic, feature-agnostic UI components (modals, inputs, tables) that wrap shadcn/ui but don't know about life domains |
| `shared/lib/` | Pure utilities: date formatting, localStorage helpers, formatters — **never** mock data or API calls |
| `shared/api/` | **Single API client** instance. Config-driven: `useMock: true` → intercepts to mock; `useMock: false` → real axios calls. UI never imports mock data directly. |
| `shared/types/` | Shared enums, constants, global interfaces (e.g., `Theme`, `Locale`, `Direction`) |
| `providers/` | Root `ThemeProvider` (next-themes), `i18nProvider` (i18next), `AuthProvider` (if needed) |
| `features/*/api/` | Feature services that implement `getLifeVision()`, `listTasks()`, etc. — delegate to `shared/api` |
| `features/*/types.ts` | Zod schemas + TypeScript types for that feature's data model |
| `features/*/components/` | Page-specific composites assembled from shared/ui and feature-internal components |
| `features/*/hooks` | Feature-specific derived state, form helpers, data-fetching hooks |
| `locales/` | `en.json`, `ar.json` keys for all UI strings; i18next uses these |
| `shared/design/` | CSS variables for color palette (green/success, red/danger, yellow/warning, blue/information), typography (Inter + Cairo), breakpoints, z-indices, radii |

### 4. Proposed Folder Structure (Detailed)

```
src/
├── app/                           ← Next.js App Router
│   ├── layout.tsx                 ← Root layout, providers
│   ├── page.tsx                   ← Home (starter)
│   ├── globals.css                ← Tailwind v4 + design tokens
│   ├── notFound.tsx
│   ├── loading.tsx
│   └── (features)/                ← Route groups per feature (lazy-loaded)
│       ├── dashboard/
│       │   ├── page.tsx
│       │   └── ...
│       ├── life-vision/
│       │   ├── page.tsx
│       │   └── ...
│       ├── goals/
│       │   ├── page.tsx
│       │   └── ...
│       └── ... (all 12 features)
├── features/                      ← Feature modules (feature-based architecture)
│   ├── dashboard/
│   │   ├── api/
│   │   │   ├── client.ts          ← Axios instance (config-driven mock/real)
│   │   │   └── mock/
│   │   │       └── handlers.ts    ← MSW or manual mock handlers
│   │   ├── types.ts               ← Zod schemas + TS types
│   │   ├── hooks/
│   │   │   └── useDashboardData.ts
│   │   └── components/
│   │       └── ... feature UI
│   ├── life-vision/
│   │   ├── api/
│   │   ├── types.ts
│   │   ├── hooks/
│   │   └── components/
│   ├── goals/
│   │   ...
│   ├── tasks/
│   │   ...
│   └── ... (all 12 features)
├── shared/                        ← Shared infrastructure (feature-agnostic)
│   ├── ui/                        ← Generic UI primitives (not domain-specific)
│   │   ├── layout/
│ │   │   └── ...
│ │   ├── form/
│ │   │   └── ...
│ │   └── data-display/
│ │       └── ...
│   ├── api/                       ← Central API client (the single source of truth)
│   │   ├── client.ts              ← Axios instance with interceptors
│   │   ├── mockAdapter.ts         ← MSW-based or manual mock wrapping
│ │   └── config.ts                ← `isMock: true/false`
│   ├── types/                     ← Global domain types
│   │   ├── enums.ts               ← Status, Priority, Theme, Direction
│ │   ├── api.ts                   ← Request/Response type definitions
│ │   └── shared.ts                ← Interfaces used across features
│   ├── design/                    ← Design tokens & CSS variables
│   │   └── variables.css          ← Light/Dark variables, colors, typography
│   │   └── typography.css         ← Inter + Cairo font faces, sizes
│   ├── hooks/                     ← Shared hooks (useDebounce, useForm, etc.)
│   └── lib/                       ← Pure utilities (formatDate, cn, etc.)
├── locales/                       ← i18next language files
│   ├── en.json
│   └── ar.json
└── providers/                     ← Root providers
    ├── ThemeProvider.tsx          ← next-themes wrapper
    ├── I18nProvider.tsx           ← i18next wrapper with dir detection
    └── StoreProvider.tsx          ← Zustand root store (if global state needed)
```

### 5. API Architecture — Mock Layer Design

#### Core Principle: Configuration-Driven Switching

The frontend should switch from Mock API to real backend **through configuration only**, without changing feature UI components or feature services.

#### Conceptual Design

**1. API Client (`shared/api/client.ts`)**

```typescript
// Configuration
type ApiConfig = {
  isMock: boolean; // true → mock, false → real backend
  baseUrl?: string; // e.g., "http://localhost:3000/api"
};

// Single exported axios instance
export const api = axios.create({
  baseUrl: config.baseUrl,
  timeout: 10000,
});

// Interceptors for mock/adaptation
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Mock layer can intercept and transform errors
    if (config.isMock && error.code === 'ECONNABORTED') {
      return Promise.reject(new Error('Mock: Request timed out'));
    }
    return Promise.reject(error);
  }
);
```

**2. Mock Adapter (`shared/api/mockAdapter.ts`)**

Option A: MSW (Middleware):
- Register service workers that intercept `/api/*` routes
- Return mock data based on path + method
- Remove when switching to real backend

Option B: In-mock adapter (simpler for V1):
- `mockAdapter` wraps the axios instance
- When `isMock = true`, `api.get()/post()/etc.` return `Promise.resolve({ data: mockData })` instead of making real HTTP calls
- No service worker needed; pure JavaScript

**3. Feature Service Pattern (`features/*/services.ts`)**

```typescript
// Feature service — delegates to shared api
import { api } from '@/shared/api/client';

type LifeVisionItem = {
  id: string;
  title: string;
  targetDate: Date;
  progress: number;
};

// Service — pure business logic, no mock/real knowledge
export const lifeVisionService = {
  list: async (): Promise<LifeVisionItem[]> => {
    const { data } = await api.get('/api/life-vision');
    return data;
  },
  create: async (item: Partial<LifeVisionItem>) => {
    const { data } = await api.post('/api/life-vision', item);
    return data;
  },
};
```

**4. Mock Implementations**

Two approaches, selected by `config.isMock`:

- **Approach A — Mock Data Inline**: `mockAdapter.ts` replaces `api.get/post` with mock-returning functions. Feature services remain unchanged.
- **Approach B — MSW**: Service worker runs in development; returns static JSON fixtures.

**5. Request & Response Types**

```typescript
// shared/types/api.ts
export interface ApiResponse<T> {
  data: T;
  status: number;
  statusText: string;
  success: boolean;
}

export interface ApiError {
  message: string;
  code?: string;
  status?: number;
}

// Example feature type
// features/life-vision/types.ts
import { z } from 'zod';

export const lifeVisionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  targetDate: z.date(),
  progress: z.number().min(0).max(100),
});

export type LifeVisionItem = z.infer<typeof lifeVisionItemSchema>;

// Mock data matches this schema
const mockLifeVision = lifeVisionItemSchema.parse([/* ... */]);
```

**6. Error Handling**

- API client interceptors normalize errors to `ApiError` shape
- Feature services throw descriptive errors or return `undefined`
- UI uses React Query error boundaries or RHF error state
- Mock layer can inject controlled errors for UI testing (e.g., "simulate server error")

#### Switching Mechanism

```typescript
// config.ts — single source of truth
const isMock = process.env.NEXT_PUBLIC_MOCK_API === 'true' || true /* default for dev */;

export const { api, setMockMode, setRealMode } = createApiClient({ isMock });
```

- Development: `isMock = true` (default) → fast, no backend needed
- Production/CI: `isMock = false` → real HTTP calls
- To switch: change one env variable or config file — **no UI changes needed**

### 6. Design System Architecture

#### CSS Variables & Design Tokens

All design decisions flow from `src/shared/design/variables.css`. This file defines CSS custom properties that are the single source of truth for the entire app's visual style.

**Light Mode Variables (`:root`):**
```css
:root {
  --color-background: oklch(1 0 0);
  --color-foreground: oklch(0.145 0 0);
  --color-card: oklch(1 0 0);
  --color-card-foreground: oklch(0.145 0 0);
  --color-primary: oklch(0.205 0 0);
  --color-primary-foreground: oklch(0.985 0 0);
  --color-success: oklch(0.535 0.122 143.5);  /* Green */
  --color-danger: oklch(0.577 0.245 27.325);   /* Red */
  --color-warning: oklch(0.645 0.215 85.75);   /* Yellow */
  --color-info: oklch(0.598 0.142 224.72);    /* Blue */
  --radius: 0.625rem;
  --font-sans: 'Inter', system-ui, sans-serif;
  --font-arabic: 'Cairo', system-ui, sans-serif;
  --breakpoint-sm: 640px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 1024px;
  --breakpoint-xl: 1280px;
}
```

**Dark Mode Rules (`.dark`):**
```css
.dark {
  --color-background: oklch(0.145 0 0);
  --color-foreground: oklch(0.985 0 0);
  --color-card: oklch(0.205 0 0);
  --color-card-foreground: oklch(0.985 0 0);
  --color-primary: oklch(0.922 0 0);
  --color-primary-foreground: oklch(0.205 0 0);
  --color-success: ... (adjusted for dark);
  --color-danger: ... (adjusted for dark);
  --color-warning: ... (adjusted for dark);
  --color-info: ... (adjusted for dark);
}
```

#### Typography

- **Inter** (English/latin numerals) — set as `--font-sans` base
- **Cairo** (Arabic) — set as `--font-arabic` 
- Both fonts loaded via next/font or google-fonts with `display: swap`
- Base size: 1rem (16px) → scaling via clamp() or tailwind config
- Line height: ratio-based (1.5 for body, tighter for headings)
- UI sizes follow a scale: [xs, sm, md, lg, xl, 2xl, 3xl, 4xl] mapped to rem values

#### RTL/LTR Handling

- `dir` attribute set on `<html>` by i18n provider based on locale
- CSS variables and Tailwind directives respect `dir`:
  ```css
  [dir="rtl"] {
    --offset-left: 100%;
    --offset-right: 0;
    /* auto margins flip */
    margin-inline-start: 0;
    margin-inline-end: auto;
  }
  ```
- `tailwindcss` rtl mode: enable in `tailwind.config.js` when Arabic locale is active
- All flex/grid directions use `start/end` logical properties where possible, fall back to `left/right` with `[dir="rtl"]` overrides

#### shadcn/ui Customization

- `components.json` specifies `style: "base-nova"`, `cssVariables: true`
- Custom components extend shadcn/ui via `ClassName` composition (`cn` utility)
- Override default colors using CSS variables from `variables.css`
- Add LifeOS-specific variants via `class-variance-authority` (already dependency)
- Example custom variant:
  ```tsx
  // cn helper combines tailwind-merge with LifeOS variant control
  import { cn } from '@/shared/lib/utils';
  import { cva, type Variant } from 'class-variance-authority';

  const buttonVariants = cva(
    "inline-flex items-center rounded-md text-sm font-medium transition-colors focus-visible outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    {
      variants: {
        variant: {
          primary: "bg-primary text-primary-foreground hover:bg-primary/90",
          secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
          success: "bg-success text-success-foreground hover:bg-success/90",
          danger: "bg-danger text-danger-foreground hover:bg-danger/90",
          warning: "bg-warning text-warning-foreground hover:bg-warning/90",
          info: "bg-info text-info-foreground hover:bg-info/90",
        },
        size: {
          sm: "h-8 px-3",
          md: "h-10 px-4",
          lg: "h-12 px-6",
        },
      },
      defaultVariants: { variant: "primary", size: "md" },
    }
  );
  ```

#### Responsive Breakpoints

Tailwind v4 defaults + explicit LifeOS additions:

```js
// tailwind.config.js (or ts)
export default {
  theme: {
    extend: {
      screens: {
        xs: '475px',   // extra small (phone vertical)
        sm: '640px',   // phone
        md: '768px',   // tablet
        lg: '1024px',  // laptop
        xl: '1280px',  // desktop
        '2xl': '1536px',
      },
      // Monochrome + functional color palette
      colors: {
        background: 'var(--color-background)',
        foreground: 'var(--color-foreground)',
        card: 'var(--color-card)',
        cardForeground: 'var(--color-card-foreground)',
        primary: 'var(--color-primary)',
        primaryForeground: 'var(--color-primary-foreground)',
        success: 'var(--color-success)',
        danger: 'var(--color-danger)',
        warning: 'var(--color-warning)',
        info: 'var(--color-info)',
        // ... keep rest from shadcn base-nova but mapped via vars
      },
    },
  },
};
```

### 7. Dependency and Quality Audit

| Dependency | Version | Status | Notes |
|-----------|---------|--------|-------|
| next | 16.5.3 | ✅ Compatible | Latest, supports App Router fully |
| react | 19.3.1 | ✅ Compatible | Latest; ensure all plugins match |
| typescript | ^5 | ✅ Installed | `strict: true` in tsconfig — good |
| tailwindcss | 4.3.3 | ⚠️ **v4 is installed** | Config format changed from v3; `globals.css` uses `@import "tailwindcss"` which works v4. Need to verify `tailwind.config.js` existence or auto-discovery |
| shadcn/ui | — | ✅ Structured | `components.json` valid; `style: base-nova` with `cssVariables: true` |
| i18next | 27.2.15 | ⚠️ **Not configured** | Dependency present but no `i18nProvider` in tree, no language files, no `lng` state. Must add. |
| react-i18next | 18.0.4 | ⚠️ **Same as above** | Will pair with i18next once configured |
| zustand | 5.1.0 | ✅ Compatible | Latest 5.x; works with React 19 |
| axios | 1.22.0 | ✅ Compatible | Latest |
| zod | 4.6.7 | ✅ Compatible | Latest |
| react-hook-form | 7.94.0 | ✅ Compatible | Latest |
| framer-motion | 15.0.3 | ✅ Compatible | Latest |
| recharts | 3.11.3 | ✅ Compatible | Latest |
| date-fns | 4.4.0 | ✅ Compatible | Latest (v4 major) |
| lucide-react | 1.94.0 | ✅ Compatible | Latest |
| next-themes | 0.4.6 | ⚠️ **Partial** | Used in sonner.tsx but not at root. Should wrap app. |
| dnd-kit | 6.3.1+ | ✅ Compatible | Required for drag-androp |
| sonner | 2.0.8 | ✅ Compatible | Toaster component |
| tailwind-merge | 3.7.3 | ✅ Compatible | Essential for variant merging |
| class-variance-authority | 0.7.1 | ✅ Compatible | For CVaN patterns |
| clsx | 2.1.1 | ✅ Compatible | Class name composition |
| cmdk | 1.1.1 | ✅ Compatible | Dialog management |
| @dnd-kit/* | — | ✅ Compatible | All three packages installed |
| @hookform/resolvers | — | ❓ **Missing from package.json** | Not in dependencies but may be used; check if needed |

#### Recommended Dependency Changes

1. **Create `tailwind.config.js`** — Tailwind v4 auto-discovers `globals.css` but explicit config ensures:
   - `content: [{ files: './src/**/*.{ts,tsx,js,jsx}' }]`
   - `darkMode: 'class'` or `'selector'` (based on `.dark` class)
   - `rtl: process.env.NEXT_PUBLIC_DIRECTION === 'rtl'` (or components.json rl)

2. **Add `tailwindcss-rtl` plugin** — Official Tailwind RTL support if needed, or custom `[dir="rtl"]` rules

3. **Add `tailwindcss-animate`** — For `tw-animate-css` utility usage

4. **Configure i18next properly**:
   - Add `next-i18next` or manual setup with `i18nProvider`
   - Create `locales/en.json` and `locales/ar.json`
   - Wrap root in `I18nProvider` with `lng` from persistence

5. **Configure `next-themes` at root** — Wrap `<html>` or `<app>` in `ThemeProvider`

6. **Consider `@hookform/resolvers`** — It's a dependency many apps need with RHF + Zod. Not in package.json but easy to add.

7. **Remove `geist` font if not used** — Currently `globals.css` imports Geist; requirements say Inter + Cairo. Can remove or replace.

### 8. Implementation Roadmap (Small Tasks)

#### Phase 0 — Infrastructure & Foundation (Weeks 1-2)

| # | Task | Why |
|---|------|-----|
| 0.1 | Create `tailwind.config.js` with explicit content paths, darkMode, and rtl support | Ensures Tailwind v4 processes all classes; enables RTL |
| 0.2 | Replace `Geist` font import with `Inter` (English) + `Cairo` (Arabic) in `globals.css` | Meets design requirements; typography foundation |
| 0.3 | Add `next-themes` `ThemeProvider` wrapping `<html>` in `layout.tsx` | Centralizes light/dark state; enables programmatic toggling |
| 0.4 | Set up `i18next` with `react-i18next`: create `i18n.ts`, `locales/en.json`, `locales/ar.json`; wrap app in `I18nProvider` | Enables Arabic/English + RTL/LTR from day one |
| 0.5 | Add `NEXT_PUBLIC_MOCK_API` env var and `shared/api/client.ts` with config-driven mock/real switching | Foundation for API layer; UI can develop against mocks |

#### Phase 1 — Shared Infrastructure (Weeks 2-3)

| # | Task | Why |
|---|------|-----|
| 1.1 | Create `shared/api/client.ts`, `shared/api/mockAdapter.ts`, `shared/api/config.ts` | Single API client that UI/features depend on; enables mock/real switch |
| 1.2 | Create `shared/types/enums.ts` (Status, Priority, Direction, Theme) | Shared constants used across features |
| 1.3 | Create `shared/types/api.ts` (ApiResponse, ApiError types) | Normalized error/response shapes |
| 1.4 | Create `shared/design/variables.css` with light/dark CSS variables, color palette (green/success, red/danger, yellow/warning, blue/info), typography, radii, breakpoints | Single source of truth for design system |
| 1.5 | Create `shared/hooks/` with reusable hooks (useDebounce, useTitle, useFormErrors) | Avoid duplication across features |

#### Phase 2 — Feature Modules (Weeks 3-8) — *One feature at a time*

For each of the 12 features: dashboard, life-vision, goals, planning, tasks, habits, finance, learning, career, health, reviews-analytics, settings:

| # | Task | Why |
|---|------|-----|
| 2.x.1 | Create `features/<name>/types.ts` with Zod schema + TypeScript types | Defines the data contract for the feature |
| 2.x.2 | Create `features/<name>/api/client.ts` (or reuse shared with feature-specific endpoints) | Feature service delegates to shared API |
| 2.x.3 | Create `features/<name>/services.ts` with business logic methods | Separates API calls from UI; testable in isolation |
| 2.x.4 | Create `features/<name>/hooks/` with data-fetching/hooks | Encapsulates derived state and side effects |
| 2.x.5 | Create `features/<name>/components/` with page + UI composites | Feature-specific UI built from shared/ui primitives |
| 2.x.6 | Create `features/<name>/page.tsx` with `loading` and `error` states | Consistent route pattern; skeleton loading |

#### Phase 3 — Integration & Refinement (Weeks 8-10)

| # | Task | Why |
|---|------|-----|
| 3.1 | Wire all 12 features into `app/(features)/` route groups with lazy loading | Code splitting; initial load only dashboard |
| 3.2 | Implement global navigation (sidebar/topbar) connecting all features | User flows between domains |
| 3.3 | Test mock ↔ real switch; verify UI components work with both modes | Confirms API abstraction is leak-free |
| 3.4 | Add RTL layout testing with Arabic locale; fix any direction-related CSS | Validates Arabic support |
| 3.5 | Final design system polish: verify color tokens, typography rhythms, responsive breakpoints | Visual consistency |

#### Phase 4 — Beta Prep (Weeks 10-12)

| # | Task | Why |
|---|------|-----|
| 4.1 | Add end-to-end tests for critical flows (login/create goal/complete task) | Confidence before release |
| 4.2 | Performance audits (TTI, FCP, LCP per feature) | Speed |
| 4.3 | Accessibility audit (a11y color contrast, aria labels, keyboard nav) | Inclusive |
| 4.4 | Build production image; verify `next build` success | Deployability |

### 9. Risks & Technical Decisions Requiring Approval

| # | Risk | Mitigation |
|---|------|-----------|
| 1 | **Tailwind v4 upgrade friction** — v4 has different config format, class scanning, and directives vs v3. The existing `globals.css` uses `@import "tailwindcss"` which works via auto-discovery, but explicit `tailwind.config.js` may be needed for `content`, `darkMode`, and `rtl` settings. | Allocate 1 day to create config; test `next build` early. |
| 2 | **React 19 compatibility** — Some libraries may not yet be fully compatible (e.g., framer-motion 15, next-themes 0.4.6). Test all major usage patterns. | Run `next build`; check for warnings/errors. Pin versions if needed. |
| 3 | **i18next setup complexity** — Choosing between `next-i18next` vs manual `i18nProvider`. `next-i18next` gives SSR translation prefetching but adds build steps. Manual setup is simpler but requires manual locale management. | **Decision needed**: Use manual setup for V1 speed, can migrate to next-i18next later. |
| 4 | **Mock API ↔ Real API parity** — If mock data structure diverges from real backend, feature services will need adaptation. Enforce strict Zod schema validation on both sides. | Define schemas first; generate mock data from schemas; keep mock in sync via CI check. |
| 5 | **Font loading performance** — Loading both Inter + Cairo at all times, even when not needed. Use `next/font` with `subsets: [...]` to minimize subsets. | Subset to required glyphs; use `display: swap` for FOIT-free experience. |
| 6 | **shadcn/ui version drift** — `components.json` points to latest schema; if `npm install shadcn-ui@latest` is used later, components may differ from the 21 already in the codebase. | Document the exact shadcn version used; avoid automatic updates until V1 complete. |
| 7 | **State management scope** — Zustand vs React Query vs SWR. Currently only Zustand is in scope. Ensure stores don't become god-objects. | Keep stores feature-scoped or use selective state; document store boundaries. |
| 8 | **Arabic text handling** — Complex RTL issues (kashida, ligatures, nasalization) may require more than just `dir="rtl"` CSS. Test with real Arabic content. | Use Arabic mock data early; involve native speaker for UI review. |

---

## Summary

The project has **all the right dependencies installed** but **critical infrastructure is missing**: no i18n setup, no theme provider at root, no API layer (mock or real), no feature architecture, no design tokens organized per requirements.

The recommended approach is to invest in **foundation first** (Tasks 0.1-0.5), then build **shared infrastructure** (Tasks 1.1-1.5), then iterate **one feature at a time** (Phase 2). This ensures:
- UI components never access mock data directly (API layer abstraction)
- Switching from mock to real backend is one config change
- Arabic/English, RTL/LTR, light/dark are built-in from day one
- The app scales to 12 domains without becoming unmaintainable

**Do not modify any files yet.** Wait for approval of this architecture before implementation begins.