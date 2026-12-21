/**
 * LifeOS API error contract.
 *
 * Every API failure — from the Mock Transport or from Real HTTP — is
 * normalized into this shape so feature services and UI components handle
 * errors consistently. Errors are never silently swallowed.
 */
export interface FieldError {
  field: string;
  message: string;
}

export interface ApiError {
  // HTTP status code (null when there was no response, e.g. network failure)
  status: number | null;
  // Machine-readable error code (e.g. "ECONNREFUSED", "ETIMEDOUT", "VALIDATION_ERROR")
  code: string | null;
  // Human-readable message suitable for displaying to the user
  message: string;
  // Optional field-level validation errors
  fieldErrors?: FieldError[];
  // Optional additional details from the server
  details?: unknown;
  // True when the failure happened before a response was received
  // (network down, DNS failure, timeout, etc.)
  isNetworkError: boolean;
}

const DEFAULT_MESSAGE = "An unexpected error occurred";

interface AxiosLikeError {
  isAxiosError?: boolean;
  code?: string | null;
  status?: number | null;
  response?: {
    status?: number | null;
    data?: unknown;
    headers?: unknown;
  } | null;
  message?: string;
}

function getMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message || DEFAULT_MESSAGE;
  }
  if (typeof error === "string") {
    return error;
  }
  if (error !== null && typeof error === "object") {
    const candidate = (error as Record<string, unknown>).message;
    if (typeof candidate === "string" && candidate) {
      return candidate;
    }
  }
  return DEFAULT_MESSAGE;
}

function isAxiosLike(error: unknown): error is AxiosLikeError {
  return (
    error !== null &&
    typeof error === "object" &&
    (error as Record<string, unknown>).isAxiosError === true
  );
}

/**
 * Normalize any thrown error (mock or real transport) into ApiError.
 */
export function normalizeError(error: unknown): ApiError {
  // Non-Axios JS errors (network/timeout failures thrown by the adapter):
  // no HTTP response was received.
  if (!isAxiosLike(error)) {
    const message = getMessage(error);
    const code = (error as AxiosLikeError).code ?? null;

    // Default to not-a-network-error; upgrade only when the message/code
    // indicates a transport-level failure.
    let isNetworkError = false;
    const msgLower = message.toLowerCase();
    if (
      msgLower.includes("network") ||
      msgLower.includes("timeout") ||
      msgLower.includes("econnrefused") ||
      msgLower.includes("enotfound") ||
      code === "ECONNREFUSED" ||
      code === "ETIMEDOUT" ||
      code === "ENOTFOUND"
    ) {
      isNetworkError = true;
    }

    return {
      status: null,
      code,
      message,
      isNetworkError,
    };
  }

  // Axios-style errors (real HTTP or mock transport).
  const asAxios = error as AxiosLikeError;
  const status = asAxios.response?.status ?? null;
  const data = asAxios.response?.data;
  const fieldErrors =
    data !== null &&
    typeof data === "object" &&
    Array.isArray((data as Record<string, unknown>).fieldErrors)
      ? ((data as Record<string, unknown>).fieldErrors as FieldError[])
      : undefined;

  let message = DEFAULT_MESSAGE;
  if (
    data !== null &&
    typeof data === "object" &&
    typeof (data as Record<string, unknown>).message === "string"
  ) {
    message = (data as Record<string, unknown>).message as string;
  } else {
    message = getMessage(error);
  }

  const details =
    data !== null && typeof data === "object" ? data : undefined;

  return {
    status,
    code: asAxios.code ?? null,
    message,
    fieldErrors,
    details,
    isNetworkError: status === null,
  };
}
