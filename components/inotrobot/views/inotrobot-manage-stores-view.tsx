"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useInotrobotSimulatorStore } from "@/stores/inotrobot-simulator-store";
import type { MerchantStore } from "@/types/inotrobot/domain";

export function InotrobotManageStoresView({ stores }: { stores: MerchantStore[] }) {
  const confirmRemoveStore = useInotrobotSimulatorStore((state) => state.confirmRemoveStore);
  const openEditStore = useInotrobotSimulatorStore((state) => state.openEditStore);
  const pendingRemovalStoreId = useInotrobotSimulatorStore((state) => state.pendingRemovalStoreId);
  const requestRemoveStore = useInotrobotSimulatorStore((state) => state.requestRemoveStore);
  const setView = useInotrobotSimulatorStore((state) => state.setView);

  return (
    <div className="space-y-4">
      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
              Merchant dashboard
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
              Manage Stores
            </h2>
            <p className="inotrobot-muted mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
              Add, edit, or remove stores exactly as shown in the UML merchant branch.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button className="h-11" onClick={() => setView("add-store")} type="button">
              Add Store
            </Button>
            <Button
              className="h-11"
              onClick={() => setView("merchant")}
              type="button"
              variant="outline"
            >
              Back to Control Center
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        {stores.map((store) => {
          const awaitingConfirmation = pendingRemovalStoreId === store.id;
          const activeProduct =
            store.products.find((product) => product.id === store.activeProductId) ??
            store.products[0];

          return (
            <Card
              className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70"
              key={store.id}
            >
              <CardContent className="space-y-4 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
                        {store.name}
                      </p>
                      <Badge
                        variant={
                          store.status === "live"
                            ? "success"
                            : store.status === "review"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {store.status}
                      </Badge>
                    </div>
                    <p className="inotrobot-muted mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
                      {store.shopUrl}
                    </p>
                  </div>
                  <Badge variant="neutral">{store.saleMode}</Badge>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <Meta label="Username" value={store.slug} />
                  <Meta
                    label="Wallet"
                    value={`${store.walletAddress.slice(0, 8)}...${store.walletAddress.slice(-4)}`}
                  />
                  <Meta label="Cashier" value={store.cashierLabel} />
                  <Meta label="API key" value={store.apiKeyPreview} />
                  <Meta label="Full API key" value={store.apiKey} />
                  <Meta label="Product URL extension" value={activeProduct?.productUrlPath ?? "/product"} />
                  <Meta
                    label="Offer"
                    value={
                      activeProduct
                        ? activeProduct.optionType === "giveaway"
                          ? "Limited Giveaway"
                          : activeProduct.saleType === "permanent"
                            ? "Permanent Sale"
                            : "Limited Sale"
                        : store.saleMode
                    }
                  />
                  <Meta
                    label="Price"
                    value={
                      activeProduct?.tokenPrice && activeProduct?.tokenSymbol
                        ? `${activeProduct.tokenPrice} ${activeProduct.tokenSymbol}`
                        : "Claim only"
                    }
                  />
                  <Meta
                    label="Per-wallet limit"
                    value={
                      activeProduct?.limitPerWallet !== null && activeProduct?.limitPerWallet !== undefined
                        ? String(activeProduct.limitPerWallet)
                        : "Infinite"
                    }
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {store.acceptedAssets.map((asset) => (
                    <Badge className="w-fit" key={asset} variant="neutral">
                      {asset}
                    </Badge>
                  ))}
                </div>

                {awaitingConfirmation ? (
                  <div className="rounded-[1.4rem] border border-amber-300/70 bg-amber-50/80 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
                    <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                      Remove Store confirmation
                    </p>
                    <p className="mt-2 text-sm leading-6 text-amber-800 dark:text-amber-100/90">
                      This simulates the UML confirmation method before the store is removed.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <Button className="h-10" onClick={() => confirmRemoveStore()} type="button">
                        Confirm remove
                      </Button>
                      <Button
                        className="h-10"
                        onClick={() => requestRemoveStore(undefined)}
                        type="button"
                        variant="outline"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    <Button
                      className="h-10"
                      onClick={() => openEditStore(store.id)}
                      type="button"
                      variant="outline"
                    >
                      Edit Store
                    </Button>
                    <Button
                      className="h-10"
                      onClick={() => requestRemoveStore(store.id)}
                      type="button"
                      variant="outline"
                    >
                      Remove Store
                    </Button>
                    <Button
                      className="h-10"
                      onClick={() => setView("checkout-flow")}
                      type="button"
                      variant="outline"
                    >
                      Open checkout flow
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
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
