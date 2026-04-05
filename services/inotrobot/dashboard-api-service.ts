import type { InotrobotBootstrapData } from "@/types/inotrobot/bootstrap";
import type { CheckoutSession, MerchantStore } from "@/types/inotrobot/domain";
import type { InotrobotStoreInput } from "@/types/inotrobot/simulator";

import {
  inotrobotError,
  inotrobotSuccess,
  type InotrobotServiceResult,
} from "./inotrobot-service-result";

const DEFAULT_TSPAPI_API_BASE_URL =
  process.env.NEXT_PUBLIC_TSPAPI_BASE_URL ??
  process.env.TSPAPI_BASE_URL ??
  "http://localhost:3001/api";

function getDashboardApiBaseUrl() {
  return DEFAULT_TSPAPI_API_BASE_URL.replace(/\/$/, "");
}

async function parseApiResult<T>(response: Response) {
  const payload = (await response.json().catch(() => null)) as
    | { success?: boolean; data?: T; error?: { code?: string; message?: string } }
    | null;

  if (payload?.success && payload.data) {
    return inotrobotSuccess(payload.data);
  }

  return inotrobotError<T>(
    payload?.error?.code ?? "API_ERROR",
    payload?.error?.message ??
      `Dashboard API request failed with status ${response.status}.`,
  );
}

export async function fetchInotrobotBootstrapFromApi(): Promise<
  InotrobotServiceResult<InotrobotBootstrapData>
> {
  try {
    const response = await fetch(`${getDashboardApiBaseUrl()}/dashboard/bootstrap`, {
      cache: "no-store",
    });

    return parseApiResult<InotrobotBootstrapData>(response);
  } catch (error) {
    return inotrobotError(
      "DASHBOARD_BOOTSTRAP_UNAVAILABLE",
      error instanceof Error
        ? error.message
        : "The dashboard API bootstrap request failed.",
    );
  }
}

export async function createDashboardStore(
  input: InotrobotStoreInput,
): Promise<InotrobotServiceResult<MerchantStore>> {
  try {
    const response = await fetch(`${getDashboardApiBaseUrl()}/dashboard/stores`, {
      body: JSON.stringify(input),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    return parseApiResult<MerchantStore>(response);
  } catch (error) {
    return inotrobotError(
      "CREATE_STORE_FAILED",
      error instanceof Error ? error.message : "Failed to create the store.",
    );
  }
}

export async function updateDashboardStore(
  storeId: string,
  input: InotrobotStoreInput,
): Promise<InotrobotServiceResult<MerchantStore>> {
  try {
    const response = await fetch(`${getDashboardApiBaseUrl()}/dashboard/stores/${storeId}`, {
      body: JSON.stringify(input),
      headers: { "Content-Type": "application/json" },
      method: "PUT",
    });

    return parseApiResult<MerchantStore>(response);
  } catch (error) {
    return inotrobotError(
      "UPDATE_STORE_FAILED",
      error instanceof Error ? error.message : "Failed to update the store.",
    );
  }
}

export async function removeDashboardStore(
  storeId: string,
): Promise<InotrobotServiceResult<{ storeId: string }>> {
  try {
    const response = await fetch(`${getDashboardApiBaseUrl()}/dashboard/stores/${storeId}`, {
      method: "DELETE",
    });

    return parseApiResult<{ storeId: string }>(response);
  } catch (error) {
    return inotrobotError(
      "REMOVE_STORE_FAILED",
      error instanceof Error ? error.message : "Failed to remove the store.",
    );
  }
}

export async function fetchDashboardCheckoutSession(input: {
  storeId: string;
  walletAddress?: string | null;
}): Promise<InotrobotServiceResult<CheckoutSession>> {
  try {
    const searchParams = new URLSearchParams({ storeId: input.storeId });

    if (input.walletAddress) {
      searchParams.set("walletAddress", input.walletAddress);
    }

    const response = await fetch(
      `${getDashboardApiBaseUrl()}/dashboard/checkout/session?${searchParams.toString()}`,
      { cache: "no-store" },
    );

    return parseApiResult<CheckoutSession>(response);
  } catch (error) {
    return inotrobotError(
      "CHECKOUT_SESSION_FAILED",
      error instanceof Error ? error.message : "Failed to load the checkout session.",
    );
  }
}

export async function verifyDashboardCheckout(input: {
  storeId: string;
  walletAddress: string;
}): Promise<InotrobotServiceResult<{ checkout: CheckoutSession; store: MerchantStore }>> {
  try {
    const response = await fetch(`${getDashboardApiBaseUrl()}/dashboard/checkout/verify`, {
      body: JSON.stringify(input),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    return parseApiResult<{ checkout: CheckoutSession; store: MerchantStore }>(response);
  } catch (error) {
    return inotrobotError(
      "CHECKOUT_VERIFY_FAILED",
      error instanceof Error ? error.message : "Failed to sync the verified checkout.",
    );
  }
}

export async function payDashboardCheckout(input: {
  amount: string;
  storeId: string;
  txHash: string;
  walletAddress: string;
}): Promise<InotrobotServiceResult<{ checkout: CheckoutSession; store: MerchantStore }>> {
  try {
    const response = await fetch(`${getDashboardApiBaseUrl()}/dashboard/checkout/pay`, {
      body: JSON.stringify(input),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    return parseApiResult<{ checkout: CheckoutSession; store: MerchantStore }>(response);
  } catch (error) {
    return inotrobotError(
      "CHECKOUT_PAY_FAILED",
      error instanceof Error ? error.message : "Failed to record the sale checkout.",
    );
  }
}

export async function claimDashboardCheckout(input: {
  storeId: string;
  walletAddress: string;
}): Promise<InotrobotServiceResult<{ checkout: CheckoutSession; store: MerchantStore }>> {
  try {
    const response = await fetch(`${getDashboardApiBaseUrl()}/dashboard/checkout/claim`, {
      body: JSON.stringify(input),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    return parseApiResult<{ checkout: CheckoutSession; store: MerchantStore }>(response);
  } catch (error) {
    return inotrobotError(
      "CHECKOUT_CLAIM_FAILED",
      error instanceof Error ? error.message : "Failed to record the giveaway claim.",
    );
  }
}

export function getInotrobotDashboardApiBaseUrl() {
  return getDashboardApiBaseUrl();
}
