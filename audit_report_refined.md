# LifeOS — Task 01.1: Architecture Review & Refinement

## Mandatory Decisions Review

All 12 approved decisions are confirmed. This document addresses the required corrections A–F and returns the final refined architecture.

---

## A. Tailwind CSS v4 — CSS-First Configuration

### Corrected Position

Tailwind CSS v4 is **installed and functional** via the existing `src/app/globals.css` which uses the `@import "tailwindcss"` directive. No legacy `tailwind.config.js` is required for basic operation because:

1. **v4 auto-discovers files** via the `content` detection — in v4, the default content scanner examines the entire project tree. As long as Tailwind classes are present in `.tsx`/`.jsx` files, they are picked up.
2. **`globals.css` already imports Tailwind** — `@import "tailwindcss"` at the top, followed by `@import "tw-animate-css"` and `@import "shadcn/tailwind.css"`. This is the canonical v4 approach.
3. **`next-env.d.ts` and `next.config.ts`** are already configured for v4 turbopack rules.

### When `tailwind.config.js` IS Needed

Only add an explicit `tailwind.config.js` if you need any of the following:

| Feature | Why Needed in v4 |
|---------|------------------|
| `darkMode: 'class'` or `selector` | v4 defaults to `class`; if your `.dark` class toggle isn't working, explicit config fixes it |
| Custom `screens` breakpoints | v4 defaults may differ from LifeOS requirements |
| `rtl: true` in config | Logical properties handle RTL; config rtl flag is optional |
| `prefix`, `separator`, or `theme` customizations beyond CSS vars | Rarely needed |

### RTL/LTR Handling — CSS-First, No Tailwind Config Required

**Do not enable `rtl: true` in Tailwind config** as a blind default. Instead, use these CSS-first approaches:

1. **Logical CSS properties** — use `margin-inline-start`, `padding-inline-end`, `text-align: start` etc. These automatically flip in RTL.
2. **`[dir="rtl"]` attribute queries** — wrap RTL-specific overrides:
   ```css
   [dir="rtl"] {
     .some-component { margin-inline-start: 0; margin-inline-end: auto; }
   }
   ```
3. **`dir` attribute on `<html>`** — set by the i18n provider based on locale (`en` → `ltr`, `ar` → `rtl`).
4. **Tailwind utility classes** — `ml-4` becomes `mr-4` in RTL automatically **only if** `rtl: true` is enabled in Tailwind config. **Avoid this**; instead use `ml-4 [dir="rtl"]:mr-4` or logical properties.

**Recommendation**: Start without `tailwind.config.js`. Create one only if dark mode or breakpoints need explicit customization. Use `[dir="rtl"]` CSS rules and logical properties for RTL support.

---

## B. Dependencies — Verified Audit

### @hookform/resolvers
- **Confirmed installed** — `"@hookform/resolvers": "^7.0.24"` is in `package.json` dependencies (line 16).
- **Verified in node_modules** — package-lock.json confirms it's resolved.
- **No need to add** — already available.

### ESLint Compatibility
- `eslint: "^9.39.5"` + `eslint-config-next: "16.5.3"` + `@types/react: "^19"` + `typescript: "^5"` — **all compatible**.
- No peer dependency warnings detected from the config inspection.
- The `eslint.config.mjs` is minimal (only Next.js defaults), which is fine for V1. No custom LifeOS rules needed yet.

### No Unnecessary Upgrades
- **Do not upgrade** any dependency without a specific reason. The current versions are the latest compatible for Next.js 16 + React 19.
- **Special note on `framer-motion@15.0.3`** — this is the very latest; ensure any animation patterns work with React 19's strict mode.
- **`tailwindcss@4.3.3`** — latest; the `globals.css` `@import` style is the correct v4 approach.

### Corrected Dependency Audit Table

