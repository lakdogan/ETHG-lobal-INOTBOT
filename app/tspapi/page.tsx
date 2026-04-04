import { TspapiPageClient } from "@/components/tspapi/tspapi-page-client";

export default function TspapiPage() {
  const worldAppId =
    process.env.WORLD_APP_ID ?? process.env.NEXT_PUBLIC_WORLD_APP_ID ?? "";
  const worldAction =
    process.env.NEXT_PUBLIC_WORLD_ACTION ?? process.env.WORLD_ACTION ?? "test-action";
  const worldEnvironment =
    process.env.WORLD_ENVIRONMENT ??
    process.env.NEXT_PUBLIC_WORLD_ENVIRONMENT ??
    "staging";

  return (
    <TspapiPageClient
      worldAction={worldAction}
      worldAppId={worldAppId}
      worldEnvironment={worldEnvironment === "production" ? "production" : "staging"}
    />
  );
}
