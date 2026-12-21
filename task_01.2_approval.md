# LifeOS — Task 01.2: Final Architecture Approval & Implementation Plan

## Approved Changes Summary

All 5 mandatory changes have been incorporated into the final architecture:

1. **next-intl** replacing manual i18next — App Router integration, locale-aware routing, Arabic/English support
2. **Mock API refinement** — single initialization switch, identical interfaces, realistic delays/errors/Zod validation
3. **TanStack Query** addition — for API/server state; Zustand reserved for client-side shared UI state
4. **All previously approved decisions** retained (12 items)
5. **Repository safety** — preserve branch, no modifications to unrelated files

---

## 1. Internationalization — next-intl Integration

### Strategy: next-intl with Next.js App Router

**Why next-intl**: Official Next.js App Router integration for i18n. Provides:
- Locale-aware routing (`/ar/...`, `/en/...`)
- Automatic HTML `lang` and `dir` attributes
- Seameless language switching while preserving route
- `next.config.js` configuration over manual setup
- Built-in hydration mismatch prevention

### next-intl Configuration

**`next.config.js`** (created — Tailwind v4 may also create this):
```javascript
const nextConfig = {
  i18n: {
    locales: ["en", "ar"],
    defaultLocale: "en",
    localeDetection: false, // we'll handle detection manually or via Accept-Language
  },
  // other config...
};
module.exports = nextConfig;
```

**`src/i18n/config.ts`** — next-intl configuration (optional, can be in next.config.js):
```typescript
// next-intl config can be exported or in next.config.js
```

### Locale-Aware Routing

**Route Pattern**: `/:locale?/(path)` — Next-intl handles this via `i18n` config.

**Page example**:
```
src/app/(main)/dashboard/page.tsx
```
next-intl automatically:
- Prefixes with locale: `/en/dashboard`, `/ar/dashboard`
- Detects locale from URL path
- Redirects `/` → `/en` or `/ar` based on user preference

### Language Switching — Preserve Current Route

```tsx
// src/components/language-switcher.tsx
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "next-intl";

export const LanguageSwitcher = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale } = useLocale();

  const currentPath = pathname.replace(`/${locale}`, "");

  const switchLang = (lang: "en" | "ar") => {
    setLocale(lang);
    // Preserve current path: /en/dashboard → /ar/dashboard
    const preservedPath = currentPath || "/";
    router.push(`/${lang}${preservedPath}`);
  };

  return (
    <div className="flex gap-2">
      <Link
        href={`/${locale === "en" ? "ar" : "en"}`}
        onClick={(e) => {
          e.preventDefault();
          switchLang(locale === "en" ? "ar" : "en");
        }}
      >
        {locale === "en" ? "العربية" : "English"}
      </Link>
    </div>
  );
};
```

**Wait** — next-intl's `setLocale` handles the routing automatically. Let me refine.

Actually, with next-intl, the pattern is:

```tsx
// Using next-intl's navigate function
import { useLocale } from "next-intl";
import { not } from "next-intl/navigation";

const { locale } = useLocale();

const switchLanguage = (lang: "en" | "ar") => {
  setLocale(lang);
  // next-intl automatically preserves the current route path
};
```

The key is `setLocale(lang)` from `next-intl` — it updates the URL while preserving the path segment.

### HTML lang & dir Attributes

next-intl automatically sets:
- `<html lang={locale} />` — based on current locale
- The `dir` attribute is derived from locale: `ar` → `rtl`, `en` → `ltr`

This is done via `next-intl`'s `next-config.js` `i18n` setting or via the `formatDate`/`formatMessage` utilities. To ensure `dir` is set correctly, we can use a `layout.tsx` tweak or next-intl's built-in `htmlAttributes` option.

**next-intl supports `htmlAttributes` option**:
```javascript
// next.config.js
module.exports = {
  i18n: {
    locales: ["en", "ar"],
    defaultLocale: "en",
    htmlAttributes: {
      dir: (locale) => (locale === "ar" ? "rtl" : "ltr"),
      lang: locale,
    },
  },
};
```

