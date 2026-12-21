import { Cairo } from "next/font/google";

/**
 * Cairo — used for Arabic text.
 *
 * Declares `--font-cairo` as a CSS custom property so it can be referenced
 * in globals.css and applied on the <html> element via Tailwind's
 * `var(--font-cairo)`.
 */
export const cairo = Cairo({
  variable: "--font-cairo",
  weight: ["400", "500", "600", "700"],
  subsets: ["arabic"],
  display: "swap",
});