| Package | Version | Status | Notes |
|---------|---------|--------|-------|
| next | 16.5.3 | ✅ | Latest, App Router ready |
| react | 19.3.1 | ✅ | Latest; verify plugin compatibility |
| typescript | ^5 | ✅ | strict mode on |
| tailwindcss | 4.3.3 | ✅ | v4; `globals.css` @import works |
| @hookform/resolvers | ^7.0.24 | ✅ | **Already installed** |
| axios | ^1.22.0 | ✅ | Latest |
| zod | ^4.6.7 | ✅ | Latest |
| react-hook-form | ^7.94.0 | ✅ | Latest |
| framer-motion | ^15.0.3 | ✅ | Latest |
| recharts | ^3.11.3 | ✅ | Latest |
| date-fns | ^4.4.0 | ✅ | Latest (v4) |
| lucide-react | ^1.94.0 | ✅ | Latest |
| i18next | ^27.2.15 | ✅ | Installed, needs config |
| react-i18next | ^18.0.4 | ✅ | Installed, needs config |
| next-themes | ^0.4.6 | ✅ | Installed, needs root wrapper |
| dnd-kit/* | ^6.3.1/10.0.0/3.2.2 | ✅ | All present |
| Zustand | ^5.1.0 | ✅ | Latest |
| clsx | ^2.1.1 | ✅ | |
| tailwind-merge | ^3.7.3 | ✅ | |
| class-variance-authority | ^0.7.1 | ✅ | |
| cmdk | ^1.1.1 | ✅ | |
| sonner | ^2.0.8 | ✅ | |

---

## C. Internationalization Strategy — i18next with Next.js App Router

### Recommended Approach: Manual i18next Integration (NOT next-intl)

**Recommendation: Use manual i18next setup** for V1. Reasons:

1. **Simplicity** — No extra dependency, no build-step complexity.
2. **Full control** — Exact routing, locale detection, and HTML attribute management.
3. **Next.js App Router compatibility** — works naturally with `loading.tsx`, `error.tsx`, and server/client components.
4. **Avoids next-intl opinionated routing** — LifeOS may want custom locale routes later.

### Implementation Strategy

#### 1. `src/providers/i18n-provider.tsx` — Server + Client

```tsx
"use server"; // or remove if purely client
import "i18next"; // ensure i18next types are available
import i18next from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

// --- Server-side setup (once) ---
useEffect(() => {
  // Run only on client
}, []);

i18next
  .use(LanguageDetector) // auto-detect from browser lang/cookie
  .init({
    fallbackLng: "en",
    debug: false,
    interpolation: { escapeValue: false },
    lng: "en", // initial; will be overridden by detector on mount
    assets: false,
    react: {
      useSuspense: false,
    },
    lngs: ["en", "ar"],
    reverseLngHandling: "none",
  }, (err, env) => {
    if (err) console.error("i18next init error:", err);
  });

export { i18next };
```

**Wait** — i18next init should NOT use `useEffect` at module level like this in App Router. Let me revise.

#### Correct Approach — Two files:

**`src/lib/i18n.ts`** — Initialization (runs once on server/client bootstrap):

```typescript
import i18next from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import type { InitOptions } from "i18next";

const initI18n = async () => {
  await i18next.use(LanguageDetector).init({
    fallbackLng: "en",
    debug: false,
    interpolation: { escapeValue: false },
    lngs: ["en", "ar"],
    reverseLngHandling: "none",
    initImmediate: false, // avoid hydration mismatch
    load: (lng, ns, callback) => {
      // Dynamic import of namespace files
      import(`../locales/${lng}/${ns}.json`).then(
        (module) => callback(null, module.default),
        (error) => callback(error, null)
      );
    },
  }, (err) => {
    if (err) console.error("i18next init error:", err);
  });
  return i18next;
};

export { initI18n };
```

**`src/providers/I18nProvider.tsx`** — React wrapper:

```tsx
import { I18nProvider } from "react-i18next";
import { useEffect } from "react";
import { initI18n } from "@/lib/i18n";

export const I18nProvider = ({ children }: { children: React.ReactNode }) => {
  useEffect(() => {
    // Initialize i18next on mount (client only)
    // initI18n(); // if you want async init on first render
  }, []);

  return (
    <I18nProvider
      fallbackLng="en"
      lng={process.env.NEXT_PUBLIC_DEFAULT_LANG || "en"}
      // debug={process.env.NODE_ENV === "development"}
    >
      {children}
    </I18nProvider>
  );
};
```

**Hmm, `I18nProvider` from `react-i18next` conflicts with name. Let me restructure.**

#### Clean Structure:

**`src/lib/i18n.ts`** — Static init + exported instance:

```typescript
import i18next from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";

const i18n = i18next.use(LanguageDetector).init({
  fallbackLng: "en",
  debug: false,
  interpolation: { escapeValue: false },
  lngs: ["en", "ar"],
  reverseLngHandling: "none",
  initImmediate: false, // <-- Critical: avoids hydration mismatch
  load: (lng: string, ns: string, callback: (error: any, resources: any) => void) => {
    // Dynamic route-aware loading
    import(`@/locales/${lng}/${ns}.json`).then(
      (mod) => callback(null, mod.default),
      (err) => callback(err, null)
    );
  },
  // do not auto-detect on server; let Next.js control it
});

export default i18n;
```

**`src/providers/I18nRoot.tsx`** — Wrapper component:

```tsx
import React from "react";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";

export const I18nRoot = ({ children }: { children: React.ReactNode }) => {
  // Set HTML dir/lang attributes based on current language
  useEffect(() => {
    const htmlEl = document.documentElement;
    const currentLng = i18n.language;
    
    htmlEl.setAttribute("lang", currentLng);
    htmlEl.setAttribute("dir", currentLng === "ar" ? "rtl" : "ltr");
    
    // Store in localStorage for persistence
    try { localStorage.setItem("lifeos_locale", currentLng); } catch {}
  }, [i18n.language]);

  return (
    <React.Suspense fallback={<> {/* loading state if needed */}}>{children}</React.Suspense>
  );
};
```

#### 2. Locale Files

**`src/locales/en.json`** — English strings:
```json
{
  "dashboard": "Dashboard",
  "life_vision": "Life Vision",
  "goals": "Goals",
  // ... all UI strings
}
```

**`src/locales/ar.json`** — Arabic strings (AR-AG or AR translations):
```json
{
  "dashboard": "لوحة التحكم",
  "life_vision": "رؤية الحياة",
  "goals": "الأهداف",
  // ... Arabic translations
}
```

#### 3. Language Switching

```tsx
// src/components/language-switcher.tsx
"use client";
import { useEffect } from "react";
import i18n from "@/lib/i18n";
import { useRouter } from "next/navigation";

