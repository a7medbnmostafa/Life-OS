import { Inter } from "next/font/google";

/**
 * Inter — used for English text and numbers.
 *
 * Declares `--font-inter` as a CSS custom property so it can be referenced
 * in globals.css and applied on the <html> element via Tailwind's
 * `var(--font-inter)`.
 */
export const inter = Inter({
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});
