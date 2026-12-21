"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";

export default function LocaleHome() {
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background p-6 flex flex-col items-center">
      <h1 className="text-3xl font-bold mb-4">
        {locale === "ar" ? "مرحبًا" : "Welcome"} to LifeOS
      </h1>

      {/* Language switcher — preserves the current route path */}
      <div className="mt-6 flex gap-4">
        <Link
          href={pathname.replace(/^\/(en|ar)/, `/${locale === "ar" ? "en" : "ar"}`)}
          onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
            e.preventDefault();
            const nextLocale = locale === "ar" ? "en" : "ar";
            const currentPath = pathname.replace(
              /^\/(en|ar)/,
              `/${nextLocale}`
            );
            window.location.href = currentPath;
          }}
          className="px-4 py-2 border rounded-md hover:bg-accent transition-colors"
        >
          {locale === "ar" ? "English" : "العربية"}
        </Link>
      </div>
    </div>
  );
}