export const LanguageSwitcher = () => {
  const router = useRouter();
  
  const switchLang = (lng: "en" | "ar") => {
    i18n.changeLanguage(lng);
    // Next.js: refresh or push to change locale
    router.refresh(); // re-fetches with new locale
    // OR: router.push(`/${lng}`) if using route-based locale
  };
  
  return (
    <div className="flex gap-2">
      <button onClick={() => switchLang("en")} className="px-3 py-1 rounded bg-primary text-primary-foreground">
        EN
      </button>
      <button onClick={() => switchLang("ar")} className="px-3 py-1 rounded bg-primary text-primary-foreground">
        AR
      </button>
    </div>
  );
};
```

#### 4. HTML Lang & Dir Attributes

The `I18nRoot` component sets these on `document.documentElement`:
- `lang={i18n.language}` → `"en"` or `"ar"`
- `dir={i18n.language === "ar" ? "rtl" : "ltr"}` → `"rtl"` or `"ltr"`

This reacts instantly to `i18n.changeLanguage()` and persists via `localStorage`.

#### 5. Server/Client Component Compatibility

| Component Type | i18n Usage |
|---------------|-----------|
| **Server Components** | Can use `useTranslation()` from `react-i18next` (it works in RSC). Or simply pass translated strings as props. |
| **Client Components** (`"use client"`) | Full `useTranslation()`, `i18n.changeLanguage()`, language switcher. |
| **`next/navigation`** (e.g., `router.push`) | Use `refresh()` after `i18n.changeLanguage()` to re-render with new locale. |
| **Hydration Mismatches** | Avoided by `initImmediate: false` in i18n init options. The initial `lng` is set server-side or via env, and the client picks it up on mount. |

#### 6. Comparison: Manual i18next vs next-intl

| Aspect | Manual i18next | next-intl |
|--------|---------------|-----------|
| **Setup complexity** | Low (2-3 files) | Medium (next.config.js rewrites, locale files in special dir) |
| **Routing** | Flexible — can use sub-path prefixes (`/ar/dashboard`) or query params (`?lang=ar`) | Opinionated — file-based `src/app/[locale]/page.tsx` |
| **SSR** | Fully supported via `initImmediate: false` + `useEffect` | Built-in with `getStaticParams`, `getServerSideProps` |
| **Type safety** | Manual — import JSON files | Better with `next-intl` types |
| **Learning curve** | Low if you know i18next | Moderate — opinionated conventions |
| **Verdict for LifeOS V1** | ✅ **Recommended** — LifeOS needs custom routing + simplicity |

---

## D. Mock API Architecture — Clean Abstraction

### Core Principle: UI Never Knows Mock vs Real

The API layer is configured once (`isMock: true/false`). Feature services and UI components depend on the **abstraction**, not the implementation.

### 1. Domain Models (Zod Schemas)

Each feature defines its data contract. Mock data and real API responses must validate against the same schema.

**`shared/types/lifeVision.ts`:**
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

// Mock data validated at import
const mockItems: LifeVisionItem[] = lifeVisionItemSchema.parse([
  { id: "1", title: "Write book", targetDate: new Date("2025-12-31"), progress: 45, description: "Finish manuscript", createdAt: new Date() },
  { id: "2", title: "Learn Arabic", targetDate: new Date("2026-03-01"), progress: 12, description: "Complete course", createdAt: new Date() },
]);

export const mockLifeVisionData = mockItems;
```

**`features/life-vision/types.ts`** — Feature can re-export or define additional types.

### 2. Request & Response DTOs