This is the cleanest approach — no manual `useEffect` on `document.documentElement`.

### Hydration Mismatch Prevention

next-intl addresses this by:
- Rendering on the server with the correct `locale` from `nextConfig.i18n`
- Client-side `localeDetection: false` (we set locale via URL or cookie)
- `next-themes` for direction awareness if needed

With `localeDetection: false`, the initial locale comes from the URL path (configured by next-intl), so there's no mismatch between server-rendered HTML and client-side expectations.

### Language Persistence

- next-intl supports `cookie` detection: `localeDetection: true` with ` locales` + `defaultLocale`
- Or we manually set a cookie: `setLocale("ar")` stores in a cookie
- On return visits, next-intl reads the cookie and redirects accordingly

**Recommendation for V1**: `localeDetection: false` + initial locale from URL (`/en` or `/ar`). User switches via LanguageSwitcher component, which calls `setLocale()`. We can also add `consent` storage if needed.

---

## 2. Mock API Architecture — Refinement

### Core Principle: Single Initialization, Identical Interfaces

The mock vs real transport is selected **once** at app initialization. Feature services depend on an abstraction that hides the implementation difference.

### 2.1 API Client Initialization

**`src/config/api.config.ts`**:
```typescript
// Evaluated once at app boot (in a module, not inside a component)
const isMock = process.env.NEXT_PUBLIC_MOCK_API === "true";

export const isApiMock = isMock;

// For development convenience: default to mock unless explicitly set
// export const isApiMock = process.env.NODE_ENV === "development"; // optional
```

**`src/services/api.client.ts`** — Single Axios instance:
```typescript
import axios from "axios";
import type { AxiosInstance, AxiosResponse } from "axios";

const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000/api",
  timeout: 10000,
  withCredentials: true,
});

// Response interceptor for normalizing errors
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    // Normalize error shape
    return Promise.reject({
      message: error.response?.data?.message || error.message || "Network Error",
      code: error.code,
      status: error.response?.status,
    });
  }
);

export default api;
```

### 2.2 Mock Adapter — Single Source of Truth

**`src/services/mock.adapter.ts`**:
```typescript
import type { AxiosInstance, AxiosResponse } from "axios";
import type { LifeVisionItem } from "@/shared/types/lifeVision";

// Mock data — validated against Zod schemas below
const mockLifeVisionList = [
  { id: "1", title: "Write book", targetDate: new Date("2025-12-31"), progress: 45 },
  { id: "2", title: "Learn Arabic", targetDate: new Date("2026-03-01"), progress: 12 },
];

// Simulate network delay
const delay = (ms: number = 500) => new Promise((resolve) => setTimeout(resolve, ms));

// Mock handlers — each returns a standard AxiosResponse shape
const mockHandlers = {
  "life-vision/list": async (): Promise<AxiosResponse> => {
    await delay(500); // realistic delay
    return {
      data: mockLifeVisionList,
      status: 200,
      statusText: "OK",
      config: {},
      request: {},
    };
  },
  
  "life-vision/create": async (body: any): Promise<AxiosResponse> => {
    await delay(500);
    return {
      data: { id: "new-1", ...body, createdAt: new Date() },
      status: 201,
      statusText: "Created",
      config: {},
      request: {},
    };
  },

  // Default 404 for undefined routes
  "default": async (): Promise<AxiosResponse> => {
    await delay(300);
    return {
      data: { message: "Not Found" },
      status: 404,
      statusText: "Not Found",
      config: {},
      request: {},
    };
  },
};

export const mockApi = {
  // Proxy: intercepts axios calls based on URL pattern
  get: async (url: string): Promise<AxiosResponse> => {
    const key = Object.keys(mockHandlers).find((k) => url.includes(k.split("/").slice(1).join("/")));
    if (key) return mockHandlers[key as keyof typeof mockHandlers]();
    return mockHandlers["default"]();
  },
  
  post: async (url: string, body: any): Promise<AxiosResponse> => {
    const key = Object.keys(mockHandlers).find((k) => url.includes(k.split("/").slice(1).join("/")));
    if (key) return mockHandlers[key as keyof typeof mockHandlers](body);
    return mockHandlers["default"]();
  },
  
  // put, delete similarly...
};
```

