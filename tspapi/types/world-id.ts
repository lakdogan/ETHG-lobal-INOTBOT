// import type { IDKitResult } from "@worldcoin/idkit-core";

export interface IDKitResult {
  protocol_version: string;
  responses: unknown[];
}

export interface WorldIdRPContext {
  created_at: number;
  expires_at: number;
  nonce: string;
  rp_id: string;
  signature: string;
}

export interface GenerateWorldIdRpContextInput {
  action: string;
  rpId: string;
  rpSigningKey: string;
}

export interface GenerateWorldIdRpContextData {
  action: string;
  rpContext: WorldIdRPContext;
}

export interface WorldIdVerifyPayload {
  fallbackAction?: string;
  fetchImpl?: typeof fetch;
  idkitResponse: IDKitResult;
  rpId: string;
  userAgent?: string;
  verifyEndpointBaseUrl?: string;
  walletAddress?: string;
}

export interface WorldIdVerificationRecord {
  action: string;
  nullifierHash: string;
  verificationLevel: string;
  verifiedAt: string;
}

export interface WorldIdReceiptPayload {
  action: string;
  nullifierHash: string;
  verifiedAt: string;
  walletAddress?: string;
}

export interface WorldIdVerifyRouteData {
  canClaim: boolean;
  receipt: string;
  verification: WorldIdVerificationRecord;
}