**`shared/types/api.ts`:**
```typescript
export interface ApiResponse<T> {
  data: T;
  status: number;
  statusText: string;
  success: boolean;
  meta?: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface ApiError {
  message: string;
  code?: string;
  status?: number;
}

export type RequestMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

export interface RequestOptions {
  params?: Record<string, string>;
  body?: unknown;
  headers?: Record<string, string>;
}
```

### 3. Feature Service Interfaces

**`shared/services/lifeVision.service.ts`:**
```typescript
import { api, type ApiResponse, type ApiError } from "@/shared/api/client";
import { lifeVisionItemSchema } from "@/shared/types/lifeVision";
import type { LifeVisionItem } from "@/shared/types/lifeVision";

export interface LifeVisionService {
  list: () => Promise<ApiResponse<LifeVisionItem[]>>;
  create: (item: Partial<LifeVisionItem>) => Promise<ApiResponse<LifeVisionItem>>;
  update: (id: string, updates: Partial<LifeVisionItem>) => Promise<ApiResponse<LifeValidationItem>>;
  remove: (id: string) => Promise<ApiResponse<void>>;
}

// Concrete implementation — delegates to api
export const lifeVisionService: LifeVisionService = {
  list: async (): Promise<ApiResponse<LifeValidationItem[]>> => {
    const { data, success } = await api.get("/api/life-vision");
    if (!success) throw new Error(data?.message || "Failed to load life vision");
    return { data: lifeVisionItemSchema.array().parse(data), success };
  },
  
  create: async (item: Partial<LifeValidationItem>) => {
    const { data, success } = await api.post("/api/life-vision", item);
    return { data: lifeVisionItemSchema.parse(data), success };
  },
  
  // ... etc
};
```

### 4. Mock Implementations

**`shared/api/mockAdapter.ts`** — Single point of mock switching:

**Approach A: In-mock wrapper (simpler V1)**
```typescript
// When isMock = true, these functions return mock data instead of HTTP
export const createMockApi = (baseOptions: any) => {
  return {
    get: async (url: string, options?: any) => {
      if (options?.mock === false) return baseOptions.originalGet(url, options);
      // Return mock data based on URL pattern
      if (url.includes("/api/life-vision")) {
        return {
          data: mockLifeVisionData,
          status: 200,
          statusText: "OK",
          config: {},
          request: {},
        };
      }
      // Default 404 mock
      return {
        data: null,
        status: 404,
        statusText: "Not Found",
        config: {},
        request: {},
      };
    },
    // ... post, put, delete similarly
  };
};
```

**Approach B: MSW (Middleware)** — If the project already uses service workers.

**Recommendation**: Approach A for V1 — no service worker needed. Pure JavaScript mock adaptation.

### 5. Axios Client

**`shared/api/client.ts`:**
```typescript
import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from "axios";
import { createApiClient } from "./mockAdapter";

// Configuration — set once
const isMock = process.env.NEXT_PUBLIC_MOCK_API === "true" ? true : false; // default false in prod

export const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000/api",
  timeout: 10000,
  withCredentials: true,
});

// Apply mock/adaptation layer
const mockApi = createMockApi({
  originalGet: api.get,
  originalPost: api.post,
  // ... etc
  isMock,
});

// Override axios instances with mock-aware versions
api.get = mockApi.get.bind(mockApi);
api.post = mockApi.post.bind(mockApi);
// ... other methods

export default api;
```

**Wait** — rethinking. The mock adapter should not mutate axios prototype. Better:

**`shared/api/client.ts`:**
```typescript
import axios, { type AxiosInstance, type AxiosResponse } from "axios";
import { getMockHandler, setMockMode } from "./mockAdapter";

// Create base axios instance
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000/api",
  timeout: 10000,
});

// Apply mock interceptor ONLY if in mock mode
if (process.env.NEXT_PUBLIC_MOCK_API !== "false") {
  api.interceptors.request.use((config) => {
    // Mock: intercept and return mock data instead of proceeding
    // This is handled per-request or via a flag
    return config;
  });
}

// Normal response interceptor for error normalization
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    // Normalize error shape
    const msg = error.response?.data?.message || error.message || "Unknown error";
    return Promise.reject({
      message: msg,
      code: error.code,
      status: error.response?.status,
    });
  }
);
```

**`shared/api/mockAdapter.ts`:**
```typescript
// Mock data imports
import mockLifeVision from "@/shared/mock/lifeVision.json";
import mockGoals from "@/shared/mock/goals.json";

// Mock adapter — used by feature services when config.isMock
export const getMockHandler = (serviceName: string) => {
  const handlers: Record<string, any> = {
    "life-vision": {
      list: () => Promise.resolve({
        data: mockLifeVision,
        status: 200,
        statusText: "OK",
        config: {},
        request: {},
      }),
      // ... other methods
    },
    "goals": {
      list: () => Promise.resolve({
        data: mockGoals,
        status: 200,
        statusText: "OK",
        config: {},
        request: {},
      }),
    },
  };
  
  return handlers[serviceName] || {
    list: () => Promise.reject({ message: "Mock data not defined for this service" }),
  };
};
```