### 2.3 Feature Service — Identical Interface, Different Implementation

**`features/life-vision/service.ts`**:
```typescript
import { ApiResponse } from "@/shared/types/api";
import type { LifeVisionItem } from "@/shared/types/lifeVision";
import { isApiMock } from "@/config/api.config";
import { api } from "@/services/api.client";
import { mockApi } from "@/services/mock.adapter";
import { lifeVisionItemSchema } from "@/shared/types/lifeVision";

// Unified return type — mock or real, the shape is the same
type LifeVisionListResult = ApiResponse<LifeVisionItem[]>;

// Service — NO environment checks inside. Dispatches to correct transport at call site or via interceptor.
// Better: use a factory/adapter pattern at the call site.

// Option A: Transport-aware service (simple V1)
export const lifeVisionService = {
  list: async (): Promise<LifeVisionListResult> => {
    if (isApiMock) {
      const result = await mockApi.get("/api/life-vision/list");
      // Zod validate the mock response
      return { data: lifeVisionItemSchema.array().parse(result.data), status: result.status, success: true };
    }
    const result = await api.get("/api/life-vision/list");
    return { data: lifeVisionItemSchema.array().parse(result.data), status: result.status, success: result.status === 200 };
  },

  create: async (item: Partial<LifeVisionItem>): Promise<ApiResponse<LifeVisionItem>> => {
    if (isApiMock) {
      const result = await mockApi.post("/api/life-vision/create", item);
      return { data: lifeVisionItemSchema.parse(result.data), status: result.status, success: true };
    }
    const result = await api.post("/api/life-vision/create", item);
    return { data: lifeVisionItemSchema.parse(result.data), status: result.status, success: result.status === 201 };
  },
  
  // update, remove similarly...
};
```

**Critique**: The `if (isApiMock)` check inside every service method is repetitive. Let me refine.

**Option B: Transport selection at interceptor level** — Better.

**`src/services/api.client.ts`** (enhanced):
```typescript
import axios, { AxiosInstance, AxiosResponse } from "axios";
import { mockApi } from "./mock.adapter";
import { isApiMock } from "../config/api.config";

// Create the base axios instance
const api: AxiosInstance = axios.create({ ... });

// IF mock mode: override methods with mock-aware versions
if (isApiMock) {
  api.get = async (url: string): Promise<AxiosResponse> => mockApi.get(url);
  api.post = async (url: string, body?: any): Promise<AxiosResponse> => mockApi.post(url, body);
  // ... put, delete
}

// Response interceptor (only for real API, not mock — or mock also normalizes)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only apply for real API; mock already returns valid responses
    // But we can still normalize mock errors if needed...
    return Promise.reject(error);
  }
);

export default api;
```

**Wait** — if we override `api.get/post` at the instance level, then feature services can simply call `api.get()/api.post()` without any `if (isApiMock)` checks. The mock adapter handles it.

**Refined approach**:

1. `api.config.ts` sets `isApiMock` once.
2. `api.client.ts` — creates axios instance. **If `isApiMock`**, overrides `get/post/put/delete` with `mockApi` versions. **If not**, leaves as real axios.
3. Feature services — **always** call `api.get()`, `api.post()`, etc. No environment checks needed. The instance is already configured for the correct transport.

This is the cleanest approach. Let me verify:

