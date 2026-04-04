export { createClient } from "./services/client";
export { claim, connect, connectWallet, getCheckoutSession, pay, verifyWorldId } from "./services/api-client";
export { createQrCodeDataUrl, renderQrCodeToCanvas } from "./services/qr-code";
export {
  WORLD_ID_SIMULATOR_URL,
  createWorldIdRequest,
  getWorldIdBridgeUrl,
  getWorldIdOpenUrl,
} from "./services/world-id-request";
export {
  clearWalletConnectSession,
  inspectWalletConnectSession,
  sanitizeWalletConnectSession,
} from "./services/wallet-connect-service";

export type {
  ConnectOptions,
  PayOptions,
  TspApiClient,
  TspApiClientOptions,
  TspApiCheckoutSession,
  TspApiCheckoutSessionOptions,
  TspApiClaimOptions,
  TspApiConnectOptions,
  TspApiHealthData,
  TspApiPayOptions,
  TspApiVerifyOptions,
  VerifyWorldIdOptions,
  WalletConnectionOptions,
  WorldIdCallbackOptions,
  WorldIdRequestEventDetail,
  WorldIdStatusEventDetail,
  WorldIdVerificationOptions,
} from "./types/client";
export type { ServiceError, ServiceResult } from "./types/service";
