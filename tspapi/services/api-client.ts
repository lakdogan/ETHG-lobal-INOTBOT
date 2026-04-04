import { ethers } from "ethers";
import { EthereumProvider } from "@walletconnect/ethereum-provider";

import type { ServiceResult } from "../types/service";
import type {
  ConnectOptions,
  PayOptions,
  TspApiCheckoutSession,
  VerifyWorldIdOptions,
  WalletConnectionOptions,
  WorldIdCallbackOptions,
  WorldIdRequestEventDetail,
  WorldIdStatusEventDetail,
} from "../types/client";
import { createServiceError, createServiceSuccess } from "../utils/service-result";
import { sanitizeWalletConnectSession } from "./wallet-connect-service";
import {
  WORLD_ID_SIMULATOR_URL,
  createWorldIdRequest,
  getWorldIdOpenUrl,
  requiresManualWorldIdHandoff,
} from "./world-id-request";

declare global {
  interface Window {
    connectedAddress?: string;
    ethereum?: any;
  }
}

const DEFAULT_API_BASE_URL = "http://localhost:3001/api";
const DEFAULT_WALLETCONNECT_PROJECT_ID = "6990a45779cb3db405a97e5640bdc5f0";

type WalletConnectProviderInstance = Awaited<
  ReturnType<typeof EthereumProvider.init>
>;

interface PrepareWorldIdResponse {
  action: string;
  appId: `app_${string}`;
  environment: "staging" | "production";
  rpContext: {
    created_at: number;
    expires_at: number;
    nonce: string;
    rp_id: string;
    signature: string;
  };
}

interface WorldIdConnectResponse {
  nullifierHash: string;
  verificationLevel?: string;
  verifiedAt?: string;
}

interface WorldIdStatusResponse {
  connected: boolean;
  nullifierHash: string | null;
}

type BrowserEthereumProvider = NonNullable<Window["ethereum"]>;

let provider: BrowserEthereumProvider | WalletConnectProviderInstance | null = null;
let walletConnectProvider: WalletConnectProviderInstance | null = null;

function getDefaultApiBaseUrl() {
  if (
    typeof window !== "undefined" &&
    typeof window.location !== "undefined" &&
    /^https?:$/.test(window.location.protocol)
  ) {
    return `${window.location.origin}/api`;
  }

  return DEFAULT_API_BASE_URL;
}

function getApiBaseUrl(options?: { apiBaseUrl?: string }) {
  return options?.apiBaseUrl ?? getDefaultApiBaseUrl();
}

function getCallerUrl(options?: { callerUrl?: string }) {
  if (options?.callerUrl) {
    return options.callerUrl;
  }

  if (
    typeof window !== "undefined" &&
    typeof window.location !== "undefined" &&
    /^https?:$/.test(window.location.protocol)
  ) {
    return window.location.href;
  }

  return undefined;
}

function hasStoreSecurityContext(options?: {
  apiKey?: string;
  callerUrl?: string;
  storeId?: string;
}) {
  return Boolean(options?.apiKey && options?.storeId && getCallerUrl(options));
}

function getStoreSecurityHeaders(options?: {
  apiKey?: string;
  callerUrl?: string;
  storeId?: string;
}): Record<string, string> {
  const callerUrl = getCallerUrl(options);

  if (!options?.apiKey || !options?.storeId || !callerUrl) {
    return {};
  }

  return {
    "x-tspapi-api-key": options.apiKey,
    "x-tspapi-caller-url": callerUrl,
    "x-tspapi-store-id": options.storeId,
  };
}

function normalizeWalletAddress(value: string) {
  const match = value.match(/0x[a-fA-F0-9]{40}$/);
  return match ? match[0] : value;
}

function isSuccessResult<T>(
  result: ServiceResult<T>,
): result is { success: true; data: T; error: null } {
  return result.success === true;
}

function dispatchBrowserEvent<T>(name: string, detail: T) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new CustomEvent(name, { detail }));
}

