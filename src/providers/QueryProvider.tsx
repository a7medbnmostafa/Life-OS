"use client";

import React, { ReactNode } from "react";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

// Create a shared QueryClient instance.
// Default options are configured for typical LifeOS usage.
// Note: In React Query v5, some option names changed. We use the v5-compatible names.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // staleTime: how long data is considered fresh (ms)
      staleTime: 5 * 60 * 1000, // 5 minutes
      // cacheTime: how long data is kept in cache before garbage collection
      // In v5, this is technically `cacheTime` but it might be under a different key.
      // Let's keep it simple and not set cacheTime explicitly; v5 has defaults.
      // retry: number of retries for failed queries
      retry: 2,
      // refetchOnWindowFocus: whether to refetch when window gains focus
      refetchOnWindowFocus: true,
      // refetchOnReconnect: whether to refetch when reconnecting to network
      refetchOnReconnect: true,
    },
    mutations: {
      retry: false,
      onError: (error) => {
        console.error("Query mutation error:", error);
      },
    },
  },
});

export const QueryProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};