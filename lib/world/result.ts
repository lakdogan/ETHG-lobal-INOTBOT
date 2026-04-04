import type { IDKitResult } from "@worldcoin/idkit-core";

function getFirstResponse(result: IDKitResult) {
  const [firstResponse] = result.responses;

  if (!firstResponse) {
    throw new Error("World verification response did not include any credential responses.");
  }

  return firstResponse as unknown as Record<string, unknown>;
}

export function getWorldProofAction(result: IDKitResult) {
  return "action" in result && typeof result.action === "string"
    ? result.action
    : undefined;
}

export function getWorldProofIdentifier(result: IDKitResult) {
  const firstResponse = getFirstResponse(result);

  if (typeof firstResponse.identifier !== "string" || firstResponse.identifier.length === 0) {
    throw new Error("World verification response did not include a credential identifier.");
  }

  return firstResponse.identifier;
}

export function getWorldProofNullifier(result: IDKitResult) {
  const firstResponse = getFirstResponse(result);

  if (typeof firstResponse.nullifier === "string" && firstResponse.nullifier.length > 0) {
    return firstResponse.nullifier;
  }

  if (
    Array.isArray(firstResponse.session_nullifier) &&
    typeof firstResponse.session_nullifier[0] === "string" &&
    firstResponse.session_nullifier[0].length > 0
  ) {
    return firstResponse.session_nullifier[0];
  }

  throw new Error("World verification response did not include a nullifier.");
}

export function tryGetWorldProofNullifier(result: IDKitResult) {
  try {
    return getWorldProofNullifier(result);
  } catch {
    return null;
  }
}