function emitWorldIdRequest(
  detail: WorldIdRequestEventDetail,
  callbacks?: WorldIdCallbackOptions,
) {
  dispatchBrowserEvent("tspapi:worldid-request", detail);
  callbacks?.onWorldIdRequest?.(detail);
}

function emitWorldIdStatus(
  detail: WorldIdStatusEventDetail,
  callbacks?: WorldIdCallbackOptions,
) {
  dispatchBrowserEvent("tspapi:worldid-status", detail);
  callbacks?.onWorldIdStatus?.(detail);
}

async function parseServiceResult<T>(response: Response): Promise<ServiceResult<T>> {
  const payload = (await response.json().catch(() => null)) as ServiceResult<T> | null;

  if (payload && typeof payload === "object" && "success" in payload) {
    return payload;
  }

  return createServiceError(
    "INVALID_SERVER_RESPONSE",
    `Unexpected server response (${response.status}).`,
  );
}

async function initWalletConnect(projectId: string) {
  if (!walletConnectProvider) {
    walletConnectProvider = await EthereumProvider.init({
      projectId,
      chains: [1],
      showQrModal: true,
      methods: ["eth_requestAccounts", "eth_sendTransaction", "personal_sign"],
      events: ["accountsChanged", "chainChanged"],
    });
  }

  provider = walletConnectProvider;
  return walletConnectProvider;
}

async function signPersonalMessage(
  activeProvider: BrowserEthereumProvider | WalletConnectProviderInstance,
  address: string,
  message: string,
) {
  try {
    return (await activeProvider.request({
      method: "personal_sign",
      params: [message, address],
    })) as string;
  } catch (firstError) {
    try {
      return (await activeProvider.request({
        method: "personal_sign",
        params: [address, message],
      })) as string;
    } catch {
      throw firstError;
    }
  }
}

async function requestWalletHandshake(
  address: string,
  message: string,
  signature: string,
  apiBaseUrl: string,
  options?: WalletConnectionOptions,
) {
  const response = await fetch(
    `${apiBaseUrl}${hasStoreSecurityContext(options) ? "/public/connect" : "/connect"}`,
    {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getStoreSecurityHeaders(options),
    },
    body: JSON.stringify({
      address,
      callerUrl: getCallerUrl(options),
      message,
      signature,
      storeId: options?.storeId,
    }),
  });

  return parseServiceResult<{ address: string }>(response);
}

async function prepareWorldId(
  address: string,
  apiBaseUrl: string,
  options?: VerifyWorldIdOptions,
) {
  const action = options?.action || "connect";
  const response = await fetch(
    `${apiBaseUrl}${hasStoreSecurityContext(options) ? "/public/worldid/prepare" : "/worldid/prepare"}?action=${encodeURIComponent(action)}&address=${encodeURIComponent(address)}${options?.storeId ? `&storeId=${encodeURIComponent(options.storeId)}` : ""}${getCallerUrl(options) ? `&callerUrl=${encodeURIComponent(getCallerUrl(options) ?? "")}` : ""}`,
    {
      headers: {
        ...getStoreSecurityHeaders(options),
      },
    },
  );

  return parseServiceResult<PrepareWorldIdResponse>(response);
}