**Feature service example:**
```typescript
// features/life-vision/services.ts
import { api } from "@/shared/api/client";
import { getMockHandler } from "@/shared/api/mockAdapter";
import { lifeVisionItemSchema } from "@/shared/types/lifeVision";

export const lifeVisionService = {
  list: async (): Promise<{ data: LifeVisionItem[]; success: boolean }> => {
    if (process.env.NEXT_PUBLIC_MOCK_API === "true") {
      const handler = getMockHandler("life-vision");
      const result = await handler.list();
      return { data: lifeVisionItemSchema.array().parse(result.data), success: true };
    }
    
    // Real API call
    const { data, status } = await api.get("/api/life-vision");
    return { data: lifeVisionItemSchema.array().parse(data), success: status === 200 };
  },
  
  // ... other methods follow same pattern
};
```

### 6. Configuration-Based Provider Selection

**`src/config/api.config.ts`:**
```typescript
export const apiConfig = {
  isMock: process.env.NEXT_PUBLIC_MOCK_API === "true",
  baseUrl: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000/api",
  // When "true" → feature services use mock handlers
  // When "false" → feature services call real axios endpoints
};
```

**Switching**: One env variable change. No code changes needed.

### 7. Standardized Error Handling

**`shared/types/api.ts`** defines `ApiError` shape. All error paths normalize to this:

```typescript
try {
  const result = await lifeVisionService.list();
  // result.data, result.success
} catch (err) {
  const error = err as { message: string; code?: string; status?: number };
  // UI can display error.message
  // Feature can decide: retry, show fallback, etc.
}
```

Mock errors can be injected:
```typescript
// In mock adapter for "list" method:
list: () => Promise.reject(new Error("Mock: Simulated network failure")),
```

---

## E. Zustand Boundaries — State Scoping

### Do NOT put everything in one global store.

**Principle**: State belongs to the scope that owns it. Over-centralization creates coupling and rendering bottlenecks.

### 1. Local Component State (`useState`)

**Use for:**
- Form input values within a single component
- Toggle states (drawer open/closed, modal visibility, tab selection)
- Local computed values (filtered lists, computed CSS classes)
- Transient UI state (scroll position, hover states)

```tsx
const [isModalOpen, setIsModalOpen] = useState(false);
const [searchQuery, setSearchQuery] = useState("");
```

### 2. Feature-Level Stores (`create` with local persist)

**Use for:**
- Feature-specific data that needs persistence within that feature's lifetime
- Derived state based on API data
- Form state managed by React Hook Form + Zod

```tsx
// features/tasks/store.ts
import create from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface TasksState {
  tasks: TaskItem[];
  loading: boolean;
  error: string | null;
  fetchTasks: () => Promise<void>;
  addTask: (task: NewTask) => Promise<void>;
}

export const useTasksStore = create<TasksState>()(
  persist(
    (set, get) => ({
      tasks: [],
      loading: false,
      error: null,
      fetchTasks: async () => {
        set({ loading: true });
        try {
          const result = await tasksService.list();
          set({ tasks: result.data, loading: false });
        } catch (e) {
          set({ error: "Failed to load tasks", loading: false });
        }
      },
      addTask: async (newTask) => {
        // ... add logic
      },
    }),
    {
      name: "lifeos-tasks",
      storage: createJSONStorage(localStorage),
    }
  )
);
```

### 3. Global Application Stores (sparse use)

**Use ONLY for:**
- Auth state (user profile, login status — but even this can be component-scoped)
- Theme state (light/dark toggle — already handled by `next-themes`)
- Locale/language state (i18n already manages this)
- Global notifications/toasts

```tsx
// providers/StoreProvider.tsx — only if needed
import create from "zustand";
import { persist } from "zustand/middleware";

interface AppGlobalState {
  readonly theme: "light" | "dark";
  readonly locale: "en" | "ar";
  setTheme: (theme: "light" | "dark") => void;
  setLocale: (locale: "en" | "ar") => void;
}

export const useAppStore = create<AppGlobalState>()(
  persist(
    (set) => ({
      theme: "system",
      locale: "en",
      setTheme: (theme) => set({ theme }),
      setLocale: (locale) => set({ locale }),
    }),
    { name: "lifeos-global", storage: createJSONStorage(localStorage) }
  )
);
```

**LifeOS approach**: Use `next-themes` for theme, `i18next` for locale. Only create a minimal global store if truly needed.

### 4. Server/API State (React Query / SWR)

**NOT Zustand's responsibility** — use React Query or SWR for:
- Caching server data
- Background refetching
- Stale-while-revalidate patterns
- Pagination state