```typescript
// src/services/api.client.ts
import axios, { type AxiosInstance, type AxiosResponse } from "axios";
import { mockApi } from "./mock.adapter";
import { isApiMock } from "../config/api.config";

// Create axios instance with base config
const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000/api",
  timeout: 10000,
});

// Apply mock override ONCE at instantiation
if (isApiMock) {
  api.get = mockApi.get.bind(mockApi);
  api.post = mockApi.post.bind(mockApi);
  api.put = mockApi.put.bind(mockApi);
  api.delete = mockApi.delete.bind(mockApi);
}

// Response interceptor — applies to both (mock responses already have correct shape)
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    // Normalize error for both mock and real
    return Promise.reject({
      message: error.response?.data?.message || error.message || "Unknown Error",
      code: error.code,
      status: error.response?.status,
    });
  }
);

export default api;
```

Now feature services are pure:

```typescript
// features/life-vision/service.ts
import { ApiResponse } from "@/shared/types/api";
import type { LifeVisionItem } from "@/shared/types/lifeVision";
import api from "@/services/api.client";
import { lifeVisionItemSchema } from "@/shared/types/lifeVision";

export const lifeVisionService = {
  list: async (): Promise<ApiResponse<LifeVisionItem[]>> => {
    const { data, status } = await api.get("/api/life-vision/list");
    return {
      data: lifeVisionItemSchema.array().parse(data),
      status,
      success: status === 200,
    };
  },

  create: async (item: Partial<LifeVisionItem>): Promise<ApiResponse<LifeVisionItem>> => {
    const { data, status } = await api.post("/api/life-vision/create", item);
    return {
      data: lifeVisionItemSchema.parse(data),
      status,
      success: status === 201,
    };
  },
  
  // ... no isMock checks! The transport is already configured.
};
```

### 2.4 Realistic Delays & HTTP Errors in Mock

**`src/services/mock.adapter.ts`** delays already included (500ms default). Can configure per-endpoint:

```typescript
const delay = (ms: number = 500, shouldError = false) => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (shouldError) {
        reject(new Error("Simulated server error"));
      } else {
        resolve(null);
      }
    }, ms);
  });
};
```

**HTTP error simulation** in mock handlers:
```typescript
"life-vision/error": async (): Promise<AxiosResponse> => {
  await delay(500, true); // simulate 500 error
  return {
    data: { message: "Internal Server Error" },
    status: 500,
    statusText: "Internal Server Error",
    config: {},
    request: {},
  };
},
```

### 2.5 Zod Response Validation

Every mock/real response is validated against Zod schemas. Define schemas once:

**`shared/types/lifeVision.ts`**:
```typescript
import { z } from "zod";

export const lifeVisionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  targetDate: z.date(),
  progress: z.number().min(0).max(100),
  createdAt: z.date(),
});

export type LifeVisionItem = z.infer<typeof lifeVisionItemSchema>;

// Schema for list response
export const lifeVisionListSchema = lifeVisionItemSchema.array();

export type LifeVisionList = z.infer<typeof lifeVisionListSchema>;
```

**Service usage**:
```typescript
import { lifeVisionListSchema } from "@/shared/types/lifeVision";
import type { AxiosResponse } from "axios";

// In service:
const result = await api.get("/api/life-vision/list");
const validated = lifeVisionListSchema.safeParse(result.data);

if (!validated.success) {
  // Schema mismatch — log, fallback, or throw
  throw new Error("Invalid response shape");
}

return { data: validated.data, status: result.status, success: true };
```

### 2.6 Summary — Mock API Flow

1. **App init**: `isApiMock = process.env.NEXT_PUBLIC_MOCK_API === "true"` (once)
2. **api.client.ts**: If `isApiMock`, override axios methods with mockApi versions
3. **Feature services**: Call `api.get()/api.post()` — no env checks
4. **Mock adapter**: Returns `{ data, status, statusText }` with realistic delays (500ms)
5. **Zod validation**: Responses validated against shared schemas
6. **Error handling**: Interceptor normalizes errors to `{ message, code, status }`
7. **UI**: Never knows or cares — same interface, same data shape

---

## 3. TanStack Query for API/Server State

### Rationale

- **Zustand**: for client-side shared UI state (modals, toast stores, form state, UI preferences)
- **TanStack Query**: for API/server data (caching, loading, error, refetch, invalidation)
- **No duplication**: API data lives in TanStack Query cache; UI state lives in Zustand. They can coexist but serve different purposes.

