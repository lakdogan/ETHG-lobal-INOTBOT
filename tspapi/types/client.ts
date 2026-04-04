import type { ServiceResult } from "./service";
import type {
  ClearWalletConnectSessionData,
  ClearWalletConnectSessionOptions,
  SanitizeWalletConnectSessionData,
  WalletConnectSessionSnapshot,
} from "./wallet-connect";

export interface WorldIdRequestEventDetail {
  connectUrl: string | null;
  environment: "staging" | "production";
  openUrl: string | null;
  requestId: string;
  simulatorUrl: string | null;
  statusUrl: string;
}

export interface WorldIdStatusEventDetail {
  backendConnected?: boolean;
  backendNullifierHash?: string | null;
  environment: "staging" | "production";
  message: string;
  phase:
    | "waiting_for_connection"
    | "awaiting_confirmation"
    | "backend_polling"
    | "verified"
    | "failed"
    | "timeout"
    | "cancelled";
  requestId: string;
}

export interface TspApiCheckoutSession {
  amountLabel: string;
  chainLabel: string;
  claimState: "idle" | "claimed";
  customerLabel: string;
  id: string;
  limitPerWallet: number | null;
  optionType: "sale" | "giveaway";
  paymentState: "idle" | "paid";
  productId: string;
  productName: string;
  productUrl: string;
  productUrlPath: string;
  remainingLimit: number | null;
  saleType: "limited" | "permanent" | null;
  status: "awaiting_wallet" | "requires_world_id" | "ready";
  stockRemaining: number | null;
  storeId: string;
  tokenPrice: string | null;
  tokenSymbol: string | null;
  verificationState: "pending" | "verified";
  walletAddress: string | null;
  walletState: "idle" | "connected";
}

export interface WorldIdVerificationOptions {
  action?: string;
  autoOpen?: boolean;
  pollIntervalMs?: number;
  requireFreshProof?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface WorldIdCallbackOptions {
  onWorldIdRequest?: (detail: WorldIdRequestEventDetail) => void;
  onWorldIdStatus?: (detail: WorldIdStatusEventDetail) => void;
}

export interface MerchantSecurityOptions {
  apiKey?: string;
  apiBaseUrl?: string;
  callerUrl?: string;
  storeId?: string;
}

export interface WalletConnectionOptions extends MerchantSecurityOptions {
  walletConnectProjectId?: string;
}

export interface ConnectOptions
  extends WalletConnectionOptions,
    WorldIdCallbackOptions {
  worldId?: false | WorldIdVerificationOptions;
}

export interface VerifyWorldIdOptions
  extends WorldIdVerificationOptions,
    WorldIdCallbackOptions {
  apiBaseUrl?: string;
  apiKey?: string;
  callerUrl?: string;
  storeId?: string;
}

export interface PayOptions {
  apiBaseUrl?: string;
  apiKey?: string;
  callerUrl?: string;
  recipientAddress?: string;
  storeId?: string;
}

export interface TspApiClientOptions
  extends WalletConnectionOptions,
    WorldIdCallbackOptions {
  worldId?: Omit<WorldIdVerificationOptions, "signal">;
}

export interface TspApiConnectOptions
  extends WalletConnectionOptions,
    WorldIdCallbackOptions {
  worldId?: false | WorldIdVerificationOptions;
}

export interface TspApiVerifyOptions
  extends WorldIdVerificationOptions,
    WorldIdCallbackOptions {
  address?: string;
  apiBaseUrl?: string;
  apiKey?: string;
  callerUrl?: string;
  storeId?: string;
}

export interface TspApiPayOptions extends PayOptions {
  address?: string;
  amount?: string;
}

export interface TspApiCheckoutSessionOptions extends MerchantSecurityOptions {
  address?: string;
}

export interface TspApiClaimOptions extends MerchantSecurityOptions {
  address?: string;
}

export interface TspApiHealthData {
  ok: boolean;
  worldIdAppIdConfigured: boolean;
  worldIdRpIdConfigured: boolean;
  worldIdSigningKeyConfigured: boolean;
}

export interface TspApiClientState {
  address: string | null;
  nullifierHash: string | null;
}

export interface TspApiClient {
  cancelVerification: () => void;
  claim: (
    options?: TspApiClaimOptions,
  ) => Promise<ServiceResult<{ checkout: TspApiCheckoutSession; store: { id: string; name: string } }>>;
  clearWalletSession: (
    options?: ClearWalletConnectSessionOptions,
  ) => Promise<ServiceResult<ClearWalletConnectSessionData>>;
  config: Readonly<TspApiClientOptions>;
  connectAndVerify: (
    options?: TspApiConnectOptions,
  ) => Promise<ServiceResult<{ address: string; nullifierHash?: string }>>;
  connectWallet: (
    options?: WalletConnectionOptions,
  ) => Promise<ServiceResult<{ address: string }>>;
  getCheckoutSession: (
    options?: TspApiCheckoutSessionOptions,
  ) => Promise<ServiceResult<TspApiCheckoutSession>>;
  getState: () => TspApiClientState;
  health: (
    apiBaseUrlOverride?: string,
  ) => Promise<ServiceResult<TspApiHealthData>>;
  inspectWalletSession: () => Promise<ServiceResult<WalletConnectSessionSnapshot>>;
  pay: (
    options?: TspApiPayOptions,
  ) => Promise<ServiceResult<{ amount: string; txHash: string }>>;
  sanitizeWalletSession: () => Promise<ServiceResult<SanitizeWalletConnectSessionData>>;
  verifyHuman: (
    options?: TspApiVerifyOptions,
  ) => Promise<ServiceResult<{ nullifierHash: string; verificationLevel?: string; verifiedAt?: string }>>;
}