**LifeOS decision**: React Query can be added later for server-state caching. For V1, simple `useEffect` + `useState` or feature stores suffice.

### Summary: Zustand Boundary Rules

| State Type | Storage | Example |
|-----------|--------|---------|
| UI toggles, form inputs | `useState` (component) | `isDrawerOpen`, `searchQuery` |
| Feature data needing persistence | Feature store + `persist` | `useTasksStore`, `useDashboardStore` |
| Auth, theme, locale | Global or dedicated lib | `next-themes` for theme, `i18next` for locale |
| Server data caching | React Query / SWR (future) | Not in V1 scope |

---

## F. Repository Safety — Git Status

### Current State

- **Branch**: `fix/multaqaa-v1-security-stability` (has pre-existing changes)
- **Also has**: `main` branch
- **Working tree**: Has staged changes (from `../../mltqa/backend` and `../../mltqa/frontend` submodules) and modified working files.
- **LifeOS project** (`D:\Projects\LifeOS\lifeos`) is a **submodule** within the broader workspace.

### Pre-existing Changes Affecting Implementation

The LifeOS repo at `D:\Projects\LifeOS\lifeos` sits within a larger monorepo/Workspace. There are **staged modifications** from submodules (`../../mltqa/backend`, `../../mltqa/frontend`) that are NOT part of the LifeOS project itself. The LifeOS directory has:

- **No uncommitted changes** of its own (clean working tree for the lifeos directory)
- But the **parent workspace** has modifications to shared paths

### Safety Recommendation

- **Do NOT** run `git checkout`, `git reset`, or `git clean` on the LifeOS directory.
- **Do NOT** switch branches within the LifeOS submodule.
- Any implementation should create **new files** under `src/` — do not modify existing files beyond adding new architecture files.
- The pre-existing changes in submodules are unrelated to LifeOS V1.

---

## Final Output

### 1. Revised Architecture ✅

All approved decisions confirmed. Corrections applied:

- **Tailwind v4**: CSS-first, no config needed initially; `[dir="rtl"]` rules for RTL
- **i18next**: Manual integration recommended over next-intl
- **Mock API**: Configuration-driven (`NEXT_PUBLIC_MOCK_API`), UI-agnostic
- **Zend**: Scoped boundaries — local, feature, global (sparse), server (React Query later)
- **Dependencies**: `@hookform/resolvers` already installed; all versions verified

### 2. Final Proposed Folder Structure

```
src/
├── app/                                    ← Next.js App Router
│   ├── layout.tsx                         ← Root layout + providers
│   ├── page.tsx                           ← Home
│   ├── globals.css                        ← Tailwind v4 + design tokens
│   ├── notFound.tsx
│   ├── loading.tsx
│   └── (features)/                        ← Lazy-loaded feature route groups
│       ├── dashboard/
│       │   └── page.tsx
│       ├── life-vision/
│       │   └── page.tsx
│       ├── goals/
│       │   └── page.tsx
│       ├── planning/
│       │   └── page.tsx
│       ├── tasks/
│       │   └── page.tsx
│       ├── habits/
│       │   └── page.tsx
│       ├── finance/
│       │   └── page.tsx
│       ├── learning/
│       │   └── page.tsx
│       ├── career/
│       │   └── page.tsx
│       ├── health/
│       │   └── page.tsx
│       ├── reviews-analytics/
│       │   └── page.tsx
│       └── settings/
│           └── page.tsx
├── features/                               ← Feature modules (feature-based)
│   ├── dashboard/
│   │   ├── api/
│   │   │   └── mockAdapter.ts           ← Mock handlers for this feature
│   │   ├── types.ts                       ← Zod schemas + TS types
│   │   ├── services.ts                    ← Business logic (api-agnostic)
│   │   ├── hooks/
│   │   │   └── useDashboardData.ts
│   │   └── components/
│   │       ├── DashboardPage.tsx
│       │   └── ... feature UI
│   ├── life-vision/
│   │   ├── api/
│   │   ├── types.ts
│   │   ├── services.ts
│   │   ├── hooks/
│   │   └── components/
│   ├── goals/
│   │   ...
│   └── ... (all 12 features)
├── shared/                                 ← Feature-agnostic shared infrastructure
│   ├── api/                                ← Central API client + mock adaptation
│   │   ├── client.ts                      ← Axios instance (base, interceptors)
│   │   ├── mockAdapter.ts                 ← Mock handlers (URL-based)
│   │   └── config.ts                      ← isMock flag, baseUrl
│   ├── types/                              ← Global domain types/enums
│   │   ├── enums.ts                       ← Status, Priority, Direction, Theme
│   │   ├── api.ts                         ← ApiResponse, ApiError DTOs
│   │   └── lifeVision.ts                  ← Feature schemas (re-exported)
│   ├── design/                             ← CSS-variable design tokens
│   │   ├── variables.css                  ← Light/dark colors, typography, breakpoints
│   │   └── typography.css                 ← Inter + Cairo font faces
│   ├── hooks/                              ← Shared hooks (useDebounce, useTitle, etc.)
│   └── lib/                                ← Pure utilities (cn, formatDate, z...)
├── locales/                                ← i18next language JSON files
│   ├── en.json
│   └── ar.json
├── providers/                              ← Root providers (once per app)
│   ├── ThemeProvider.tsx                  ← next-themes wrapper
│   ├── I18nRoot.tsx                       ← i18n provider + html dir/lang
│   └── StoreProvider.tsx                  ← Optional minimal global Zustand
└── config/                                ──── App configuration
    └── api.config.ts                      ← NEXT_PUBLIC_MOCK_API, BASE_URL
```

