import { signRequest } from "@worldcoin/idkit-core/signing";

import { worldConfig, isWorldRpConfigured, isWorldWidgetConfigured } from "@/lib/world/idkit";
import { toRPContext } from "@/lib/world/rp-context";
import type { RPContextResponse } from "@/types/world";

export class RPContextError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
  }
}

export function generateRPContext(action: string): RPContextResponse {
  if (!isWorldWidgetConfigured || !isWorldRpConfigured) {
    throw new RPContextError(
      "World ID RP configuration is incomplete.",
      "WORLD_ID_NOT_CONFIGURED",
    );
  }

  if (!action) {
    throw new RPContextError("A World ID action is required.", "INVALID_ACTION");
  }

  const signature = signRequest({
    action,
    signingKeyHex: worldConfig.rpSigningKey,
  });

  return {
    action,
    rpContext: toRPContext(signature, worldConfig.rpId),
  };
}
