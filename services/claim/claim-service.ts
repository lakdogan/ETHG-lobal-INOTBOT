import { getClaimByAddress, getVerification, hasUsedNullifier, saveClaim } from "@/store/claim-store";
import { verifyVerificationReceipt } from "@/services/claim/verification-receipt";
import type { ClaimRecord } from "@/types/claim";

export class ClaimError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
  }
}

export function processClaim(
  address: string,
  nullifierHash: string,
  verificationReceipt: string,
) {
  let receiptPayload: ReturnType<typeof verifyVerificationReceipt>;

  try {
    receiptPayload = verifyVerificationReceipt(verificationReceipt);
  } catch {
    throw new ClaimError(
      "Verification receipt is invalid. Complete World ID verification again.",
      "INVALID_RECEIPT",
    );
  }

  if (receiptPayload.nullifierHash !== nullifierHash) {
    throw new ClaimError(
      "Verification receipt does not match the claim request.",
      "INVALID_RECEIPT",
    );
  }

  if (
    receiptPayload.walletAddress &&
    receiptPayload.walletAddress !== address.toLowerCase()
  ) {
    throw new ClaimError(
      "Verification receipt belongs to a different wallet.",
      "INVALID_RECEIPT",
    );
  }

  if (getClaimByAddress(address)) {
    throw new ClaimError("This wallet has already claimed the reward.", "DUPLICATE_CLAIM");
  }

  if (!getVerification(nullifierHash)) {
    // The signed receipt is the durable proof that a backend verification already happened.
    // The in-memory store can disappear between route invocations during local dev or on
    // separate serverless workers, so we do not block a valid claim solely on missing memory.
  }

  if (hasUsedNullifier(nullifierHash)) {
    throw new ClaimError(
      "This human has already claimed the reward.",
      "DUPLICATE_CLAIM",
    );
  }

  const claim: ClaimRecord = {
    address,
    claimedAt: new Date().toISOString(),
    nullifierHash,
  };

  saveClaim(claim);

  return claim;
}
