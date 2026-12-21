/**
 * next-intl configuration for LifeOS.
 * Defines supported locales, default locale, and HTML attributes.
 * Uses generic typing to avoid dependency on next-intl's internal types.
 */
type NextIntlConfig = {
  locales: string[];
  defaultLocale: string;
  htmlAttributes?: {
    lang: (locale: string) => string;
    dir: (locale: string) => string;
  };
};

export default {
  locales: ["en", "ar"],
  defaultLocale: "en",
  htmlAttributes: {
    lang: (locale: string) => locale,
    dir: (locale: string) => (locale === "ar" ? "rtl" : "ltr"),
  },
} as NextIntlConfig;