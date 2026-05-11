"use client";

import { AppProvider } from "./AppContext";
import { ToastHost } from "@/app/components/ToastHost";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      {children}
      <ToastHost />
    </AppProvider>
  );
}

export { useApp, useBasket, useCustomer } from "./AppContext";
