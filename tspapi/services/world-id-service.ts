// import type { IDKitResult } from "@worldcoin/idkit-core";
import { signRequest } from "@worldcoin/idkit-core/signing";
import { createHmac, timingSafeEqual } from "node:crypto";

import type { ServiceResult } from "../types/service";
import type {
  GenerateWorldIdRpContextData,
  GenerateWorldIdRpContextInput,
  WorldIdReceiptPayload,
  WorldIdRPContext,
  WorldIdVerificationRecord,
  WorldIdVerifyPayload,
  IDKitResult,
} from "../types/world-id";
import {
  createServiceError,
  createServiceSuccess,
  getErrorMessage,
} from "../utils/service-result";

const DEFAULT_VERIFY_ENDPOINT_BASE_URL = "https://developer.world.org/api/v4";
const DEFAULT_USER_AGENT = "HumanGate TSPAPI/1.0";
const DEFAULT_PENDING_WORLD_ID_MESSAGE =
  "Awaiting completion of the World ID verification request.";

export interface WorldIdConnectionStatus {
  requestId?: string;
  status: "pending" | "verified";
  message: string;
  nullifierHash?: string;
  verificationLevel?: string;
  verifiedAt?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isWorldIdResult(value: unknown): value is IDKitResult {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.protocol_version === "string" &&
    Array.isArray(value.responses) &&
    value.responses.length > 0
  );
}

function getFirstResponse(result: IDKitResult) {
  const [firstResponse] = result.responses;

  if (!firstResponse) {
    throw new Error(
      "World ID verification did not include any credential responses.",
    );
  }

  return firstResponse as unknown as Record<string, unknown>;
}

function getWorldProofAction(result: IDKitResult) {
  return "action" in result && typeof result.action === "string"
    ? result.action
    : undefined;
}

function getWorldProofIdentifier(result: IDKitResult) {
  const firstResponse = getFirstResponse(result);

  if (
    typeof firstResponse.identifier !== "string" ||
    firstResponse.identifier.length === 0
  ) {
    throw new Error(
      "World ID verification did not include a credential identifier.",
    );
  }

  return firstResponse.identifier;
}

function getWorldProofNullifier(result: IDKitResult) {
  const firstResponse = getFirstResponse(result);

  if (
    typeof firstResponse.nullifier === "string" &&
    firstResponse.nullifier.length > 0
  ) {
    return firstResponse.nullifier;
  }

  if (
    Array.isArray(firstResponse.session_nullifier) &&
    typeof firstResponse.session_nullifier[0] === "string" &&
    firstResponse.session_nullifier[0].length > 0
  ) {
    return firstResponse.session_nullifier[0];
  }

  throw new Error("World ID verification did not include a nullifier.");
}

function toRPContext(
  signature: {
    createdAt: number;
    expiresAt: number;
    nonce: string;
    sig: string;
  },
  rpId: string,
): WorldIdRPContext {
  return {
    created_at: signature.createdAt,
    expires_at: signature.expiresAt,
    nonce: signature.nonce,
    rp_id: rpId,
    signature: signature.sig,
  };
}

