import axios, { type AxiosInstance, type AxiosResponse } from "axios";
import { isApiMock } from "../config/api.config";

// Create the base Axios instance with shared configuration
const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000/api",
  timeout: 10000,
  withCredentials: true,
});

// --- Transport Abstraction ---
//
// The transport (mock or real) is selected ONCE at module load time.
// Feature services can always call api.get()/api.post/ etc. without
// containing any environment checks themselves.
//
// If isApiMock is true, the Axios methods are replaced with mock-aware
// versions from the mock adapter. The feature service interface remains
// identical regardless of the underlying transport.
//
// If isApiMock is false, the original Axios methods are kept, and
// real HTTP requests are sent to the configured baseURL.

if (isApiMock) {
  // Replace with mock adapter — returns simulated data with delays/errors
  // We assign the mockApi methods directly. Type assertion needed because
  // mockApi methods have a simpler signature than AxiosInstance methods.
  api.get = mockApi.get.bind(mockApi) as typeof api.get;
  api.post = mockApi.post.bind(mockApi) as typeof api.post;
  api.put = mockApi.put.bind(mockApi) as typeof api.put;
  api.delete = mockApi.delete.bind(mockApi) as typeof api.delete;
}

// --- Response Interceptor (applies to both transports) ---
//
// Normalizes error shapes so UI components receive consistent error data.
// Both mock and real Axios responses pass through this interceptor.

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    // Normalize error from both mock and real API
    const normalizedError = {
      message:
        error.response?.data?.message || error.message || "Network Error",
      code: error.code,
      status: error.response?.status,
    };

    // Re-throw as a typed error for consistent handling in feature services
    return Promise.reject(normalizedError);
  }
);

export default api;