function getWorldIdErrorMessage(error: unknown) {
  if (error instanceof DOMException && error.name === "AbortError") {
    return "World ID verification was cancelled.";
  }

  if (typeof error === "string") {
    switch (error) {
      case "timeout":
        return "World ID verification timed out. If you are using staging, paste the QR/connect data into simulator.worldcoin.org and complete the flow before retrying.";
      case "cancelled":
        return "World ID verification was cancelled.";
      case "connection_failed":
        return "World ID could not connect to the verification request. If you are using staging, open simulator.worldcoin.org and paste the QR/connect data.";
      case "user_rejected":
        return "The user rejected the World ID verification request.";
      case "verification_rejected":
        return "World ID rejected the verification request.";
      case "invalid_network":
        return "World ID reported an invalid network or environment configuration.";
      default:
        return `World ID verification failed (${error}).`;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }

  return "World ID verification was interrupted.";
}

async function sleepWithAbort(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("The operation was aborted.", "AbortError"));
      return;
    }

    const timeoutId = window.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      window.clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onAbort);
      reject(new DOMException("The operation was aborted.", "AbortError"));
    };

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function getWorldIdBackendStatus(
  address: string,
  apiBaseUrl: string,
  options?: VerifyWorldIdOptions,
): Promise<ServiceResult<WorldIdStatusResponse>> {
  const response = await fetch(
    `${apiBaseUrl}${hasStoreSecurityContext(options) ? "/public/worldid/status" : "/worldid/status"}?address=${encodeURIComponent(address)}${options?.storeId ? `&storeId=${encodeURIComponent(options.storeId)}` : ""}${getCallerUrl(options) ? `&callerUrl=${encodeURIComponent(getCallerUrl(options) ?? "")}` : ""}`,
    {
      headers: {
        ...getStoreSecurityHeaders(options),
      },
    },
  );

  return parseServiceResult<WorldIdStatusResponse>(response);
}

function ensureSecureStoreContext<T>(options?: {
  apiKey?: string;
  callerUrl?: string;
  storeId?: string;
}) {
  if (!hasStoreSecurityContext(options)) {
    return createServiceError<T>(
      "STORE_SECURITY_REQUIRED",
      "This action requires storeId, apiKey, and callerUrl so the backend can validate the merchant request.",
    );
  }

  return null;
}

function getWorldIdPhaseMessage(
  phase: WorldIdStatusEventDetail["phase"],
  environment: "staging" | "production",
) {
  switch (phase) {
    case "waiting_for_connection":
      return environment === "staging"
        ? "Waiting for the simulator to connect to the World ID request."
        : "Waiting for the World ID client to connect.";
    case "awaiting_confirmation":
      return "World ID connected. Awaiting confirmation in the verification client.";
    case "backend_polling":
      return "Verification proof received. Finalizing with the backend.";
    case "verified":
      return "World ID verification completed successfully.";
    case "failed":
      return "World ID verification failed.";
    case "timeout":
      return "World ID verification timed out.";
    case "cancelled":
      return "World ID verification was cancelled.";
    default:
      return "World ID status updated.";
  }
}