function encodeReceiptPayload(payload: WorldIdReceiptPayload) {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodeReceiptPayload(value: string) {
  return JSON.parse(
    Buffer.from(value, "base64url").toString("utf8"),
  ) as WorldIdReceiptPayload;
}

function signReceipt(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function isWorldIdVerifyPayload(
  value: unknown,
): value is WorldIdVerifyPayload {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.rpId === "string" &&
    value.rpId.length > 0 &&
    (value.walletAddress === undefined ||
      typeof value.walletAddress === "string") &&
    isWorldIdResult(value.idkitResponse)
  );
}

export function isWorldIdActionInput(
  value: unknown,
): value is Pick<GenerateWorldIdRpContextInput, "action"> {
  return isRecord(value) && typeof value.action === "string" && value.action.length > 0;
}

export function generateWorldIdRpContext(
  input: GenerateWorldIdRpContextInput,
): ServiceResult<GenerateWorldIdRpContextData> {
  try {
    if (!input.action) {
      return createServiceError("INVALID_ACTION", "A World ID action is required.");
    }

    if (!input.rpId) {
      return createServiceError(
        "INVALID_RP_ID",
        "A World ID relying-party id is required.",
      );
    }

    if (!input.rpSigningKey) {
      return createServiceError(
        "WORLD_ID_NOT_CONFIGURED",
        "A World ID relying-party signing key is required.",
      );
    }

    const signature = signRequest({
      action: input.action,
      signingKeyHex: input.rpSigningKey,
    });

    return createServiceSuccess({
      action: input.action,
      rpContext: toRPContext(signature, input.rpId),
    });
  } catch (error) {
    return createServiceError(
      "RP_CONTEXT_GENERATION_FAILED",
      getErrorMessage(error, "Failed to generate the World ID RP context."),
    );
  }
}

export function createPendingWorldIdConnectionStatus(
  requestId?: string,
  message = DEFAULT_PENDING_WORLD_ID_MESSAGE,
): ServiceResult<WorldIdConnectionStatus> {
  return createServiceSuccess({
    ...(requestId ? { requestId } : {}),
    message,
    status: "pending",
  });
}

export function createVerifiedWorldIdConnectionStatus(
  verification: WorldIdVerificationRecord,
  requestId?: string,
): ServiceResult<WorldIdConnectionStatus> {
  return createServiceSuccess({
    ...(requestId ? { requestId } : {}),
    message: "World ID verification completed successfully.",
    nullifierHash: verification.nullifierHash,
    status: "verified",
    verificationLevel: verification.verificationLevel,
    verifiedAt: verification.verifiedAt,
  });
}

export async function verifyWorldIdProof(
  input: WorldIdVerifyPayload,
): Promise<ServiceResult<WorldIdVerificationRecord>> {
  try {
    if (!input.rpId) {
      return createServiceError(
        "INVALID_RP_ID",
        "A World ID relying-party id is required.",
      );
    }

    if (!isWorldIdResult(input.idkitResponse)) {
      return createServiceError(
        "INVALID_PROOF_PAYLOAD",
        "The supplied World ID proof payload is malformed.",
      );
    }

    const fetchImpl = input.fetchImpl ?? fetch;
    const endpointBaseUrl =
      input.verifyEndpointBaseUrl?.replace(/\/$/, "") ??
      DEFAULT_VERIFY_ENDPOINT_BASE_URL;
    const response = await fetchImpl(`${endpointBaseUrl}/verify/${input.rpId}`, {
      body: JSON.stringify(input.idkitResponse),
      headers: {
        "Content-Type": "application/json",
        "User-Agent": input.userAgent ?? DEFAULT_USER_AGENT,
      },
      method: "POST",
    });

    const result = (await response.json().catch(() => null)) as
      | {
          detail?: string;
          message?: string;
          success?: boolean;
        }
      | null;

    if (!response.ok || !result?.success) {
      return createServiceError(
        "INVALID_PROOF",
        result?.detail ??
          result?.message ??
          "World ID proof verification failed.",
        result ?? undefined,
      );
    }

    const action = getWorldProofAction(input.idkitResponse) ?? input.fallbackAction;

    if (!action) {
      return createServiceError(
        "MISSING_ACTION",
        "The World ID proof did not include an action, and no fallback action was supplied.",
      );
    }

    return createServiceSuccess({
      action,
      nullifierHash: getWorldProofNullifier(input.idkitResponse),
      verificationLevel: getWorldProofIdentifier(input.idkitResponse),
      verifiedAt: new Date().toISOString(),
    });
  } catch (error) {
    return createServiceError(
      "WORLD_ID_VERIFY_FAILED",
      getErrorMessage(error, "Unexpected World ID verification failure."),
    );
  }
}

export function createWorldIdVerificationReceipt(
  payload: WorldIdReceiptPayload,
  secret: string,
): ServiceResult<string> {
  try {
    if (!secret) {
      return createServiceError(
        "RECEIPT_SECRET_MISSING",
        "A receipt secret is required to sign the verification receipt.",
      );
    }

    if (
      !payload.action ||
      !payload.nullifierHash ||
      !payload.verifiedAt ||
      (payload.walletAddress !== undefined &&
        typeof payload.walletAddress !== "string")
    ) {
      return createServiceError(
        "INVALID_RECEIPT_PAYLOAD",
        "The verification receipt payload is malformed.",
      );
    }

    const encodedPayload = encodeReceiptPayload(payload);
    const signature = signReceipt(encodedPayload, secret);

    return createServiceSuccess(`${encodedPayload}.${signature}`);
  } catch (error) {
    return createServiceError(
      "RECEIPT_CREATION_FAILED",
      getErrorMessage(error, "Failed to create a verification receipt."),
    );
  }
}

export function verifyWorldIdVerificationReceipt(
  receipt: string,
  secret: string,
): ServiceResult<WorldIdReceiptPayload> {
  try {
    if (!secret) {
      return createServiceError(
        "RECEIPT_SECRET_MISSING",
        "A receipt secret is required to verify the receipt.",
      );
    }

    const [encodedPayload, signature] = receipt.split(".");

    if (!encodedPayload || !signature) {
      return createServiceError(
        "INVALID_RECEIPT",
        "The verification receipt is malformed.",
      );
    }

    const expectedSignature = signReceipt(encodedPayload, secret);
    const signatureBuffer = Buffer.from(signature, "utf8");
    const expectedBuffer = Buffer.from(expectedSignature, "utf8");

    if (
      signatureBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(signatureBuffer, expectedBuffer)
    ) {
      return createServiceError(
        "INVALID_RECEIPT_SIGNATURE",
        "The verification receipt signature is invalid.",
      );
    }

    const payload = decodeReceiptPayload(encodedPayload);

    if (
      typeof payload.action !== "string" ||
      typeof payload.nullifierHash !== "string" ||
      typeof payload.verifiedAt !== "string" ||
      (payload.walletAddress !== undefined &&
        typeof payload.walletAddress !== "string")
    ) {
      return createServiceError(
        "INVALID_RECEIPT_PAYLOAD",
        "The verification receipt payload is invalid.",
      );
    }

    return createServiceSuccess(payload);
  } catch (error) {
    return createServiceError(
      "RECEIPT_VERIFICATION_FAILED",
      getErrorMessage(error, "Failed to verify the receipt."),
    );
  }
}
