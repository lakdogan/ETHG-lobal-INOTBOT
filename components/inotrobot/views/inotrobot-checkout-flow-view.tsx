"use client";

import { useEffect, useState } from "react";

import { InotrobotWorldIdModal } from "@/components/inotrobot/views/inotrobot-world-id-modal";
import { useToast } from "@/components/ui/toaster";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  claimDashboardCheckout,
  fetchDashboardCheckoutSession,
  getInotrobotDashboardApiBaseUrl,
  payDashboardCheckout,
  verifyDashboardCheckout,
} from "@/services/inotrobot/dashboard-api-service";
import { useInotrobotSimulatorStore } from "@/stores/inotrobot-simulator-store";
import { createClient } from "@/tspapi/services/client";
import type { CheckoutSession, MerchantStore } from "@/types/inotrobot/domain";
import type {
  WorldIdRequestEventDetail,
  WorldIdStatusEventDetail,
} from "@/tspapi/types/client";

export function InotrobotCheckoutFlowView({
  activeCheckout,
  stores,
}: {
  activeCheckout: CheckoutSession | null;
  stores: MerchantStore[];
}) {
  const { pushToast } = useToast();
  const applyCheckoutUpdate = useInotrobotSimulatorStore((state) => state.applyCheckoutUpdate);
  const setActiveCheckout = useInotrobotSimulatorStore((state) => state.setActiveCheckout);
  const setNotice = useInotrobotSimulatorStore((state) => state.setNotice);
  const [client] = useState(() =>
    createClient({
      apiBaseUrl: getInotrobotDashboardApiBaseUrl(),
      walletConnectProjectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID,
    }),
  );
  const [selectedStoreId, setSelectedStoreId] = useState(activeCheckout?.storeId ?? stores[0]?.id ?? "");
  const [walletAddress, setWalletAddress] = useState<string | null>(activeCheckout?.walletAddress ?? null);
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [worldIdRequest, setWorldIdRequest] = useState<WorldIdRequestEventDetail | null>(null);
  const [worldIdStatus, setWorldIdStatus] = useState<WorldIdStatusEventDetail | null>(null);

  useEffect(() => {
    if (!selectedStoreId && stores[0]?.id) {
      setSelectedStoreId(stores[0].id);
    }
  }, [selectedStoreId, stores]);

  useEffect(() => {
    if (activeCheckout?.walletAddress) {
      setWalletAddress(activeCheckout.walletAddress);
    }
  }, [activeCheckout?.walletAddress]);

  useEffect(() => {
    if (!selectedStoreId) {
      return;
    }

    let isMounted = true;

    setIsLoadingSession(true);

    void fetchDashboardCheckoutSession({
      storeId: selectedStoreId,
      walletAddress,
    }).then((result) => {
      if (!isMounted) {
        return;
      }

      setIsLoadingSession(false);

      if (!result.success) {
        setNotice({
          message: result.error.message,
          title: "Checkout session unavailable",
          tone: "error",
        });
        return;
      }

      setActiveCheckout(result.data);
    });

    return () => {
      isMounted = false;
    };
  }, [selectedStoreId, setActiveCheckout, setNotice, walletAddress]);

  const currentStore =
    stores.find((store) => store.id === selectedStoreId) ??
    stores.find((store) => store.id === activeCheckout?.storeId) ??
    stores[0] ??
    null;
  const currentCheckout =
    currentStore && activeCheckout?.storeId === currentStore.id ? activeCheckout : null;
  const activeProduct =
    currentStore?.products.find((product) => product.id === currentStore.activeProductId) ??
    currentStore?.products[0] ??
    null;
  const limitReached =
    currentCheckout?.remainingLimit !== null &&
    currentCheckout?.remainingLimit !== undefined &&
    currentCheckout.remainingLimit <= 0;
  const soldOut =
    currentCheckout?.stockRemaining !== null &&
    currentCheckout?.stockRemaining !== undefined &&
    currentCheckout.stockRemaining <= 0;
  const verificationReady = currentCheckout?.verificationState === "verified";
  const payDisabled =
    !currentCheckout ||
    currentCheckout.optionType !== "sale" ||
    !verificationReady ||
    limitReached ||
    soldOut ||
    isPaying;
  const claimDisabled =
    !currentCheckout ||
    currentCheckout.optionType !== "giveaway" ||
    !verificationReady ||
    limitReached ||
    soldOut ||
    currentCheckout.claimState === "claimed" ||
    isClaiming;

  async function handleConnectWallet() {
    setIsConnecting(true);

    try {
      const result = await client.connectWallet();

      if (!result.success) {
        setNotice({
          message: result.error.message,
          title: "Wallet connection failed",
          tone: "error",
        });
        return;
      }

      setWalletAddress(result.data.address);
      pushToast("Wallet connected for the checkout flow.", "success");
    } finally {
      setIsConnecting(false);
    }
  }

  async function handleVerifyHuman() {
    if (!currentStore || !walletAddress) {
      setNotice({
        message: "Connect a wallet first so the dashboard can bind the verification session.",
        title: "Wallet required",
        tone: "warning",
      });
      return;
    }

    setIsVerifying(true);
    setWorldIdRequest(null);
    setWorldIdStatus(null);

    try {
      const result = await client.verifyHuman({
        address: walletAddress,
        apiBaseUrl: getInotrobotDashboardApiBaseUrl(),
        autoOpen: false,
        onWorldIdRequest: (detail) => {
          setWorldIdRequest(detail);
        },
        onWorldIdStatus: (detail) => {
          setWorldIdStatus(detail);
        },
      });

      if (!result.success) {
        setNotice({
          message: result.error.message,
          title: "World ID verification failed",
          tone: "error",
        });
        return;
      }

      const syncResult = await verifyDashboardCheckout({
        storeId: currentStore.id,
        walletAddress,
      });

      if (!syncResult.success) {
        setNotice({
          message: syncResult.error.message,
          title: "Checkout verification sync failed",
          tone: "error",
        });
        return;
      }

      applyCheckoutUpdate({
        checkout: syncResult.data.checkout,
        notice: {
          message:
            syncResult.data.checkout.optionType === "sale"
              ? "Verification completed. The price and pay action are now unlocked."
              : "Verification completed. The giveaway claim action is now unlocked.",
          title: "Human verified",
          tone: "success",
        },
        store: syncResult.data.store,
      });
      pushToast("World ID verification completed.", "success");
      setWorldIdRequest(null);
    } finally {
      setIsVerifying(false);
    }
  }

  async function handlePay() {
    if (!currentCheckout || !currentStore || !walletAddress || !currentCheckout.tokenPrice) {
      return;
    }

    setIsPaying(true);

    try {
      const payResult = await client.pay({
        address: walletAddress,
        amount: currentCheckout.tokenPrice,
        apiBaseUrl: getInotrobotDashboardApiBaseUrl(),
        recipientAddress: currentStore.walletAddress,
      });

      if (!payResult.success) {
        setNotice({
          message: payResult.error.message,
          title: "Payment failed",
          tone: "error",
        });
        return;
      }

      const syncResult = await payDashboardCheckout({
        amount: currentCheckout.tokenPrice,
        storeId: currentStore.id,
        txHash: payResult.data.txHash,
        walletAddress,
      });

      if (!syncResult.success) {
        setNotice({
          message: syncResult.error.message,
          title: "Dashboard payment sync failed",
          tone: "error",
        });
        return;
      }

      applyCheckoutUpdate({
        checkout: syncResult.data.checkout,
        notice: {
          message: "The sale payment was recorded and the limited counters were updated.",
          title: "Sale confirmed",
          tone: "success",
        },
        store: syncResult.data.store,
      });
      pushToast("Sale payment recorded.", "success");
    } finally {
      setIsPaying(false);
    }
  }

  async function handleClaim() {
    if (!currentStore || !walletAddress) {
      return;
    }

    setIsClaiming(true);

    try {
      const syncResult = await claimDashboardCheckout({
        storeId: currentStore.id,
        walletAddress,
      });

      if (!syncResult.success) {
        setNotice({
          message: syncResult.error.message,
          title: "Giveaway claim failed",
          tone: "error",
        });
        return;
      }

      applyCheckoutUpdate({
        checkout: syncResult.data.checkout,
        notice: {
          message: "The giveaway claim was recorded and the claim limit was decreased.",
          title: "Claim confirmed",
          tone: "success",
        },
        store: syncResult.data.store,
      });
      pushToast("Giveaway claim recorded.", "success");
    } finally {
      setIsClaiming(false);
    }
  }

  return (
    <>
      <div className="space-y-4">
        <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
          <CardContent className="space-y-4 p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">Checkout flow</Badge>
              <Badge variant={currentCheckout?.optionType === "giveaway" ? "warning" : "success"}>
                {currentCheckout?.optionType === "giveaway" ? "Limited Giveaway" : currentCheckout?.saleType === "permanent" ? "Permanent Sale" : "Limited Sale"}
              </Badge>
              {isLoadingSession ? <Badge variant="neutral">Loading session</Badge> : null}
            </div>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
              Wallet, World ID, and merchant offer rules
            </h2>
            <p className="inotrobot-muted max-w-3xl text-sm leading-6 text-slate-500 dark:text-slate-300">
              This dashboard view now runs against the `tspapi` backend. It pulls the active
              store product, uses the product URL extension from the UML, and unlocks pay or claim
              only after World ID verification.
            </p>
          </CardContent>
        </Card>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
          <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
            <CardContent className="space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
                    Active product URLs
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
                    Choose active product URL
                  </h3>
                </div>
                <Badge variant="neutral">{stores.length} stores</Badge>
              </div>

              <div className="grid gap-3">
                {stores.map((store) => {
                  const product =
                    store.products.find((currentProduct) => currentProduct.id === store.activeProductId) ??
                    store.products[0];
                  const selected = store.id === currentStore?.id;

                  return (
                    <button
                      className={`rounded-[1.45rem] border p-4 text-left transition ${
                        selected
                          ? "border-cyan-400/30 bg-cyan-500/10 shadow-[0_18px_40px_rgba(34,211,238,0.08)]"
                          : "border-slate-200/70 bg-slate-50/75 dark:border-white/10 dark:bg-white/5"
                      }`}
                      key={store.id}
                      onClick={() => setSelectedStoreId(store.id)}
                      type="button"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-950 dark:text-white">{store.name}</p>
                          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
                            {store.shopUrl}
                            <span className="font-semibold text-slate-700 dark:text-slate-100">
                              {product?.productUrlPath ?? "/product"}
                            </span>
                          </p>
                        </div>
                        <Badge variant={selected ? "success" : "neutral"}>
                          {product?.optionType === "giveaway"
                            ? "Giveaway"
                            : product?.saleType === "permanent"
                              ? "Permanent sale"
                              : "Limited sale"}
                        </Badge>
                      </div>

                      <div className="mt-3 grid gap-3 md:grid-cols-3">
                        <Meta label="Wallet" value={shortWallet(store.walletAddress)} />
                        <Meta
                          label="Price"
                          value={
                            product?.tokenPrice && product?.tokenSymbol
                              ? `${product.tokenPrice} ${product.tokenSymbol}`
                              : "Claim only"
                          }
                        />
                        <Meta
                          label="Limit"
                          value={
                            product?.limitPerWallet !== null && product?.limitPerWallet !== undefined
                              ? String(product.limitPerWallet)
                              : "Infinite"
                          }
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
            <CardContent className="space-y-4 p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
                  Current checkout state
                </p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
                  {currentCheckout?.productName ?? activeProduct?.name ?? "No product selected"}
                </h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Meta label="Wallet state" value={currentCheckout?.walletState ?? "idle"} />
                <Meta
                  label="Verification"
                  value={currentCheckout?.verificationState ?? "pending"}
                />
                <Meta
                  label="Product URL"
                  value={currentCheckout?.productUrlPath ?? activeProduct?.productUrlPath ?? "/product"}
                />
                <Meta
                  label="Action"
                  value={
                    currentCheckout?.optionType === "giveaway"
                      ? "Claim"
                      : currentCheckout?.optionType === "sale"
                        ? "Pay"
                        : "Locked"
                  }
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <Button className="h-11" disabled={isConnecting} onClick={handleConnectWallet} type="button">
                  {isConnecting ? "Connecting..." : "Connect wallet"}
                </Button>
                <Button
                  className="h-11"
                  disabled={!walletAddress || verificationReady || isVerifying}
                  onClick={handleVerifyHuman}
                  type="button"
                  variant="outline"
                >
                  {verificationReady ? "Verified" : isVerifying ? "Verifying..." : "Verify with World ID"}
                </Button>
              </div>

              <div className="rounded-[1.45rem] border border-slate-200/70 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/5">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-600 dark:text-cyan-300">
                  Connected wallet
                </p>
                <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                  {walletAddress ? shortWallet(walletAddress) : "No wallet connected yet"}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
                  After World ID, the dashboard reveals the exact next action from the UML: pay
                  for sales, claim for giveaways, plus limited purchase or claim counters.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
            <CardContent className="space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
                    Action rail
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
                    {currentCheckout?.optionType === "giveaway" ? "Giveaway claim" : "Sale checkout"}
                  </h3>
                </div>
                <Badge variant={verificationReady ? "success" : "warning"}>
                  {verificationReady ? "Human verified" : "Awaiting verification"}
                </Badge>
              </div>

              {currentCheckout?.optionType === "sale" ? (
                <div className="space-y-4">
                  <div className="rounded-[1.45rem] border border-slate-200/70 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/5">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-600 dark:text-cyan-300">
                      Token price
                    </p>
                    <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
                      {currentCheckout.tokenPrice} {currentCheckout.tokenSymbol}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
                      The pay button below is unlocked only after the user passes World ID.
                    </p>
                  </div>

                  <Button className="h-12 w-full" disabled={payDisabled} onClick={handlePay} type="button">
                    {limitReached
                      ? "Purchase limit reached"
                      : soldOut
                        ? "Sold out"
                        : isPaying
                          ? "Paying..."
                          : "Pay now"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-[1.45rem] border border-slate-200/70 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/5">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-600 dark:text-cyan-300">
                      Giveaway action
                    </p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
                      Claim only
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
                      Giveaways do not show a payment button. After verification the user can only
                      claim, exactly as requested.
                    </p>
                  </div>

                  <Button className="h-12 w-full" disabled={claimDisabled} onClick={handleClaim} type="button">
                    {currentCheckout?.claimState === "claimed"
                      ? "Already claimed"
                      : limitReached
                        ? "Claim limit reached"
                        : soldOut
                          ? "Out of stock"
                          : isClaiming
                            ? "Claiming..."
                            : "Claim"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
            <CardContent className="space-y-4 p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
                  Limit logic
                </p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
                  UML conditions
                </h3>
              </div>
              <Meta
                label="Limited sale"
                value={
                  currentCheckout?.saleType === "limited"
                    ? `${currentCheckout.remainingLimit ?? 0} purchases left for this wallet`
                    : "Not active"
                }
              />
              <Meta
                label="Limited giveaway"
                value={
                  currentCheckout?.optionType === "giveaway"
                    ? `${currentCheckout.remainingLimit ?? 0} claims left for this wallet`
                    : "Not active"
                }
              />
              <Meta
                label="Stock remaining"
                value={
                  currentCheckout?.stockRemaining !== null && currentCheckout?.stockRemaining !== undefined
                    ? String(currentCheckout.stockRemaining)
                    : "Unlimited"
                }
              />
              <Meta
                label="Checkout status"
                value={currentCheckout?.status ?? "awaiting_wallet"}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <InotrobotWorldIdModal
        onCancelVerification={() => {
          client.cancelVerification();
          setWorldIdRequest(null);
        }}
        onClose={() => setWorldIdRequest(null)}
        onCopy={async () => {
          if (!worldIdRequest?.connectUrl) {
            return;
          }

          await navigator.clipboard.writeText(worldIdRequest.connectUrl);
          pushToast("World ID connect data copied.", "success");
        }}
        request={worldIdRequest}
        status={worldIdStatus}
      />
    </>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.25rem] border border-slate-200/70 bg-slate-50/80 px-3 py-3 dark:border-white/10 dark:bg-white/5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">{value}</p>
    </div>
  );
}

function shortWallet(walletAddress: string) {
  return `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`;
}
