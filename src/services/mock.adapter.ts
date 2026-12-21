import axios, { type AxiosResponse, type AxiosRequestConfig } from "axios";

// ============================================================
// Mock Data — validated against lifeVision schemas
// ============================================================

const mockLifeVisionItems = [
  {
    id: "1",
    title: "Write my first book",
    description: "Complete a 300-page manuscript",
    targetDate: new Date("2025-12-31"),
    progress: 45,
    createdAt: new Date(),
  },
  {
    id: "2",
    title: "Learn Arabic",
    description: "Complete an Arabic language course",
    targetDate: new Date("2026-03-01"),
    progress: 12,
    createdAt: new Date(),
  },
  {
    id: "3",
    title: "Read 12 books",
    description: "One book per month in 2025",
    targetDate: new Date("2025-12-31"),
    progress: 0,
    createdAt: new Date(),
  },
];

// ============================================================
// Delay Utility
// Simulates network latency. Configurable per-endpoint.
// ============================================================

const delay = (ms: number = 500): Promise<void> => {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
};

// ============================================================
// Mock API Handlers
// Each handler returns a complete AxiosResponse object.
// We use type assertions to satisfy TypeScript's strict typing.
// ============================================================

export const mockApi = {
  // GET handlers
  get: async (url: string): Promise<AxiosResponse> => {
    await delay(500);

    if (url.includes("/api/life-vision/list")) {
      return {
        data: mockLifeVisionItems,
        status: 200,
        statusText: "OK",
        headers: {} as any,
        config: { method: "GET", url, headers: {} } as AxiosRequestConfig,
        request: { method: "GET", url },
      };
    }

    if (url.includes("/api/life-vision/create")) {
      const createdItem = { ...mockLifeVisionItems[0], id: "new-" + Date.now() };
      return {
        data: createdItem,
        status: 201,
        statusText: "Created",
        headers: {} as any,
        config: { method: "POST", url, headers: {} } as AxiosRequestConfig,
        request: { method: "POST", url },
      } as unknown as AxiosResponse;
    }

    if (url.includes("/api/life-vision/update")) {
      return {
        data: { ...mockLifeVisionItems[0], progress: 100 },
        status: 200,
        statusText: "OK",
        headers: {} as any,
        config: { method: "PUT", url, headers: {} } as AxiosRequestConfig,
        request: { method: "PUT", url },
      } as unknown as AxiosResponse;
    }

    if (url.includes("/api/life-vision/remove")) {
      return {
        data: {},
        status: 200,
        statusText: "OK",
        headers: {} as any,
        config: { method: "DELETE", url, headers: {} } as AxiosRequestConfig,
        request: { method: "DELETE", url },
      } as unknown as AxiosResponse;
    }

    // Default 404
    return {
      data: { message: "Not Found" },
      status: 404,
      statusText: "Not Found",
      headers: {} as any,
      config: { method: "GET", url, headers: {} } as AxiosRequestConfig,
      request: { method: "GET", url },
    } as unknown as AxiosResponse;
  },

  // POST handlers
  post: async (url: string, body?: unknown): Promise<AxiosResponse> => {
    await delay(500);

    if (url.includes("/api/life-vision/create")) {
      const newItem = {
        id: "new-" + Date.now(),
        title: (body as { title?: string })?.title || "New goal",
        description: (body as { description?: string })?.description || "",
        targetDate: new Date(),
        progress: 0,
        createdAt: new Date(),
      };
      return {
        data: newItem,
        status: 201,
        statusText: "Created",
        headers: {} as any,
        config: { method: "POST", url, headers: {} } as AxiosRequestConfig,
        request: { method: "POST", url, body },
      } as unknown as AxiosResponse;
    }

    return {
      data: { message: "Not Found" },
      status: 404,
      statusText: "Not Found",
      headers: {} as any,
      config: { method: "POST", url, headers: {} } as AxiosRequestConfig,
      request: { method: "POST", url, body },
    } as unknown as AxiosResponse;
  },

  // PUT handlers
  put: async (url: string, body?: unknown): Promise<AxiosResponse> => {
    await delay(500);

    if (url.includes("/api/life-vision/update")) {
      return {
        data: { ...mockLifeVisionItems[0], progress: 100 },
        status: 200,
        statusText: "OK",
        headers: {} as any,
        config: { method: "PUT", url, headers: {} } as AxiosRequestConfig,
        request: { method: "PUT", url, body },
      } as unknown as AxiosResponse;
    }

    return {
      data: { message: "Not Found" },
      status: 404,
      statusText: "Not Found",
      headers: {} as any,
      config: { method: "PUT", url, headers: {} } as AxiosRequestConfig,
      request: { method: "PUT", url, body },
    } as unknown as AxiosResponse;
  },

  // DELETE handlers
  delete: async (url: string): Promise<AxiosResponse> => {
    await delay(500);

    if (url.includes("/api/life-vision/remove")) {
      return {
        data: {},
        status: 200,
        statusText: "OK",
        headers: {} as any,
        config: { method: "DELETE", url, headers: {} } as AxiosRequestConfig,
        request: { method: "DELETE", url },
      } as unknown as AxiosResponse;
    }

    return {
      data: { message: "Not Found" },
      status: 404,
      statusText: "Not Found",
      headers: {} as any,
      config: { method: "DELETE", url, headers: {} } as AxiosRequestConfig,
      request: { method: "DELETE", url },
    } as unknown as AxiosResponse;
  },
};