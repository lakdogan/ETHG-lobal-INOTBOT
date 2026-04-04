"use client";

import { Copy, Wallet } from "lucide-react";
import { useAccount, useConnect, useDisconnect } from "wagmi";

import { SectionCard } from "@/components/layout/section-card";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status/status-badge";
import { useToast } from "@/components/ui/toaster";
import { useHydrated } from "@/lib/utils/use-hydrated";
import { isWalletConnectConfigured } from "@/lib/wallet/config";
import { clearWalletConnectStorage } from "@/lib/wallet/walletconnect-storage";

function shortenAddress(address?: string) {
  if (!address) {
    return "No wallet connected";
  }

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function WalletStatusCard() {
  const { address, connector, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { pushToast } = useToast();
  const isHydrated = useHydrated();

  const displayConnected = isHydrated && isConnected;
  const displayAddress = displayConnected ? address : undefined;

  const injectedConnector = connectors.find((connector) => connector.id === "injected");
  const walletConnectConnector = connectors.find(
    (connector) => connector.id === "walletConnect",
  );

  return (
    <SectionCard
      className="xl:col-span-5"
      description="Connect a wallet before World ID verification. WalletConnect is enabled when a real project id is configured."
      contentClassName="h-full justify-between"
      title="Wallet Status"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <StatusBadge
            label={displayConnected ? "connected" : "not connected"}
            tone={displayConnected ? "success" : "warning"}
          />
          <p className="text-sm text-muted-foreground">{shortenAddress(displayAddress)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-secondary/40 p-3">
          <Wallet className="h-10 w-10 text-primary" />
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        {displayConnected ? (
          <>
            <Button
              onClick={() => {
                navigator.clipboard.writeText(displayAddress ?? "");
                pushToast("Wallet address copied.", "success");
              }}
              variant="outline"
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy address
            </Button>
            <Button
              className="h-11"
              onClick={() => {
                disconnect();
                if (connector?.id === "walletConnect") {
                  void clearWalletConnectStorage();
                }
              }}
              variant="secondary"
            >
              Disconnect
            </Button>
          </>
        ) : (
          <>
            <Button
              className="h-11"
              disabled={!isHydrated || !injectedConnector || isPending}
              onClick={() => injectedConnector && connect({ connector: injectedConnector })}
              variant={isWalletConnectConfigured ? "outline" : "default"}
            >
              Connect browser wallet
            </Button>
            {isWalletConnectConfigured ? (
              <Button
                className="h-11"
                disabled={!isHydrated || !walletConnectConnector || isPending}
                onClick={() =>
                  walletConnectConnector &&
                  connect({ connector: walletConnectConnector })
                }
              >
                Connect with WalletConnect
              </Button>
            ) : null}
          </>
        )}
      </div>
      <Alert>
        <p className="text-sm text-muted-foreground">
          {isWalletConnectConfigured
            ? "On mobile, use WalletConnect if your browser does not inject a wallet provider."
            : "Add `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` to enable WalletConnect QR sessions."}
        </p>
      </Alert>
    </SectionCard>
  );
}
