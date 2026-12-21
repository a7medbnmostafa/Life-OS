"use client";

import React, { ReactNode } from "react";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

/**
 * QueryClient — created once at module scope so it is NOT recreated on every
 * render (which would reset the cache and defeat the purpose of TanStack Query).
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // staleTime: how long data is considered fresh. 5 minutes strikes a
      // balance between freshness and avoiding unnecessary refetches for a
      // single-user personal app.
      staleTime: 5 * 60 * 1000,
      // gcTime: how long unused data stays in cache before garbage collection
      // (v5 name for cacheTime). 10 minutes.
      gcTime: 10 * 60 * 1000,
      // retry: failed queries are retried twice with exponential backoff.
      // Avoids overly aggressive retries on transient failures.
      retry: 2,
      // refetchOnWindowFocus: refetch when the window regains focus.
      refetchOnWindowFocus: true,
      // refetchOnReconnect: refetch when the network reconnects.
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