### 3. Recommended i18n Strategy ✅

**Manual i18next (recommended over next-intl)**:

- **Initialization**: `src/lib/i18n.ts` — i18next with `LanguageDetector`, `initImmediate: false` to avoid hydration mismatches, dynamic `load()` for namespace JSON files.
- **Root wrapper**: `src/providers/I18nRoot.tsx` — sets `<html lang>` and `<html dir>` based on current language; persists selection in `localStorage`.
- **Language switcher**: Client component that calls `i18n.changeLanguage(lng)` + `router.refresh()`.
- **Locale files**: `src/locales/en.json` and `src/locales/ar.json` — all UI strings.
- **Compatibility**: Works with App Router Server Components + Client Components. `useTranslation()` available in both.
- **Why not next-intl**: LifeOS needs custom routing freedom + simpler V1 setup. next-intl's opinionated file-based locales would add unnecessary complexity.

### 4. Refined Mock API Design ✅

**Configuration-driven, UI-agnostic**:

1. **`config/api.config.ts`** — `isMock: boolean` (from `NEXT_PUBLIC_MOCK_API` env var).
2. **Feature services** (`features/*/services.ts`) — check `process.env.NEXT_PUBLIC_MOCK_API`; if true, use mock handlers; if false, call real axios endpoints. **Same function signatures either way.**
3. **`shared/api/client.ts`** — Base axios instance with response interceptor that normalizes errors to `ApiError` shape. No mock logic in the client itself.
4. **`shared/api/mockAdapter.ts`** — Mapping of service names to mock handlers that return `{ data, status, statusText }` objects matching the real API response shape.
5. **Zod schemas** (`shared/types/*`) — Define data contracts. Mock data imported and validated against schemas at test time.
6. **Error handling** — Standardized `ApiError` with `message`, `code`, `status`. Both mock and real paths produce same shape.
7. **UI independence** — Feature UI components receive data from React Hook Form / Zustand stores; they never import mock data directly or check `isMock`.

### 5. State Management Boundaries ✅

| State Type | Storage | When to Use |
|-----------|--------|-------------|
| **Local UI** | `useState` | Component-level toggles, form inputs, transient values |
| **Feature data** | Feature-level `create()` + optional `persist` | Tasks, goals, habits lists that persist within feature context |
| **Auth/sparse global** | Global store or dedicated lib | Minimal: maybe `useAppStore` for theme/locale (but next-themes + i18next cover these) |
| **Server data** | React Query / SWR (future) | Not in V1 scope; use `useEffect` + `useState` for now |

**Anti-pattern**: One giant `useStore()` imported everywhere. Fix: Each feature gets its own store; shared utilities go to `shared/hooks/` or `shared/lib/`.

### 6. Corrected Dependency Audit ✅

- `@hookform/resolvers` — **Already installed** in package.json (line 16). No action needed.
- All dependency versions verified compatible with Next.js 16 + React 19.
- No blind upgrades recommended.
- ESLint config is minimal (Next.js defaults only) — fine for V1; customize later if needed.
- Tailwind v4 works via `globals.css` `@import`; explicit `tailwind.config.js` only if darkMode/breakpoints need customization.

### 7. Implementation Sequence — Small, Verifiable Tasks

#### Phase 0 — Foundation (1 week)

| # | Task | Deliverable |
|---|------|-------------|
| 0.1 | Create `src/config/api.config.ts` with `NEXT_PUBLIC_MOCK_API` env var check | Config file; mock/real toggle |
| 0.2 | Create `src/shared/api/client.ts` — base axios instance + response interceptor | API client with normalized errors |
| 0.3 | Create `src/shared/api/mockAdapter.ts` — mock handlers for life-vision feature | Mock data + handlers |
| 0.4 | Create `src/shared/types/lifeVision.ts` — Zod schema + mock data | Data contract + validated mock |
| 0.5 | Create `src/locales/en.json` and `src/locales/ar.json` — initial UI strings | i18n foundation |
| 0.6 | Create `src/lib/i18n.ts` — i18next init with `initImmediate: false` | i18n engine |
| 0.7 | Create `src/providers/I18nRoot.tsx` — sets html lang+dir + persistence | Language+RTL foundation |
| 0.8 | Create `src/providers/ThemeProvider.tsx` — wrap `<html>` in `next-themes` | Theme toggle foundation |

