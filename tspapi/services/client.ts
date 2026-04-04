import type { ServiceResult } from "../types/service";
import type {
  TspApiCheckoutSession,
  TspApiCheckoutSessionOptions,
  TspApiClient,
  TspApiClientOptions,
  TspApiClaimOptions,
  TspApiConnectOptions,
  TspApiHealthData,
  TspApiPayOptions,
  TspApiVerifyOptions,
  VerifyWorldIdOptions,
  WalletConnectionOptions,
  WorldIdCallbackOptions,
  WorldIdVerificationOptions,
} from "../types/client";
import { createServiceError } from "../utils/service-result";
import { clearWalletConnectSession, inspectWalletConnectSession, sanitizeWalletConnectSession } from "./wallet-connect-service";
import { claim, connect, connectWallet, getCheckoutSession, pay, verifyWorldId } from "./api-client";

function mergeWorldIdOptions(
  defaults: TspApiClientOptions["worldId"],
  overrides: false | WorldIdVerificationOptions | undefined,
  signal?: AbortSignal,
) {
  if (overrides === false) {
    return false;
  }

  return {
    ...(defaults ?? {}),
    ...(overrides ?? {}),
    ...(signal ? { signal } : {}),
  };
}

function mergeCallbacks(
  defaults: TspApiClientOptions,
  overrides?: WorldIdCallbackOptions,
): WorldIdCallbackOptions {
  return {
    onWorldIdRequest: overrides?.onWorldIdRequest ?? defaults.onWorldIdRequest,
    onWorldIdStatus: overrides?.onWorldIdStatus ?? defaults.onWorldIdStatus,
  };
}

async function fetchServiceResult<T>(url: string): Promise<ServiceResult<T>> {
  const response = await fetch(url);
  const payload = (await response.json().catch(() => null)) as ServiceResult<T> | null;

  if (payload && typeof payload === "object" && "success" in payload) {
    return payload;
  }

  return createServiceError(
    "INVALID_SERVER_RESPONSE",
    `Unexpected server response (${response.status}).`,
  );
}

