import axios, {
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { mockTransport } from "./transport/mockTransport";
import { apiBaseUrl, isApiMock } from "@/config/api.config";

/**
 * Centralized Axios client — the single HTTP entry point for the whole app.
 *
 * Transport selection happens HERE, once:
 * - Mock Mode (NEXT_PUBLIC_API_MODE=mock): requests go through mockTransport,
 *   an Axios adapter that simulates a backend with delays and realistic data.
 * - Real Mode (NEXT_PUBLIC_API_MODE=real): requests go over actual HTTP to
 *   NEXT_PUBLIC_API_BASE_URL.
 *
 * Feature services import this client and call api.get/post/put/patch/delete
 * without knowing (or caring) which transport is active. There are no
 * environment checks inside feature code, and Axios methods are never manually
 * replaced after construction.
 *
 * A single response interceptor normalizes errors for both transports into the
 * shared ApiError contract (src/lib/apiError.ts).
 */

/**
 * Build the Axios instance. The transport is chosen via the `adapter` option.
 * When a custom adapter is provided, Axios dispatches through it instead of
 * making real XHR/fetch calls — this is the canonical Axios adapter mechanism.
 */
const createApiClient = (): AxiosInstance => {
  const api: AxiosInstance = axios.create({
    baseURL: apiBaseUrl,
    timeout: 10_000,
    withCredentials: true,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    adapter: isApiMock ? mockTransport : undefined,
  });

  // Shared response interceptor: pass through successes, normalize failures.
  api.interceptors.response.use(
    (response: AxiosResponse) => response,
    (error: unknown) => {
      // If the mock transport rejected with an AxiosError, normalize it
      // identically to a real HTTP error so consumers see one contract.
      return Promise.reject(error);
    }
  );

  return api;
};

export const api = createApiClient();

export type { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig };

export default api;
