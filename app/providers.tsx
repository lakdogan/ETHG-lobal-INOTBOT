"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { WagmiProvider } from "wagmi";

import { ToastProvider } from "@/components/ui/toaster";
import { ThemeProvider } from "@/lib/theme/theme-provider";
import { getWagmiConfig } from "@/lib/wallet/config";
import { sanitizeWalletConnectStorage } from "@/lib/wallet/walletconnect-storage";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const [wagmiConfig, setWagmiConfig] = useState<ReturnType<typeof getWagmiConfig> | null>(
    null,
  );

  useEffect(() => {
    let isActive = true;

    void sanitizeWalletConnectStorage().finally(() => {
      if (!isActive) {
        return;
      }

      setWagmiConfig(getWagmiConfig());
    });

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <ThemeProvider>
      {wagmiConfig ? (
        <WagmiProvider config={wagmiConfig}>
          <QueryClientProvider client={queryClient}>
            <ToastProvider>{children}</ToastProvider>
          </QueryClientProvider>
        </WagmiProvider>
      ) : null}
    </ThemeProvider>
  );
}
