"use client";

import { isServer, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement, ReactNode } from "react";

let browserQueryClient: QueryClient | undefined;

export const QueryProvider = ({ children }: Readonly<{ children: ReactNode }>): ReactElement => {
  const client = isServer ? new QueryClient() : (browserQueryClient ??= new QueryClient());
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};
