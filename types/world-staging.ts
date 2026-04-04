import type { IDKitResult, RpContext } from "@worldcoin/idkit-core";

export interface RPSignatureRequest {
  action: string;
}

export interface RPSignatureResponse {
  created_at: number;
  expires_at: number;
  nonce: string;
  sig: string;
}

export interface VerifyProofRequest {
  idkitResponse: IDKitResult;
  rp_id: string;
}

export interface VerifyProofResult {
  detail?: string;
  message?: string;
  success?: boolean;
}

export interface SimulatorFlowConfig {
  action: string;
  appId: `app_${string}`;
  environment: "staging" | "production";
  rpContext: RpContext;
}

export type SimulatorStatus = "idle" | "waiting" | "success" | "error";
