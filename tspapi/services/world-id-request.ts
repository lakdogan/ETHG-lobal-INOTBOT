import { CredentialRequest, IDKit, type RpContext } from "@worldcoin/idkit-core";

interface CreateWorldIdRequestOptions {
  action: string;
  allowLegacyProofs?: boolean;
  appId: `app_${string}`;
  environment: "staging" | "production";
  genesisIssuedAtMin?: number;
  rpContext: RpContext;
  signal?: string;
}

export const WORLD_ID_STAGING_BRIDGE_URL = "https://staging-bridge.worldcoin.org";
export const WORLD_ID_SIMULATOR_URL = "https://simulator.worldcoin.org";

export function getWorldIdBridgeUrl(environment: "staging" | "production") {
  return environment === "staging" ? WORLD_ID_STAGING_BRIDGE_URL : undefined;
}

export function requiresManualWorldIdHandoff(
  environment: "staging" | "production",
) {
  return environment === "staging";
}

export function getWorldIdOpenUrl(
  connectUrl: string,
  environment: "staging" | "production",
): string | null {
  if (requiresManualWorldIdHandoff(environment)) {
    return null;
  }

  return connectUrl;
}

export function createWorldIdRequest({
  action,
  allowLegacyProofs = false,
  appId,
  environment,
  genesisIssuedAtMin,
  rpContext,
  signal,
}: CreateWorldIdRequestOptions) {
  const requestOptions = {
    ...(signal ? { signal } : {}),
    ...(typeof genesisIssuedAtMin === "number"
      ? { genesis_issued_at_min: genesisIssuedAtMin }
      : {}),
  };

  return IDKit.request({
    action,
    allow_legacy_proofs: allowLegacyProofs,
    app_id: appId,
    bridge_url: getWorldIdBridgeUrl(environment),
    environment,
    rp_context: rpContext,
  }).constraints(CredentialRequest("proof_of_human", requestOptions));
}