### 3.1 Installation

Dependencies to add:
- `@tanstack/react-query` — core library
- `@tanquery/react-query` — React integration (included with core)
- Maybe `@tanstack/query-sync` if needed, but V1 will use client-side only

### 3.2 Query Client Setup

**`src/providers/QueryProvider.tsx`**:
```typescript
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 30 * 60 * 1000, // 30 minutes
      retry: 2, // retry failed requests up to 2 times
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

export const QueryProvider = ({ children }: { children: React.ReactNode }) => {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};
```

**`src/app/layout.tsx`** (or `src/app/providers/`):
Wrap the app in `QueryProvider`.

### 3.3 Feature Query Hooks

**`features/life-vision/hooks/useLifeVision.ts`**:
```typescript
import { useQuery } from "@tanstack/react-query";
import { lifeVisionListSchema, type LifeVisionItem } from "@/shared/types/lifeVision";
import api from "@/services/api.client";

export const useLifeVisionList = () => {
  return useQuery<LifeVisionItem[], Error>({
    queryKey: ["life-vision", "list"],
    queryFn: async () => {
      const result = await api.get("/api/life-vision/list");
      const parsed = lifeVisionListSchema.safeParse(result.data);
      if (!parsed.success) throw new Error("Invalid data");
      return parsed.data;
    },
    staleTime: 3 * 60 * 1000, // 3 min for life vision
    refetchOnWindowFocus: true,
  });
};
```

**Component usage**:
```tsx
import { useLifeVisionList } from "@/features/life-vision/hooks/useLifeVision";

const Dashboard = () => {
  const { data, isLoading, isError, error } = useLifeVisionList();

  if (isLoading) return <Skeleton />;
  if (isError) return <p>Error: {error?.message}</p>;

  return (
    <ul>
      {data.map((item) => (
        <li key={item.id}>{item.title}: {item.progress}%</li>
      ))}
    </ul>
  );
};
```

### 3.4 Mutations for Create/Update/Delete

**`features/life-vision/hooks/useLifeVisionMutations.ts`**:
```typescript
import { useMutation } from "@tanstack/react-query";
import { lifeVisionItemSchema } from "@/shared/types/lifeVision";
import api from "@/services/api.client";

export const useCreateLifeVision = () => {
  return useMutation({
    mutationFn: async (item: Partial<LifeVisionItem>) => {
      const result = await api.post("/api/life-vision/create", item);
      return lifeVisionItemSchema.parse(result.data);
    },
    onSuccess: (data) => {
      // Invalidate/refetch the list query
      queryClient.invalidateQueries(["life-vision", "list"]);
      // Show toast, etc.
    },
    onError: (error) => {
      // Handle error display
    },
  });
};
```

### 3.5 Zustand vs TanStack Query — Clear Boundaries

| Data Type | Store | Example |
|-----------|-------|---------|
| **API data (cached)** | TanStack Query | `useLifeVisionList`, `useTaskDetail(id)` |
| **Client UI state** | Zustand | `useModalOpen`, `useToast`, `useThemeToggle` |
| **Form state** | React Hook Form + Zod | `register`, `handleSubmit` |
| **App preferences** | Optional small Zustand store | `selectedTheme`, `sidebarWidth` |

**Key invariant**: API data is **never** stored in Zustand global store (except perhaps as UI-transformed state, not raw API data). TanQuery manages the cache; Zustand manages UI interactions.

### 3.6 Query Provider Integration

**`src/app/layout.tsx`** (or new `src/app/providers/`):
```typescript
import "./globals.css";
import { QueryProvider } from "@/providers/QueryProvider";
import { I18nRoot } from "@/providers/I18nRoot";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { Metadata } from "next";

export const metadata: Metadata = { title: "LifeOS", description: "Personal life-management app" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white dark:bg-gray-900">
        <ThemeProvider>
          <I18nRoot>
            <QueryProvider>
              {children}
            </QueryProvider>
          </I18nRoot>
        </ThemeProvider>
      </body>
    </html>
  );
}
```

