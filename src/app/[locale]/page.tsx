"use client";

import { Link } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";

export default function LocaleHome() {
  const locale = useLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <div className="min-h-screen bg-background p-6 flex flex-col items-center">
      <h1 className="text-3xl font-bold mb-4">
        {locale === "ar" ? "مرحبًا" : "Welcome"}
        to LifeOS
      </h1>

      {/* Language switcher */}
      <div className="mt-6 flex gap-4">
        <Link
          href={`/${locale === "en" ? "ar" : "en"}`}
          className="px-4 py-2 border rounded-md hover:bg-accent transition-colors"
          onClick={(e) => {
            e.preventDefault();
            const nextLocale = locale === "ar" ? "en" : "ar";
            // Preserve current path when switching languages
            const currentPath = pathname.replace(/^\/[a-z]{2}\//, `/${nextLocale}/`);
            window.location.href = currentPath;
          }}
        >
          {locale === "ar" ? "English" : "العربية"}
        </Link>
      </div>
    </div>
  );
}