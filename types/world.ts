import type { IDKitResult } from "@worldcoin/idkit-core";

export interface RPContext {
  created_at: number;
  expires_at: number;
  nonce: string;
  rp_id: string;
  signature: string;
}

export interface RPContextRequest {
  action: string;
}

export interface RPContextResponse {
  action: string;
  rpContext: RPContext;
}

export interface WorldVerifyPayload {
  rp_id: string;
  idkitResponse: IDKitResult;
  walletAddress?: string;
}

export interface WorldVerificationRecord {
  action: string;
  nullifierHash: string;
  verifiedAt: string;
  verificationLevel: string;
}

export interface WorldVerifyResult {
  canClaim: boolean;
  receipt: string;
  verification: WorldVerificationRecord;
}