async function waitForWorldIdCompletion(
  request: Awaited<ReturnType<typeof createWorldIdRequest>>,
  address: string,
  apiBaseUrl: string,
  environment: "staging" | "production",
  options?: VerifyWorldIdOptions,
): Promise<ServiceResult<WorldIdConnectResponse>> {
  const pollIntervalMs =
    typeof options?.pollIntervalMs === "number" ? options.pollIntervalMs : 3_000;
  const timeoutMs =
    typeof options?.timeoutMs === "number" ? options.timeoutMs : 300_000;
  const signal = options?.signal;
  const requestId = request.requestId;
  const expiresAt = Date.now() + timeoutMs;
  const callbacks: WorldIdCallbackOptions = {
    onWorldIdRequest: options?.onWorldIdRequest,
    onWorldIdStatus: options?.onWorldIdStatus,
  };

  while (Date.now() < expiresAt) {
    if (signal?.aborted) {
      emitWorldIdStatus(
        {
          environment,
          message: getWorldIdPhaseMessage("cancelled", environment),
          phase: "cancelled",
          requestId,
        },
        callbacks,
      );

      return createServiceError(
        "WORLD_ID_CANCELLED",
        "World ID verification was cancelled.",
        "cancelled",
      );
    }

    const backendStatusResult = await getWorldIdBackendStatus(address, apiBaseUrl, options).catch(
      () => null,
    );

    if (
      options?.requireFreshProof !== true &&
      backendStatusResult?.success &&
      backendStatusResult.data.connected &&
      backendStatusResult.data.nullifierHash
    ) {
      emitWorldIdStatus(
        {
          backendConnected: true,
          backendNullifierHash: backendStatusResult.data.nullifierHash,
          environment,
          message: getWorldIdPhaseMessage("verified", environment),
          phase: "verified",
          requestId,
        },
        callbacks,
      );

      return createServiceSuccess({
        nullifierHash: backendStatusResult.data.nullifierHash,
      });
    }

    const requestStatus = await request.pollOnce();

    if (requestStatus.type === "failed") {
      emitWorldIdStatus(
        {
          backendConnected: backendStatusResult?.success
            ? backendStatusResult.data.connected
            : undefined,
          backendNullifierHash: backendStatusResult?.success
            ? backendStatusResult.data.nullifierHash
            : undefined,
          environment,
          message: getWorldIdErrorMessage(requestStatus.error),
          phase: "failed",
          requestId,
        },
        callbacks,
      );

      return createServiceError(
        "WORLD_ID_FAILED",
        getWorldIdErrorMessage(requestStatus.error),
        requestStatus.error,
      );
    }

    if (requestStatus.type === "confirmed" && requestStatus.result) {
      emitWorldIdStatus(
        {
          backendConnected: backendStatusResult?.success
            ? backendStatusResult.data.connected
            : undefined,
          backendNullifierHash: backendStatusResult?.success
            ? backendStatusResult.data.nullifierHash
            : undefined,
          environment,
          message: getWorldIdPhaseMessage("backend_polling", environment),
          phase: "backend_polling",
          requestId,
        },
        callbacks,
      );

      const verifyResponse = await fetch(
        `${apiBaseUrl}${hasStoreSecurityContext(options) ? "/public/worldid/connect" : "/worldid/connect"}`,
        {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getStoreSecurityHeaders(options),
        },
        body: JSON.stringify({
          address,
          callerUrl: getCallerUrl(options),
          idkitResult: requestStatus.result,
          storeId: options?.storeId,
        }),
      });
      const verifyResult =
        await parseServiceResult<WorldIdConnectResponse>(verifyResponse);

      if (!verifyResult.success) {
        emitWorldIdStatus(
          {
            environment,
            message: verifyResult.error.message,
            phase: "failed",
            requestId,
          },
          callbacks,
        );

        return verifyResult;
      }

      emitWorldIdStatus(
        {
          backendConnected: true,
          backendNullifierHash: verifyResult.data.nullifierHash,
          environment,
          message: getWorldIdPhaseMessage("verified", environment),
          phase: "verified",
          requestId,
        },
        callbacks,
      );

      return verifyResult;
    }

    const currentPhase =
      requestStatus.type === "confirmed"
        ? "backend_polling"
        : requestStatus.type;

    emitWorldIdStatus(
      {
        backendConnected: backendStatusResult?.success
          ? backendStatusResult.data.connected
          : undefined,
        backendNullifierHash: backendStatusResult?.success
          ? backendStatusResult.data.nullifierHash
          : undefined,
        environment,
        message: getWorldIdPhaseMessage(currentPhase, environment),
        phase: currentPhase,
        requestId,
      },
      callbacks,
    );

    await sleepWithAbort(pollIntervalMs, signal);
  }

  emitWorldIdStatus(
    {
      environment,
      message: getWorldIdPhaseMessage("timeout", environment),
      phase: "timeout",
      requestId: request.requestId,
    },
    callbacks,
  );

  return createServiceError(
    "WORLD_ID_TIMEOUT",
    "World ID verification timed out. If you are using staging, finish the simulator flow and then try again.",
    "timeout",
  );
}

