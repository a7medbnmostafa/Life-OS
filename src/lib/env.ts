import { z } from "zod";

/**
 * LifeOS environment configuration.
 *
 * Only NEXT_PUBLIC_* variables are read here, so they are safely exposed to
 * the browser. Never put secrets in this file.
 *
 * Validation happens once at module load. If a required variable is missing
 * or invalid, the application fails fast with a clear error instead of
 * silently behaving incorrectly.
 */
const EnvSchema = z.object({
  // API transport mode: "mock" (frontend development with simulated backend)
  // or "real" (actual HTTP requests to NEXT_PUBLIC_API_BASE_URL).
  NEXT_PUBLIC_API_MODE: z.enum(["mock", "real"]).default("mock"),

  // Base URL used by the Axios client in Real Mode.
  // Example: http://localhost:4000/api
  NEXT_PUBLIC_API_BASE_URL: z.string().url().default("http://localhost:4000/api"),

  // Application time zone (IANA name). Used by the centralized date/time
  // utilities. Default: Africa/Cairo.
  NEXT_PUBLIC_APP_TIMEZONE: z.string().default("Africa/Cairo"),
});

type Env = z.infer<typeof EnvSchema>;

function loadEnv(): Env {
  if (typeof process === "object" && process?.env) {
    return EnvSchema.parse({
      NEXT_PUBLIC_API_MODE: process.env.NEXT_PUBLIC_API_MODE,
      NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
      NEXT_PUBLIC_APP_TIMEZONE: process.env.NEXT_PUBLIC_APP_TIMEZONE,
    });
  }
  return EnvSchema.parse({});
}

export const env = loadEnv();

export type { Env };

export const apiMode = env.NEXT_PUBLIC_API_MODE;
export const apiBaseUrl = env.NEXT_PUBLIC_API_BASE_URL;
export const appTimezone = env.NEXT_PUBLIC_APP_TIMEZONE;
