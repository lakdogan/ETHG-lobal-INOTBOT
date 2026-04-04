import type { Metadata } from "next";

import { TradingCardsPage } from "@/components/tradingcards/trading-cards-page";

export const metadata: Metadata = {
  title: "HumanGate Trading Cards",
  description: "Fair access booster pack sale demo powered by wallet connect and World ID.",
};

export default function Page() {
  const worldAppId =
    process.env.WORLD_APP_ID ?? process.env.NEXT_PUBLIC_WORLD_APP_ID ?? "";
  const worldAction =
    process.env.NEXT_PUBLIC_WORLD_ACTION ?? process.env.WORLD_ACTION ?? "test-action";
  const worldEnvironment =
    process.env.WORLD_ENVIRONMENT ??
    process.env.NEXT_PUBLIC_WORLD_ENVIRONMENT ??
    "staging";

  return (
    <TradingCardsPage
      worldAction={worldAction}
      worldAppId={worldAppId}
      worldEnvironment={worldEnvironment === "production" ? "production" : "staging"}
    />
  );
}
