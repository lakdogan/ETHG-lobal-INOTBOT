import { createConfig, http } from "wagmi";
import { mainnet } from "wagmi/chains";
import { injected, metaMask, walletConnect } from "wagmi/connectors";

import { getPublicEnv } from "@/lib/utils/env";

const walletConnectProjectId = getPublicEnv(
  "NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID",
  "demo-walletconnect-project-id",
);
const appUrl = getPublicEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");

export const isWalletConnectConfigured =
  walletConnectProjectId !== "demo-walletconnect-project-id";

const supportedChains = [mainnet] as const;
const appMetadata = {
  name: "HumanGate",
  description: "World ID verification and human-only reward claims.",
  icons: [`${appUrl}/humangate-logo.svg`],
  url: appUrl,
};

const connectors = [
  injected(),
  metaMask({
    dappMetadata: {
      name: appMetadata.name,
      url: appMetadata.url,
    },
  }),
  ...(isWalletConnectConfigured
    ? [
        walletConnect({
          metadata: appMetadata,
          projectId: walletConnectProjectId,
          showQrModal: true,
        }),
      ]
    : []),
];

export function createWagmiConfig() {
  return createConfig({
    chains: supportedChains,
    connectors,
    transports: {
      [mainnet.id]: http(),
    },
  });
}

let wagmiConfig: ReturnType<typeof createWagmiConfig> | null = null;

export function getWagmiConfig() {
  wagmiConfig ??= createWagmiConfig();
  return wagmiConfig;
}