Order: `ThemeProvider` → `I18nRoot` → `QueryProvider`. All three provide their state at the root.

---

## 4. Repository Safety

**Current state**:
- Branch: `fix/multaqaa-v1-security-stability`
- Also has `main` branch
- LifeOS is a submodule within a larger workspace
- Pre-existing changes in submodules (`../../mltqa/backend`, `../../mltqa/frontend`) are **unrelated** to LifeOS V1

**Safety rules (must preserve)**:
1. **Do NOT** run `git checkout`, `git reset`, `git clean` on the LifeOS directory
2. **Do NOT** switch branches within the LifeOS submodule
3. **Do NOT** modify files outside `src/` structure (except `package.json`, `next.config.ts`, `tsconfig.json` if configuration changes are approved)
4. **Only add new files** under `src/` — never modify existing source files beyond adding new architecture files
5. The pre-existing staged changes from submodules remain as-is; they do not affect LifeOS V1 development

**Verification**: After implementing, run `git status` within `lifeos/` to confirm no unexpected modifications to tracked files (only new untracked files under `src/`).

---

## 5. Final Implementation Sequence

### Overview: 5 Phases, 34 Verifiable Tasks

Each task produces a concrete deliverable that can be verified (`next build`, type checks, runtime tests).

### Phase 0 — Foundation & Configuration (Estimated: 1 week)

| # | Task | File(s) | Verification |
|---|------|---------|-------------|
| 0.1 | Add `next-intl` to `package.json` dependencies | `package.json` | `npm install` succeeds; `next-intl` types available |
| 0.2 | Configure next-intl in `next.config.js` | `next.config.js` | `next build` succeeds; locale routing works (`/en`, `/ar`) |
| 0.3 | Set `htmlAttributes` for `lang`/`dir` in next-intl config | `next.config.js` | `<html lang="en" dir="ltr">` and `<html ar="rtl" dir="rtl">` correct |
| 0.4 | Create `src/config/api.config.ts` with `isApiMock` | `src/config/api.config.ts` | `isApiMock` is `true`/`false` based on `NEXT_PUBLIC_MOCK_API` |
| 0.5 | Create `src/services/api.client.ts` with mock/real override | `src/services/api.client.ts` | `next build` passes; axios instance works both modes |
| 0.6 | Create `src/services/mock.adapter.ts` with delays & error simulation | `src/services/mock.adapter.ts` | Mock returns data after 500ms delay; error handler simulates 500 |
| 0.7 | Create Zod schemas for first feature (life-vision) | `shared/types/lifeVision.ts` | `zod` types export; schemas valid |
| 0.8 | Add `@tanstack/react-query` to dependencies | `package.json` | `npm install` succeeds; QueryClient created |
| 0.9 | Create `src/providers/QueryProvider.tsx` | `src/providers/QueryProvider.tsx` | Provider wraps children; `next build` passes |
| 0.10 | Add `QueryProvider` to `layout.tsx` root | `src/app/layout.tsx` | App renders with QueryProvider, I18nRoot, ThemeProvider |

**Phase 0 Deliverable**: Project can `next build` successfully. i18n routing works (locale prefixes). API client switches between mock/real. QueryProvider operational.

### Phase 1 — Shared Infrastructure (Estimated: 1 week)

| # | Task | File(s) | Verification |
|---|------|---------|-------------|
| 1.1 | Create `shared/types/enums.ts` — Status, Priority, Direction, Theme | `src/shared/types/enums.ts` | Types export; no errors in `next build` |
| 1.2 | Create `shared/types/api.ts` — ApiResponse, ApiError DTOs | `src/shared/types/api.ts` | Types used by API client and services |
| 1.3 | Create `shared/design/variables.css` — CSS variables for colors, typography, breakpoints | `src/shared/design/variables.css` | Tailwind classes reference vars; light/dark modes switch |
| 1.4 | Create `shared/design/typography.css` — Inter + Cairo font faces | `src/shared/design/typography.css` | Fonts load; `font-sans` = Inter, Arabic text = Cairo |
| 1.5 | Create `shared/hooks/useDebounce.ts` | `src/shared/hooks/useDebounce.ts` | Hook exports; type-checked |
| 1.6 | Create `shared/lib/utils.ts` — `cn` variant, `formatDate` | `src/shared/lib/utils.ts` | Re-exports; used by features |

