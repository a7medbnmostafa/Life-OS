"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { type PropsWithChildren } from "react";

/**
 * ThemeProvider — Light / Dark / System theme via next-themes.
 *
 * next-themes is responsible for:
 * - Applying the `dark` class to the root element (<html>) so Tailwind's
 *   `.dark { ... }` tokens in globals.css take effect.
 * - Perserving the user's choice in localStorage (key: "lifeos-theme").
 * - Respecting the system preference when theme === "system".
 * - Running its theme-sync script before hydration so there is no theme
 *   flash and no hydration mismatch.
 *
 * This component intentionally does NOT touch the DOM itself and does NOT
 * wrap the <html> element. It is mounted once inside <body> in the root
 * layout, next to QueryProvider and I18nRoot.
 */
export function ThemeProvider({ children }: PropsWithChildren) {
  return (
    <NextThemesProvider
      attribute="class"
      storageKey="lifeos-theme"
      defaultTheme="system"
      enableSystem
    >
      {children}
    </NextThemesProvider>
  );
}

export default ThemeProvider;
