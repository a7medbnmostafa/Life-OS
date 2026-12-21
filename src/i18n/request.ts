/**
 * next-intl request configuration module.
 *
 * next-intl reads this module at runtime to resolve the per-request config:
 *   - locales / defaultLocale
 *   - messages for the resolved locale
 *
 * Messages are loaded from src/locales/[locale].json. This keeps translation
 * files collocated with the rest of the locale infrastructure and lets
 * getTranslations() / useTranslations() resolve strings server- and
 * client-side.
 */
import enMessages from "@/locales/en.json";
import arMessages from "@/locales/ar.json";

const messages = {
  en: enMessages,
  ar: arMessages,
} as const;

export default async function getRequestConfig({
  locale,
  requestLocale,
}: {
  locale?: string;
  requestLocale?: Promise<string | undefined> | string | undefined;
}) {
  // If a valid locale is provided, use it directly.
  if (locale && locale in messages) {
    return {
      locale,
      messages: messages[locale as keyof typeof messages],
    };
  }

  // Otherwise, detect the locale from the request (headers / cookies set by middleware).
  // `requestLocale` is a getter provided by next-intl; destructuring invokes it and
  // yields the resolved Promise value (not a function), so we `await` it directly.
  const detected = requestLocale ? await requestLocale : undefined;
  if (detected && detected in messages) {
    return {
      locale: detected,
      messages: messages[detected as keyof typeof messages],
    };
  }

  // Fall back to the configured default locale.
  return {
    locale: "en",
    messages: messages.en,
  };
}
