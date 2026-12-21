import type { Metadata } from "next";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { I18nRoot } from "@/providers/I18nRoot";
import { QueryProvider } from "@/providers/QueryProvider";

export const metadata: Metadata = {
  title: "LifeOS",
  description: "Personal life-management application",
};

export default function LocaleLayout({
  children,
  locale,
}: {
  children: React.ReactNode;
  locale: string;
}) {
  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">
        <QueryProvider>
          <ThemeProvider>
            <I18nRoot>
              {children}
            </I18nRoot>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}