**Phase 1 Deliverable**: Shared types, design tokens, utilities are in place. `next build` passes.

### Phase 2 — Feature Modules (Estimated: ~1 week each, 12 features)

For **each** of the 12 features (dashboard, life-vision, goals, planning, tasks, habits, finance, learning, career, health, reviews-analytics, services), repeat:

| # | Task | File(s) | Verification |
|---|------|---------|-------------|
| 2.x.1 | Create `features/<name>/types.ts` — Zod schema + TS types | `features/<name>/types.ts` | Schema validates mock/real data; `next build` passes |
| 2.x.2 | Create `features/<name>/service.ts` — Business logic, NO env checks | `features/<name>/service.ts` | Service exports `list/create/etc`; calls `api.get/post` only |
| 2.x.3 | Create `features/<name>/hooks/` — `use<Feature>List`, `use<Feature>Mutation` | `features/<name>/hooks/use*.ts` | React Query hooks work; data displays correctly |
| 2.x.4 | Create `features/<name>/components/` — Page component + UI composites | `features/<name>/components/` | Feature UI renders; shadcn/ui components used |
| 2.x.5 | Create `features/<name>/page.tsx` — Route with loading/error boundaries | `features/<name>/page.tsx` | `isLoading`, `isError`, `error` states handled |
| 2.x.6 | Register route in `app/(features)/<name>/page.tsx` with lazy loading | `app/(features)/<name>/page.tsx` | Code splitting; route appears in build |

**Phase 2 Highlight — Mock/Real Validation**: For each feature, verify both `NEXT_PUBLIC_MOCK_API=true` and `NEXT_PUBLIC_MOCK_API=false`:
- Data loads in both modes
- Same shape/structure
- Zod validation passes both ways
- Mock delay (500ms) observable in mock mode

### Phase 3 — Integration & Routing (Estimated: 1 week)

| # | Task | File(s) | Verification |
|---|------|---------|-------------|
| 3.1 | Implement `app/(features)/` route group with all 12 features | `src/app/(features)/` | `next build`; each feature route accessible |
| 3.2 | Add next-intl locale routing — `/en/...` and `/ar/...` | `next.config.js` i18n config | URLs: `/en/dashboard`, `/ar/dashboard` both work |
| 3.3 | LanguageSwitcher component — switch preserves current route | `src/components/language-switcher.tsx` | Clicking EN/AR updates URL path, keeps dashboard/page |
| 3.4 | Set HTML lang/dir via next-intl `htmlAttributes` | `next-config.js` config verified | `<html lang="ar" dir="rtl">` when Arabic selected |
| 3.5 | Test mock ↔ real API switch — confirm UI unchanged | `NEXT_PUBLIC_MOCK_API=true/false` | Feature UI identical in both modes |

**Phase 3 Deliverable**: All 12 features wired into App Router with lazy loading. next-intl routing active. Mock/Real API switch verified.

### Phase 4 — Beta Prep (Estimated: 1 week)

| # | Task | File(s) | Verification |
|---|------|---------|-------------|
| 4.1 | Add React Query DevTools to `_app` or panel | `src/components/query-devtools.tsx` | DevTools open; cache/query insights |
| 4.2 | Performance audit: TTI, FCP per feature (Lighthouse) | `next build` + Lighthouse | No significant regression vs V0 |
| 4.3 | Accessibility check: color contrast (vars), aria labels, keyboard nav | Manual + automated | Colors meet WCAG against CSS vars |
| 4.4 | Full `next build` + `next start` production verify | `next build && next start` | Production build succeeds; no errors |
| 4.5 | End-to-end critical flow: create goal → appear in list | Manual test | Data persists via TanQuery cache; UI updates |

