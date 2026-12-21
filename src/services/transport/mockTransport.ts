import type {
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { AxiosError } from "axios";
import { mockLifeVisionItems } from "../../mock/lifeVision";
import {
  lifeVisionItemSchema,
  lifeVisionListSchema,
  type LifeVisionItem,
} from "../../shared/types/lifeVision";

/**
 * Mock Transport — an Axios adapter that simulates a backend.
 *
 * The adapter is selected centrally in api.client.ts via the `adapter`
 * option. It is the ONLY place where mock behavior lives: feature services
 * call the same Axios methods in both Mock and Real modes.
 *
 * Simulated characteristics:
 * - Fixed network delay (MOCK_DELAY_MS) on every request.
 * - Realistic, deterministic, typed mock data (no random generation).
 * - Success and error responses with realistic HTTP status codes.
 * - GET / POST / PUT / PATCH / DELETE support.
 */

const MOCK_DELAY_MS = 400;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Validate the mock data against the domain schema at load time so the mock
// can never return data that violates the contract.
const validatedLifeVisionItems: LifeVisionItem[] =
  lifeVisionListSchema.parse(mockLifeVisionItems);

type RouteHandler = (
  config: InternalAxiosRequestConfig,
  params: Record<string, string>
) => Promise<AxiosResponse>;

interface MockRoute {
  method: string;
  regex: RegExp;
  handler: RouteHandler;
}

/* ------------------------------------------------------------------ */
/* Handlers                                                           */
/* ------------------------------------------------------------------ */

async function listLifeVision(): Promise<AxiosResponse> {
  return {
    data: validatedLifeVisionItems,
    status: 200,
    statusText: "OK",
    headers: { "content-type": "application/json" },
    config: {} as InternalAxiosRequestConfig,
    request: {},
  };
}

async function getLifeVisionItem(
  _config: InternalAxiosRequestConfig,
  params: Record<string, string>
): Promise<AxiosResponse> {
  const item = validatedLifeVisionItems.find((i) => i.id === params.id);
  if (!item) {
    throw mockNotFound(params.id, "life-vision item");
  }
  return {
    data: item,
    status: 200,
    statusText: "OK",
    headers: { "content-type": "application/json" },
    config: {} as InternalAxiosRequestConfig,
    request: {},
  };
}

async function createLifeVisionItem(
  config: InternalAxiosRequestConfig
): Promise<AxiosResponse> {
  const dto = lifeVisionItemSchema
    .omit({ id: true, createdAt: true })
    .safeParse(config.data);

  if (!dto.success) {
    throw mockAxiosError(
      400,
      {
        message: "Validation failed",
        fieldErrors: dto.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
      config
    );
  }

  const created: LifeVisionItem = {
    id: `lv-${String(validatedLifeVisionItems.length + 1).padStart(3, "0")}`,
    title: dto.data.title,
    description: dto.data.description,
    targetDate: dto.data.targetDate,
    progress: 0,
    createdAt: new Date("2026-01-20T12:00:00Z"),
  };

  return {
    data: created,
    status: 201,
    statusText: "Created",
    headers: { "content-type": "application/json" },
    config: {} as InternalAxiosRequestConfig,
    request: {},
  };
}

async function updateLifeVisionItem(
  _config: InternalAxiosRequestConfig,
  params: Record<string, string>
): Promise<AxiosResponse> {
  const item = validatedLifeVisionItems.find((i) => i.id === params.id);
  if (!item) {
    throw mockNotFound(params.id, "life-vision item");
  }
  const updated = { ...item, progress: 100 };
  return {
    data: updated,
    status: 200,
    statusText: "OK",
    headers: { "content-type": "application/json" },
    config: {} as InternalAxiosRequestConfig,
    request: {},
  };
}

async function removeLifeVisionItem(
  _config: InternalAxiosRequestConfig,
  params: Record<string, string>
): Promise<AxiosResponse> {
  const item = validatedLifeVisionItems.find((i) => i.id === params.id);
  if (!item) {
    throw mockNotFound(params.id, "life-vision item");
  }
  return {
    data: {},
    status: 200,
    statusText: "OK",
    headers: {},
    config: {} as InternalAxiosRequestConfig,
    request: {},
  };
}

/* ------------------------------------------------------------------ */
/* Route table                                                        */
/* ------------------------------------------------------------------ */

const routes: MockRoute[] = [
  { method: "GET", regex: /^\/life-vision$/, handler: listLifeVision },
  {
    method: "GET",
    regex: /^\/life-vision\/([^/]+)$/,
    handler: getLifeVisionItem,
  },
  { method: "POST", regex: /^\/life-vision$/, handler: createLifeVisionItem },
  {
    method: "PUT",
    regex: /^\/life-vision\/([^/]+)$/,
    handler: updateLifeVisionItem,
  },
  {
    method: "PATCH",
    regex: /^\/life-vision\/([^/]+)$/,
    handler: updateLifeVisionItem,
  },
  {
    method: "DELETE",
    regex: /^\/life-vision\/([^/]+)$/,
    handler: removeLifeVisionItem,
  },
];

/* ------------------------------------------------------------------ */
/* Error helpers                                                      */
/* ------------------------------------------------------------------ */

function mockNotFound(id: string, resource: string): AxiosError {
  return mockAxiosError(
    404,
    { message: `${resource} with id "${id}" not found` },
    {} as InternalAxiosRequestConfig,
    "ERR_MOCK_NOT_FOUND"
  );
}

function mockAxiosError(
  status: number,
  data: unknown,
  config: InternalAxiosRequestConfig,
  code?: string
): AxiosError {
  const message =
    typeof data === "object" && data !== null &&
    typeof (data as Record<string, unknown>).message === "string"
      ? ((data as Record<string, unknown>).message as string)
      : `Request failed with status code ${status}`;

  return new AxiosError(message, code, config, undefined, {
    data,
    status,
    statusText: status === 404 ? "Not Found" : status === 400 ? "Bad Request" : "Error",
    headers: {},
    config,
  });
}

/* ------------------------------------------------------------------ */
/* Axios adapter                                                      */
/* ------------------------------------------------------------------ */

/**
 * Axios adapter: (config) => Promise<AxiosResponse>.
 * Rejects with an AxiosError on simulated failures so the response
 * interceptor in api.client.ts normalizes them exactly like real HTTP errors.
 */
export const mockTransport = async (
  config: InternalAxiosRequestConfig
): Promise<AxiosResponse> => {
  await sleep(MOCK_DELAY_MS);

  const method = (config.method || "GET").toUpperCase();
  const url = config.url || "";

  const route = routes.find(
    (r) => r.method === method && r.regex.test(url)
  );

  if (!route) {
    throw mockAxiosError(
      404,
      { message: `Cannot mock ${method} ${url}: no mock route registered` },
      config,
      "ERR_MOCK_NO_ROUTE"
    );
  }

  // Extract the path id (last URL segment) for item-level routes.
  const params: Record<string, string> = {};
  const idMatch = url.match(/\/([^/]+)$/);
  if (idMatch) {
    params.id = idMatch[1];
  }

  return route.handler(config, params);
};
