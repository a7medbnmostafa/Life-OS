import type { NextConfig } from "next";
import nextIntl from "next-intl/plugin";

const withNextIntl = nextIntl();

// Don't add `i18n` to the Next.js config since we use the standalone
// next-intl.config.ts file. next-intl reads the configuration from
// next-intl.config.ts automatically. Adding i18n here causes conflicts.

const nextConfig: NextConfig = {
  // Removed cacheComponents to avoid conflicts with next-intl and dynamic routes.
  // partialPrefetching is also removed for simplicity.
  // turbopack rules for CSS kept.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);