export function createClient(options: TspApiClientOptions = {}): TspApiClient {
  let connectedAddress: string | null = null;
  let lastNullifierHash: string | null = null;
  let internalAbortController: AbortController | null = null;

  function getApiBaseUrl(apiBaseUrlOverride?: string) {
    if (apiBaseUrlOverride) {
      return apiBaseUrlOverride;
    }

    if (options.apiBaseUrl) {
      return options.apiBaseUrl;
    }

    if (
      typeof window !== "undefined" &&
      typeof window.location !== "undefined" &&
      /^https?:$/.test(window.location.protocol)
    ) {
      return `${window.location.origin}/api`;
    }

    return "http://localhost:3001/api";
  }

  function createVerificationSignal(signal?: AbortSignal) {
    if (signal) {
      return signal;
    }

    internalAbortController = new AbortController();
    return internalAbortController.signal;
  }

  function clearVerificationSignal(signal?: AbortSignal) {
    if (!internalAbortController || !signal) {
      return;
    }

    if (internalAbortController.signal === signal) {
      internalAbortController = null;
    }
  }

  async function connectWalletOnly(connectOptions?: WalletConnectionOptions) {
    const result = await connectWallet({
      apiKey: connectOptions?.apiKey ?? options.apiKey,
      apiBaseUrl: connectOptions?.apiBaseUrl ?? getApiBaseUrl(connectOptions?.apiBaseUrl),
      callerUrl: connectOptions?.callerUrl ?? options.callerUrl,
      storeId: connectOptions?.storeId ?? options.storeId,
      walletConnectProjectId:
        connectOptions?.walletConnectProjectId ?? options.walletConnectProjectId,
    });

    if (result.success) {
      connectedAddress = result.data.address;
    }

    return result;
  }

  async function verifyHumanOnly(verifyOptions?: TspApiVerifyOptions) {
    const address = verifyOptions?.address ?? connectedAddress;

    if (!address) {
      return createServiceError<{
        nullifierHash: string;
        verificationLevel?: string;
        verifiedAt?: string;
      }>("ADDRESS_REQUIRED", "Connect a wallet before starting World ID verification.");
    }

    const signal = createVerificationSignal(verifyOptions?.signal);

    try {
      const result = await verifyWorldId(address, {
        apiKey: verifyOptions?.apiKey ?? options.apiKey,
        ...mergeCallbacks(options, verifyOptions),
        ...mergeWorldIdOptions(options.worldId, verifyOptions, signal),
        apiBaseUrl: getApiBaseUrl(verifyOptions?.apiBaseUrl),
        callerUrl: verifyOptions?.callerUrl ?? options.callerUrl,
        storeId: verifyOptions?.storeId ?? options.storeId,
      } as VerifyWorldIdOptions);

      if (result.success) {
        lastNullifierHash = result.data.nullifierHash;
      }

      return result;
    } finally {
      clearVerificationSignal(signal);
    }
  }

  async function connectAndVerify(connectOptions?: TspApiConnectOptions) {
    const signal =
      connectOptions?.worldId === false
        ? undefined
        : createVerificationSignal(connectOptions?.worldId?.signal);

    try {
      const result = await connect({
        apiKey: connectOptions?.apiKey ?? options.apiKey,
        ...mergeCallbacks(options, connectOptions),
        apiBaseUrl: getApiBaseUrl(connectOptions?.apiBaseUrl),
        callerUrl: connectOptions?.callerUrl ?? options.callerUrl,
        storeId: connectOptions?.storeId ?? options.storeId,
        walletConnectProjectId:
          connectOptions?.walletConnectProjectId ?? options.walletConnectProjectId,
        worldId:
          connectOptions?.worldId === false
            ? false
            : mergeWorldIdOptions(options.worldId, connectOptions?.worldId, signal),
      });

      if (result.success) {
        connectedAddress = result.data.address;
        if (result.data.nullifierHash) {
          lastNullifierHash = result.data.nullifierHash;
        }
      }

      return result;
    } finally {
      clearVerificationSignal(signal);
    }
  }

  async function loadCheckoutSession(
    checkoutOptions?: TspApiCheckoutSessionOptions,
  ) {
    return getCheckoutSession({
      address: checkoutOptions?.address ?? connectedAddress ?? undefined,
      apiBaseUrl: getApiBaseUrl(checkoutOptions?.apiBaseUrl),
      apiKey: checkoutOptions?.apiKey ?? options.apiKey,
      callerUrl: checkoutOptions?.callerUrl ?? options.callerUrl,
      storeId: checkoutOptions?.storeId ?? options.storeId,
    });
  }

  async function claimOffer(claimOptions?: TspApiClaimOptions) {
    const address = claimOptions?.address ?? connectedAddress;

    if (!address) {
      return createServiceError<{
        checkout: TspApiCheckoutSession;
        store: { id: string; name: string };
      }>("ADDRESS_REQUIRED", "Connect a wallet before calling claim().");
    }

    return claim(address, {
      apiBaseUrl: getApiBaseUrl(claimOptions?.apiBaseUrl),
      apiKey: claimOptions?.apiKey ?? options.apiKey,
      callerUrl: claimOptions?.callerUrl ?? options.callerUrl,
      storeId: claimOptions?.storeId ?? options.storeId,
    });
  }

  return {
    cancelVerification() {
      internalAbortController?.abort();
      internalAbortController = null;
    },
    claim: claimOffer,
    clearWalletSession(clearOptions) {
      return clearWalletConnectSession(clearOptions);
    },
    config: Object.freeze({ ...options }),
    connectAndVerify,
    connectWallet: connectWalletOnly,
    getCheckoutSession: loadCheckoutSession,
    getState() {
      return {
        address: connectedAddress,
        nullifierHash: lastNullifierHash,
      };
    },
    health(apiBaseUrlOverride) {
      return fetchServiceResult<TspApiHealthData>(
        `${getApiBaseUrl(apiBaseUrlOverride)}/health`,
      );
    },
    inspectWalletSession() {
      return inspectWalletConnectSession();
    },
    pay(payOptions?: TspApiPayOptions) {
      const address = payOptions?.address ?? connectedAddress;

      if (!address) {
        return Promise.resolve(
          createServiceError<{ amount: string; txHash: string }>(
            "ADDRESS_REQUIRED",
            "Connect a wallet before calling pay().",
          ),
        );
      }

      return pay(address, payOptions?.amount ?? "0.01", {
        apiKey: payOptions?.apiKey ?? options.apiKey,
        apiBaseUrl: getApiBaseUrl(payOptions?.apiBaseUrl),
        callerUrl: payOptions?.callerUrl ?? options.callerUrl,
        recipientAddress: payOptions?.recipientAddress,
        storeId: payOptions?.storeId ?? options.storeId,
      });
    },
    sanitizeWalletSession() {
      return sanitizeWalletConnectSession();
    },
    verifyHuman: verifyHumanOnly,
  };
}
