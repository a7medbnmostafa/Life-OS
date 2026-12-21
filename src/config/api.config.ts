/**
 * LifeOS API Configuration
 *
 * Centralized configuration for API transport selection. The transport mode
 * (Mock vs Real) is selected centrally through NEXT_PUBLIC_API_MODE and read
 * once via src/lib/env. Feature services never contain environment checks —
 * they always call the centralized Axios client.
 *
 * Environment variables:
 *   NEXT_PUBLIC_API_MODE        "mock" (default) | "real"
 *   NEXT_PUBLIC_API_BASE_URL    Base URL for Real Mode, e.g. http://localhost:4000/api
 *   NEXT_PUBLIC_APP_TIMEZONE    Application time zone, e.g. Africa/Cairo
 */
import {
  apiMode as configuredApiMode,
  apiBaseUrl as configuredApiBaseUrl,
  appTimezone as configuredAppTimezone,
} from "@/lib/env";

/**
 * True when the Mock Transport is active. Default: true (mock mode).
 * Feature services must not read this flag — the Axios client is pre-configured.
 */
export const isApiMock = configuredApiMode === "mock";

/**
 * Base API URL used by the Axios client in Real Mode.
 */
export const apiBaseUrl = configuredApiBaseUrl;

/**
 * Initial application time zone (IANA name).
 */
export const appTimezone = configuredAppTimezone;

export type { Env } from "@/lib/env";
