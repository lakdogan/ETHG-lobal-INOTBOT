import { getPublicEnv, getServerEnv } from "@/lib/utils/env";

const defaultWorldAction = "humangate-demo-action";
const defaultWorldEnvironment = "staging";

export const worldConfig = {
  action: getPublicEnv("NEXT_PUBLIC_WORLD_ACTION", defaultWorldAction),
  appId: getPublicEnv(
    "NEXT_PUBLIC_WORLD_APP_ID",
    getPublicEnv("NEXT_PUBLIC_APP_ID", "app_staging_placeholder"),
  ),
  environment: getPublicEnv(
    "NEXT_PUBLIC_WORLD_ENVIRONMENT",
    defaultWorldEnvironment,
  ) as "staging" | "production",
  rpId: getServerEnv("WORLD_RP_ID") ?? "",
  rpSigningKey:
    getServerEnv("RP_SIGNING_KEY") ??
    getServerEnv("WORLD_RP_SIGNING_KEY") ??
    "",
};

export const isWorldWidgetConfigured =
  worldConfig.appId !== "app_staging_placeholder" &&
  worldConfig.action !== defaultWorldAction;

export const isWorldRpConfigured =
  worldConfig.rpId.length > 0 && worldConfig.rpSigningKey.length > 0;
