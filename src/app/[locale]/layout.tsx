import "../globals.css";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { QueryProvider } from "@/providers/QueryProvider";
import { inter } from "@/app/fonts/inter";
import { cairo } from "@/app/fonts/cairo";

export const metadata: Metadata = {
  title: "LifeOS",
  description: "Personal life-management application",
};

/**
 * Locale layout — renders once per locale segment (/en, /ar).
 *
 * Responsibilities:
 * - Server-rendered <html lang> and <html dir> from the route locale
 *   (no client-side DOM mutation, no hydration mismatches).
 * - Register the Inter (Latin) and Cairo (Arabic) font CSS variables on the
 *   <html> element so the dir-dependent font rules in globals.css apply.
 * - Mount the shared providers: TanStack Query, theme, next-intl client.
 *
 * next-intl: NextIntlClientProvider (server variant) reads the per-locale
 * messages from the request config and provides them (plus the locale) to the
 * client tree, so useLocale() / useTranslations() resolve correctly without
 * any client-side locale detection.
 *
 * Note: In Next.js 15+ Server Components, `params` is a promise and must be
 * awaited before its `locale` segment can be used.
 */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={`${inter.className} ${cairo.className} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <QueryProvider>
          <ThemeProvider>
            <NextIntlClientProvider locale={locale}>
              {children}
            </NextIntlClientProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