async function runWalletHandshake(
  activeProvider: BrowserEthereumProvider | WalletConnectProviderInstance,
  apiBaseUrl: string,
  options?: WalletConnectionOptions,
) {
  const accounts = (await activeProvider.request({
    method: "eth_requestAccounts",
  })) as string[];
  const address = normalizeWalletAddress(accounts[0] || "");

  if (!address) {
    return createServiceError<{ address: string }>(
      "NO_ACCOUNTS",
      "No wallet address was returned.",
    );
  }

  const message = `Connect wallet: ${address}`;
  const signature = await signPersonalMessage(activeProvider, address, message);
  const handshakeResult = await requestWalletHandshake(
    address,
    message,
    signature,
    apiBaseUrl,
    options,
  );

  if (!handshakeResult.success) {
    return handshakeResult;
  }

  if (typeof window !== "undefined") {
    window.connectedAddress = address;
  }

  return createServiceSuccess({ address });
}

export async function connectWallet(
  options?: WalletConnectionOptions,
): Promise<ServiceResult<{ address: string }>> {
  const apiBaseUrl = getApiBaseUrl(options);

  if (typeof window !== "undefined" && window.ethereum) {
    try {
      provider = window.ethereum;
      return await runWalletHandshake(window.ethereum, apiBaseUrl, options);
    } catch (error) {
      return createServiceError("WALLET_ERROR", (error as Error).message, error);
    }
  }

  try {
    const sanitizationResult = await sanitizeWalletConnectSession();
    if (!sanitizationResult.success) {
      return sanitizationResult;
    }

    const wcProvider = await initWalletConnect(
      options?.walletConnectProjectId ?? DEFAULT_WALLETCONNECT_PROJECT_ID,
    );

    return await runWalletHandshake(wcProvider, apiBaseUrl, options);
  } catch (error) {
    return createServiceError("WALLET_ERROR", (error as Error).message, error);
  }
}

export async function verifyWorldId(
  address: string,
  options?: VerifyWorldIdOptions,
): Promise<ServiceResult<WorldIdConnectResponse>> {
  const apiBaseUrl = getApiBaseUrl(options);
  const prepareResult = await prepareWorldId(address, apiBaseUrl, options);

  if (!prepareResult.success) {
    return prepareResult;
  }

  const callbacks: WorldIdCallbackOptions = {
    onWorldIdRequest: options?.onWorldIdRequest,
    onWorldIdStatus: options?.onWorldIdStatus,
  };

  try {
    const request = await createWorldIdRequest({
      action: prepareResult.data.action,
      appId: prepareResult.data.appId,
      environment: prepareResult.data.environment,
      rpContext: prepareResult.data.rpContext,
      signal: address,
    });

    const connectUrl = request.connectorURI || null;
    const openUrl = connectUrl
      ? getWorldIdOpenUrl(connectUrl, prepareResult.data.environment)
      : null;
    const simulatorUrl =
      requiresManualWorldIdHandoff(prepareResult.data.environment)
        ? WORLD_ID_SIMULATOR_URL
        : null;
    const statusUrl =
      `${apiBaseUrl}${hasStoreSecurityContext(options) ? "/public/worldid/status" : "/worldid/status"}?address=${encodeURIComponent(address)}`;

    emitWorldIdRequest(
      {
        connectUrl,
        environment: prepareResult.data.environment,
        openUrl,
        requestId: request.requestId,
        simulatorUrl,
        statusUrl,
      },
      callbacks,
    );

    if (connectUrl && prepareResult.data.environment === "staging" && navigator?.clipboard) {
      await navigator.clipboard.writeText(connectUrl).catch(() => undefined);
    }

    if (openUrl && options?.autoOpen !== false) {
      window.open(openUrl, "_blank", "noopener,noreferrer");
    }

    return await waitForWorldIdCompletion(
      request,
      address,
      apiBaseUrl,
      prepareResult.data.environment,
      options,
    );
  } catch (error) {
    return createServiceError(
      "WORLD_ID_FAILED",
      getWorldIdErrorMessage(error),
      error,
    );
  }
}

