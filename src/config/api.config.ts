/**
 * LifeOS API Configuration
 * 
 * Centralized configuration for API transport selection.
 * Mock vs Real mode is selected once at application initialization
 * via the NEXT_PUBLIC_MOCK_API environment variable.
 */

// Default to mock mode for development unless explicitly set to false
// In production, this should be set via the environment variable
export const isApiMock = process.env.NEXT_PUBLIC_MOCK_API !== "false";

/**
 * Base API URL configuration.
 * Adjust for development vs production endpoints.
 */
export const apiBaseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000/api";

/**
 * Helper to check if mock mode is active.
 * Use this flag to conditionally render UI or adjust behavior,
 * but feature services should not contain repeated checks —
 * instead, the Axios transport should be pre-configured.
 */
export const useMockMode = () => isApiMock;