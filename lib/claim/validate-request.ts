import type { ClaimRequest } from "@/types/api";

export function isClaimRequest(payload: unknown): payload is ClaimRequest {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  const candidate = payload as Record<string, unknown>;

  return (
    typeof candidate.address === "string" &&
    candidate.address.length > 0 &&
    typeof candidate.nullifierHash === "string" &&
    candidate.nullifierHash.length > 0 &&
    typeof candidate.verificationReceipt === "string" &&
    candidate.verificationReceipt.length > 0
  );
}
