import { WorldIdStagingTest } from "@/components/WorldIdStagingTest";

export default function StagingTestPage() {
  const action =
    process.env.NEXT_PUBLIC_WORLD_ACTION ?? process.env.WORLD_ACTION ?? "test-action";
  const appId = process.env.WORLD_APP_ID ?? process.env.NEXT_PUBLIC_APP_ID;
  const rpId = process.env.WORLD_RP_ID ?? process.env.NEXT_PUBLIC_RP_ID;
  const environment =
    process.env.WORLD_ENVIRONMENT ??
    process.env.NEXT_PUBLIC_WORLD_ENVIRONMENT ??
    "production";

  return (
    <WorldIdStagingTest
      action={action}
      appId={appId}
      environment={environment === "staging" ? "staging" : "production"}
      rpId={rpId}
    />
  );
}
