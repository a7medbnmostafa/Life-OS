import { defineRouting } from "next-intl/routing";

/**
 * LifeOS locale routing configuration.
 *
 * Supported locales: English (en) and Arabic (ar).
 * Default locale: English (en).
 *
 * The middleware (middleware.ts) consumes this configuration to:
 * - Redirect "/" to the default locale ("/en").
 * - Rewrite "/:locale/*" routes to the corresponding [locale] App Router segments.
 * - Detect the locale from the dedicated cookie / accept-language header.
 * - Gracefully handle invalid/unsupported locale segments.
 */
export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
});
