import type { Metadata } from "next";

import { InotrobotRootProvider } from "@/components/inotrobot/providers/inotrobot-root-provider";
import { InotrobotShell } from "@/components/inotrobot/layout/inotrobot-shell";
import { getInotrobotBootstrapData } from "@/services/inotrobot/bootstrap-service";

export const metadata: Metadata = {
  title: "BOT Infrastructure Console",
  description:
    "Premium Web3 cashier infrastructure shell with theming, accessibility controls, and World ID-ready checkout scaffolding.",
};

export default async function InotrobotPage() {
  const data = await getInotrobotBootstrapData();

  return (
    <InotrobotRootProvider
      initialSession={{
        environment: "sandbox",
        merchant: data.merchant,
        organizationSlug: "bot-systems",
      }}
      merchantSeed={data.merchant}
    >
      <InotrobotShell data={data} />
    </InotrobotRootProvider>
  );
}