**Phase 4 Deliverable**: App is production-buildable. Accessibility and performance within targets. E2E flows work.

---

## 6. Verification Criteria Checklist

### For Each Task, Verify:

- [ ] **TypeScript**: `npx tsc --noEmit` passes with no new errors
- [ ] **Tailwind build**: `next build` completes successfully
- [ ] **Runtime**: Feature runs in development (`next dev`) without console errors
- [ ] **Mock mode**: `NEXT_PUBLIC_MOCK_API=true next dev` — data loads with 500ms delay
- [ ] **Real mode**: `NEXT_PUBLIC_MOCK_API=false next dev` — data loads from axios endpoints (if mock server available, otherwise 404 expected but no crash)
- [ ] **i18n**: Switching between `/en/` and `/ar/` preserves route; HTML lang/dir update
- [ ] **TanQuery**: Queries cache, staleTime, refetch behaviors work as expected
- [ ] **Zustand**: No clashes with TanQuery; both can coexist at root provider level
- [ ] **shadcn/ui**: Components used from `components/ui/` without modification
- [ ] **Design tokens**: CSS variables in `variables.css` referenced by Tailwind classes
- [ ] **RTL**: Arabic locale renders with `dir="rtl"` and logical properties flip

### Final Verification — Full App

- [ ] `next build` — complete success
- [ ] `next start` — production mode works
- [ ] All 12 feature routes accessible (via navigation or direct URL)
- [ ] Language switch EN↔AR preserves current page
- [ ] Mock API toggle on/off does not break UI
- [ ] TanQuery cache invalidation works after mutations
- [ ] Zustand stores (if any) do not duplicate API data
- [ ] no `process.env.NEXT_PUBLIC_MOCK_API` checks inside feature service bodies (verified via code review)
- [ ] next-intl `htmlAttributes` sets `lang` and `dir` correctly for both locales

---

## 7. Required Dependency Changes

### Packages to Add (via `npm install`):

| Package | Version | Purpose |
|---------|---------|---------|
| `@tanstack/react-query` | ^5.0.0 | API state, caching, queries, mutations |
| `next-intl` | ^3.0.0 (or latest) | Next.js App Router i18n with locale routing |
| (optional) `@hookform/resolvers` | ^7.0.24 | Already installed — verify usage |

### Packages Already Installed (no change needed):

- `axios` — for API calls (already in mock.adapter and api.client)
- `zod` — for validation schemas
- `react-hook-form` — for form management
- `zustand` — for client UI state (reserved, not for API data)
- `i18next` + `react-i18next` — **being replaced by next-intl** in usage, packages can remain but i18n provider changes
- `tailwindcss` v4 — already installed
- `shadcn/ui` — already installed
- `framer-motion`, `recharts`, `date-fns`, `lucide-react`, `dnd-kit`, `sonner`, `clsx`, `tailwind-merge`, `class-variance-authority`, `cmdk` — all kept

### Peer Dependency Warnings to Monitor

- `next@16.5.3` + `react@19.3.1` — ensure `@tanstack/react-query` v5 is compatible with React 19 (should be; Query v5 supports React 16+)
- `next-themes@0.4.6` — verify it works alongside `next-intl` and `QueryProvider` at root; no conflicts expected
- `eslint@^9.39.5` + `eslint-config-next@16.5.3` — no new warnings expected from added files

**Do NOT install packages yet.** Wait for explicit implementation instruction.

---

## 8. Final Deliverable Summary

This task produces:

1. **Revised architecture** incorporating next-intl, refined mock API, TanStack Query, and all previous approved decisions
2. **Exact folder structure** with 5 phases and 34 verifiable tasks
3. **Required dependency additions**: `@tanstack/react-query`, `next-intl`
4. **Verification criteria** per task and for the full app

**All work is planning-only**. No files modified. No packages installed. Wait for next implementation instruction.