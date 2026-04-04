import type { IDKitResult } from "@worldcoin/idkit-core";

import type { RPContext, RPContextRequest, WorldVerifyPayload } from "@/types/world";

function isRPContext(value: unknown): value is RPContext {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.created_at === "number" &&
    typeof candidate.expires_at === "number" &&
    typeof candidate.nonce === "string" &&
    typeof candidate.rp_id === "string" &&
    typeof candidate.signature === "string"
  );
}

function isIDKitResult(value: unknown): value is IDKitResult {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.protocol_version === "string" &&
    Array.isArray(candidate.responses) &&
    candidate.responses.length > 0
  );
}

export function isWorldVerifyPayload(value: unknown): value is WorldVerifyPayload {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.rp_id === "string" &&
    candidate.rp_id.length > 0 &&
    (candidate.walletAddress === undefined ||
      typeof candidate.walletAddress === "string") &&
    isIDKitResult(candidate.idkitResponse)
  );
}

export function isRPContextRequest(value: unknown): value is RPContextRequest {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return typeof candidate.action === "string" && candidate.action.length > 0;
}