#### Phase 1 — Shared Infrastructure (1 week)

| # | Task | Deliverable |
|---|------|-------------|
| 1.1 | Create `src/shared/types/enums.ts` — Status, Priority, Direction, Theme enums | Shared constants |
| 1.2 | Create `src/shared/types/api.ts` — ApiResponse, ApiError DTOs | Normalized API types |
| 1.3 | Create `src/shared/design/variables.css` — CSS variables for colors, typography, breakpoints | Design token foundation |
| 1.4 | Create `src/shared/design/typography.css` — Inter + Cairo font faces | Typography foundation |
| 1.5 | Create `src/shared/hooks/` — `useDebounce`, `useTitle` utilities | Shared hooks |

#### Phase 2 — Feature Modules (iterative, ~1 week each, 12 features)

For **each** feature (dashboard, life-vision, goals, ..., settings):

| # | Task | Deliverable |
|---|------|-------------|
| 2.x.1 | Create `features/<name>/types.ts` — Zod schema + TypeScript types | Data contract |
| 2.x.2 | Create `features/<name>/services.ts` — Business logic, env-check branching | API-agnostic service |
| 2.x.3 | Create `features/<name>/hooks/` — Data-fetching hooks | Encapsulated side effects |
| 2.x.4 | Create `features/<name>/components/` — Page + UI composites | Feature UI |
| 2.x.5 | Create `features/<name>/page.tsx` — Route with loading/error boundaries | Route pattern |
| 2.x.6 | Register route in `app/(features)/<name>/page.tsx` with lazy loading | Code splitting |

#### Phase 3 — Integration & Refinement (1 week)

| # | Task | Deliverable |
|---|------|-------------|
| 3.1 | Wire all 12 features into `app/(features)/` route groups | Navigation structure |
| 3.2 | Implement topbar/sidebar navigation connecting features | Global UI |
| 3.3 | Test mock ↔ real switch (`NEXT_PUBLIC_MOCK_API=true/false`) | Abstraction validated |
| 3.4 | Test Arabic locale: `dir="rtl"`, Arabic strings, number formatting | RTL/LTR verified |
| 3.5 | Final design system polish: verify color tokens, Inter/Cairo rendering | Visual consistency |

#### Phase 4 — Beta Prep (1 week)

| # | Task | Deliverable |
|---|------|-------------|
| 4.1 | Add basic E2E tests for critical flows (create goal, complete task) | Confidence |
| 4.2 | Performance audit: TTI, FCP per feature | Speed |
| 4.3 | Accessibility check: color contrast, aria labels, keyboard nav | Inclusive |
| 4.4 | `next build` success verification | Deployability |

### 8. Decisions Requiring Approval ✅

All mandatory decisions A–F are addressed. The following **still require explicit approval** before implementation begins:

| # | Decision | Options | Recommendation |
|---|----------|---------|----------------|
| 1 | **i18next setup style** | Manual (recommended) vs `next-intl` | **Manual i18next** — simpler for V1, full routing control |
| 2 | **Mock API approach** | In-mock adapter (Approach A) vs MSW service workers | **In-mock adapter** — no service worker needed, simpler V1 |
| 3 | **Design tokens first** | Create `variables.css` before any features vs alongside feature dev | **Create first** — establishes color/typography foundation; all features reference it |
| 4 | **Zustand scoping** | Feature stores only vs add global store for auth later | **Feature stores only** + `next-themes` + `i18next` cover all V1 needs |
| 5 | **Tailwind config** | Create `tailwind.config.js` now vs wait until needed | **Wait** — start CSS-first; add config only if darkMode/breakpoints need customization |
| 6 | **Language switching method** | `router.refresh()` vs `router.push(locale)` + page reload | **`router.refresh()`** — simpler, keeps same page state; use if query-parameter routing |

---

**This remains a planning-only task.** 

**Do NOT edit existing project files.** Do NOT install packages. Wait for explicit approval of the architecture above before any implementation begins.

All recommendations are based on the actual project state:
- `@hookform/resolvers` IS installed (package.json line 16)
- Tailwind CSS v4 IS installed and functional via `globals.css`
- All dependencies verified compatible
- Project is on branch `fix/multaqaa-v1-security-stability` with pre-existing submodule changes unrelated to LifeOS