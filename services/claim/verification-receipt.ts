import { createHmac, timingSafeEqual } from "node:crypto";

import { getServerEnv } from "@/lib/utils/env";

interface ReceiptPayload {
  action: string;
  nullifierHash: string;
  verifiedAt: string;
  walletAddress?: string;
}

function getReceiptSecret() {
  return (
    getServerEnv("CLAIM_RECEIPT_SECRET") ??
    getServerEnv("RP_SIGNING_KEY") ??
    getServerEnv("WORLD_RP_SIGNING_KEY") ??
    "humangate-dev-receipt-secret"
  );
}

function encodePayload(payload: ReceiptPayload) {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodePayload(value: string) {
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as ReceiptPayload;
}

function sign(value: string) {
  return createHmac("sha256", getReceiptSecret()).update(value).digest("base64url");
}

export function createVerificationReceipt(payload: ReceiptPayload) {
  const encodedPayload = encodePayload(payload);
  const signature = sign(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

export function verifyVerificationReceipt(receipt: string) {
  const [encodedPayload, signature] = receipt.split(".");

  if (!encodedPayload || !signature) {
    throw new Error("Verification receipt is malformed.");
  }

  const expectedSignature = sign(encodedPayload);

  if (
    !timingSafeEqual(
      Buffer.from(signature, "utf8"),
      Buffer.from(expectedSignature, "utf8"),
    )
  ) {
    throw new Error("Verification receipt signature is invalid.");
  }

  const payload = decodePayload(encodedPayload);

  if (
    !payload ||
    typeof payload.action !== "string" ||
    typeof payload.nullifierHash !== "string" ||
    typeof payload.verifiedAt !== "string"
  ) {
    throw new Error("Verification receipt payload is invalid.");
  }

  return payload;
}