export async function connect(
  options?: ConnectOptions,
): Promise<ServiceResult<{ address: string; nullifierHash?: string }>> {
  const walletResult = await connectWallet(options);

  if (!isSuccessResult(walletResult)) {
    return walletResult;
  }

  if (options?.worldId === false) {
    return createServiceSuccess({ address: walletResult.data.address });
  }

  const worldIdResult = await verifyWorldId(walletResult.data.address, {
    apiKey: options?.apiKey,
    apiBaseUrl: options?.apiBaseUrl,
    callerUrl: options?.callerUrl,
    onWorldIdRequest: options?.onWorldIdRequest,
    onWorldIdStatus: options?.onWorldIdStatus,
    storeId: options?.storeId,
    ...(options?.worldId ?? {}),
  });

  if (!isSuccessResult(worldIdResult)) {
    return worldIdResult;
  }

  return createServiceSuccess({
    address: walletResult.data.address,
    nullifierHash: worldIdResult.data.nullifierHash,
  });
}

export async function getCheckoutSession(
  options?: {
    address?: string;
    apiBaseUrl?: string;
    apiKey?: string;
    callerUrl?: string;
    storeId?: string;
  },
): Promise<ServiceResult<TspApiCheckoutSession>> {
  const secureContextError = ensureSecureStoreContext<TspApiCheckoutSession>(options);

  if (secureContextError) {
    return secureContextError;
  }

  const searchParams = new URLSearchParams({
    storeId: options?.storeId ?? "",
  });

  const callerUrl = getCallerUrl(options);

  if (options?.address) {
    searchParams.set("walletAddress", options.address);
  }

  if (callerUrl) {
    searchParams.set("callerUrl", callerUrl);
  }

  const response = await fetch(
    `${getApiBaseUrl(options)}/public/checkout/session?${searchParams.toString()}`,
    {
      headers: {
        ...getStoreSecurityHeaders(options),
      },
    },
  );

  return parseServiceResult<TspApiCheckoutSession>(response);
}

export async function claim(
  address: string,
  options?: {
    apiBaseUrl?: string;
    apiKey?: string;
    callerUrl?: string;
    storeId?: string;
  },
): Promise<ServiceResult<{ checkout: TspApiCheckoutSession; store: { id: string; name: string } }>> {
  const secureContextError = ensureSecureStoreContext<{
    checkout: TspApiCheckoutSession;
    store: { id: string; name: string };
  }>(options);

  if (secureContextError) {
    return secureContextError;
  }

  const normalizedAddress = normalizeWalletAddress(address);
  const response = await fetch(`${getApiBaseUrl(options)}/public/claim`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getStoreSecurityHeaders(options),
    },
    body: JSON.stringify({
      address: normalizedAddress,
      callerUrl: getCallerUrl(options),
      storeId: options?.storeId,
    }),
  });

  return parseServiceResult<{
    checkout: TspApiCheckoutSession;
    store: { id: string; name: string };
  }>(response);
}

export async function pay(
  address: string,
  amount = "0.01",
  options?: PayOptions,
): Promise<ServiceResult<{ txHash: string; amount: string }>> {
  try {
    if (!provider) {
      return createServiceError("NOT_CONNECTED", "Wallet not connected");
    }

    const normalizedAddress = normalizeWalletAddress(address);
    const recipientAddress = options?.recipientAddress ?? normalizedAddress;
    const ethersProvider = new ethers.BrowserProvider(provider);
    const signer = await ethersProvider.getSigner();

    const tx = await signer.sendTransaction({
      to: recipientAddress,
      value: ethers.parseEther(amount),
    });

    await tx.wait();

    const response = await fetch(
      `${getApiBaseUrl(options)}${hasStoreSecurityContext(options) ? "/public/pay" : "/pay"}`,
      {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getStoreSecurityHeaders(options),
      },
      body: JSON.stringify({
        address: normalizedAddress,
        amount,
        callerUrl: getCallerUrl(options),
        storeId: options?.storeId,
        txHash: tx.hash,
      }),
      });

    const result = await parseServiceResult<{ txHash: string; amount: string }>(response);

    if (!result.success) {
      return result;
    }

    return createServiceSuccess({ txHash: tx.hash, amount });
  } catch (error) {
    return createServiceError("PAY_ERROR", (error as Error).message, error);
  }
}
