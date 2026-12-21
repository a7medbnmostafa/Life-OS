"use client";

import { useTheme } from "next-themes";
import { useEffect } from "react";

/**
 * ThemeProvider — manages light/dark theme using next-themes.
 *
 * Wraps the <html> element to toggle the `class` attribute between
 * `light` and `dark`, which Tailwind CSS v4 reacts to via the
 * `.dark { ... }` rules in globals.css.
 *
 * The theme preference is persisted in localStorage and respects
 * the user's system preference by default.
 *
 * Usage:
 *   <ThemeProvider>
 *     {children}
 *   </ThemeProvider>
 *
 * CSS in globals.css:
 *   :root { ... light mode variables ... }
 *   .dark { ... dark mode variables ... }
 */
export const ThemeProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { theme, systemTheme } = useTheme();

  // When the theme changes, also update the html element's class
  // This ensures Tailwind's `.dark` class rules work correctly
  useEffect(() => {
    const htmlElement = document.documentElement;

    if (theme === "system") {
      // Use system preference: if system is dark, add .dark class
      // We detect this via the prefers-color-scheme media query
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;

      if (prefersDark) {
        htmlElement.classList.add("dark");
      } else {
        htmlElement.classList.remove("dark");
      }
    } else {
      // Explicit theme (light or dark)
      if (theme === "dark") {
        htmlElement.classList.add("dark");
      } else {
        htmlElement.classList.remove("dark");
      }
    }
  }, [theme]);

  return <>{children}</>;
};

export default ThemeProvider;