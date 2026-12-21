# LifeOS — Phase 0 Locale Fix Report

**Final Status: FIXED — LOCALE RUNTIME VERIFIED**

---

## 1. Confirmed Root Cause

The `/en` and `/ar` routes returned HTTP 500 with the error:
```
Error: No messages configured for locale "undefined". Supported locales: en, ar.
```

### Why `params.locale` was not the direct issue

The `src/app/[locale]/layout.tsx` correctly awaits `params` and extracts `locale`. However, the actual failure occurred in `src/i18n/request.ts`'s `getRequestConfig()` function, which is called by next-intl's internal config system — not directly by the layout.

### Call chain that caused the failure

1. `NextIntlClientProviderServer` (imported as `NextIntlClientProvider` from `next-intl`) receives `locale` from the layout prop.
2. When the `messages` prop is not provided, it calls `getMessages()` **without** a locale argument.
3. `getMessages()` → `getConfig(undefined)` → `getRequestConfig({ locale: undefined })`.
4. The original `getRequestConfig` required `locale: string` and threw when `locale` was `undefined` because `messages[undefined]` is `undefined`.
5. Our `getRequestConfig` also did not accept or use the `requestLocale` callback that next-intl provides (which reads the `x-next-intl-locale` header set by middleware).

### Additional issue found during fix

When destructuring `{ locale, requestLocale }` from the config object, `requestLocale` is a **getter** in next-intl's source:
```js
get requestLocale() { return t ? Promise.resolve(t) : o() }
```
Destructuring invokes the getter, so `requestLocale` becomes the resolved `Promise` value (not a function). Calling `await requestLocale()` then fails with `TypeError: b is not a function` because it tries to call a Promise as a function.

---

## 2. Exact Files Modified

| File | Change | Reason |
|------|--------|--------|
| `src/i18n/request.ts` | Rewrote `getRequestConfig` to handle `locale: undefined`, accept `requestLocale` callback, and fall back to default locale `"en"` | Fixes the CRITICAL locale resolution failure |

No other files were modified.

---

## 3. Explanation of the Fix

### Before (broken)

```ts
export default function getRequestConfig({
  locale,
}: {
  locale: string;
}) {
  const resolvedMessages = messages[locale as keyof typeof messages];
  if (!resolvedMessages) {
    throw new Error(`No messages configured for locale "${locale}". ...`);
  }
  return { locale, messages: resolvedMessages };
}
```

### After (fixed)

```ts
export default async function getRequestConfig({
  locale,
  requestLocale,
}: {
  locale?: string;
  requestLocale?: Promise<string | undefined> | string | undefined;
}) {
  // If a valid locale is provided, use it directly.
  if (locale && locale in messages) {
    return { locale, messages: messages[locale as keyof typeof messages] };
  }

  // Otherwise, detect the locale from the request (headers / cookies set by middleware).
  const detected = requestLocale ? await requestLocale : undefined;
  if (detected && detected in messages) {
    return { locale: detected, messages: messages[detected as keyof typeof messages] };
  }

  // Fall back to the configured default locale.
  return { locale: "en", messages: messages.en };
}
```

### Key design decisions

1. **`locale` is now optional** (`locale?: string`) — accepts `undefined` from next-intl's internal calls.
2. **`requestLocale` is awaited directly, not called** — since destructuring a getter yields the resolved Promise value, we `await requestLocale` (not `await requestLocale()`).
3. **Falls back to default locale `"en"`** — when no valid locale is provided or detected, uses the configured default.
4. **Does not silently convert Arabic to English** — if `locale` is `"ar"`, it's used directly. If `requestLocale` returns `"ar"`, it's used directly. Only when neither is available does it default to `"en"`.
5. **Async function** — `getRequestConfig` is now `async` to support `await requestLocale`.

---

## 4. Before/After HTTP Results

### Before the fix

| Request | Status | Error |
|---------|--------|-------|
| `/en` | 500 | `No messages configured for locale "undefined"` |
| `/ar` | 500 | `No messages configured for locale "undefined"` |
| `/` | 307 | Redirect to `/en` |
| `/xx` | 307 | Invalid locale handled |

### After the fix

| Request | Status | `lang` | `dir` | Content |
|---------|--------|--------|-------|---------|
| `/en` | 200 | `en` | `ltr` | "Welcome" |
| `/ar` | 200 | `ar` | `rtl` | Arabic Unicode |
| `/` | 307 | — | — | Redirect to `/en` |
| `/xx` | 307 | — | — | Redirect to `/en/xx` |

---

## 5. Rendered HTML Evidence

### `/en` (HTTP 200)

- `lang="en"`: **YES**
- `dir="ltr"`: **YES**
- Contains "Welcome": **YES**
- Contains Arabic: **NO** (correct — English page)

### `/ar` (HTTP 200)

- `lang="ar"`: **YES**
- `dir="rtl"`: **YES**
- Contains "Welcome": **NO** (correct — Arabic page)
- Contains Arabic Unicode (`\u0600-\u06FF`): **YES**

---

## 6. Regression Test Results

| Command | Result |
|---------|--------|
| `npx tsc --noEmit` | exit 0 — no TypeScript errors |
| `npx eslint .` | exit 0 — no ESLint errors |
| `npm run build` | exit 0 — production build succeeds, 3 static pages |
| `npm test` | exit 0 — 29 passed, 0 failed |

### Not affected by the fix

- Mock/Real API transport selection — unchanged
- Date/week logic — unchanged
- Theme provider configuration — unchanged
- Query provider configuration — unchanged
- Translation structures — unchanged

---

## 7. Remaining Unverified Browser Checks

**Browser automation was NOT available** in this environment (no Playwright, Puppeteer, Selenium, etc.). The following could not be verified at runtime:

- React hydration warnings/errors
- Theme flash on initial load
- Theme persistence after reload
- Client-side language switching
- Font rendering (Inter/Cairo)
- Client-side interactivity

These are browser-only behaviors that require browser automation to verify. The server-side rendering (lang/dir attributes, translation content) has been verified via actual HTTP requests.

---

## 8. Git Safety Comparison

| Check | Before | After | Status |
|-------|--------|-------|--------|
| Branch | `main` | `main` | ✅ Unchanged |
| Commits | None | None | ✅ No commits |
| Pushes | None | None | ✅ No pushes |
| Resets/cleans/stashes | None | None | ✅ None |
| Pre-existing changes | Preserved | Preserved | ✅ All intact |
| Unrelated files modified | None | None | ✅ None |
| Files modified in this fix | — | `src/i18n/request.ts` only | ✅ Targeted |

---

## 9. Final Status

**FIXED — LOCALE RUNTIME VERIFIED**

The `/en` and `/ar` routes now render successfully with HTTP 200, correct `lang` and `dir` attributes, and locale-appropriate content. The fix is minimal (single file: `src/i18n/request.ts`), preserves all existing architecture, and passes all regression checks (TypeScript, ESLint, build, and 29/29 tests).

Phase 0 is not yet approved as a whole — browser/runtime verification of hydration, theme, and other browser-only behaviors remains pending. This report confirms only that the CRITICAL locale resolution issue is resolved.
