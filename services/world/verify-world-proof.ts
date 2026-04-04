import { worldConfig, isWorldRpConfigured } from "@/lib/world/idkit";
import {
  getWorldProofAction,
  getWorldProofIdentifier,
  getWorldProofNullifier,
} from "@/lib/world/result";
import type { WorldVerificationRecord, WorldVerifyPayload } from "@/types/world";

export class WorldVerifyError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
  }
}

export async function verifyWorldProof(input: WorldVerifyPayload) {
  if (!isWorldRpConfigured) {
    throw new WorldVerifyError(
      "World RP verification is not configured on the server.",
      "WORLD_ID_NOT_CONFIGURED",
    );
  }

  const response = await fetch(
    `https://developer.world.org/api/v4/verify/${input.rp_id}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "HumanGate/1.0",
      },
      body: JSON.stringify(input.idkitResponse),
    },
  );

  const result = (await response.json()) as {
    detail?: string;
    message?: string;
    success?: boolean;
  };

  if (!response.ok || !result.success) {
    throw new WorldVerifyError(
      result.detail ?? result.message ?? "World proof verification failed.",
      "INVALID_PROOF",
    );
  }

  let action: string;
  let nullifierHash: string;
  let verificationLevel: string;

  try {
    action = getWorldProofAction(input.idkitResponse) ?? worldConfig.action;
    nullifierHash = getWorldProofNullifier(input.idkitResponse);
    verificationLevel = getWorldProofIdentifier(input.idkitResponse);
  } catch (error) {
    throw new WorldVerifyError(
      error instanceof Error
        ? error.message
        : "World verification response was missing required proof fields.",
      "INVALID_PROOF",
    );
  }

  const verification: WorldVerificationRecord = {
    action,
    nullifierHash,
    verifiedAt: new Date().toISOString(),
    verificationLevel,
  };

  return verification;
}
