import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { MerchantStore } from "@/types/inotrobot/domain";

export function InotrobotStoreList({
  onEditStore,
  stores,
}: {
  onEditStore?: (storeId: string) => void;
  stores: MerchantStore[];
}) {
  return (
    <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
      <CardContent className="space-y-4 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
            Merchant surfaces
          </p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
            Store and cashier previews
          </h2>
        </div>

        <div className="space-y-3">
          {stores.map((store) => {
            const activeProduct =
              store.products.find((product) => product.id === store.activeProductId) ??
              store.products[0];

            return (
              <div
                className="rounded-[1.45rem] border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-white/5"
                key={store.id}
              >
                <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-950 dark:text-white">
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
                      {store.networkLabel} / {store.slug}
                    </p>
                    <p className="inotrobot-muted mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
                      {store.cashierLabel} / {store.apiKeyPreview}
                    </p>
                  </div>
                  <div className="text-left xl:text-right">
                    <p className="text-sm font-semibold text-slate-950 dark:text-white">
                      {store.monthlyVolumeUsd}
                    </p>
                    <p className="inotrobot-muted text-sm text-slate-500 dark:text-slate-300">
                      Monthly processed volume
                    </p>
                    {onEditStore ? (
                      <Button
                        className="mt-3 h-9"
                        onClick={() => onEditStore(store.id)}
                        type="button"
                        variant="outline"
                      >
                        Edit store
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  <InfoRow label="Wallet" value={shortenWallet(store.walletAddress)} />
                  <InfoRow
                    label="Offer"
                    value={
                      activeProduct
                        ? activeProduct.optionType === "giveaway"
                          ? "Limited giveaway"
                          : activeProduct.saleType === "permanent"
                            ? "Permanent sale"
                            : "Limited sale"
                        : "Unassigned"
                    }
                  />
                  <InfoRow label="Shop URL" value={store.shopUrl} />
                  <InfoRow label="Product URL" value={activeProduct?.productUrlPath ?? "/product"} />
                  <InfoRow
                    label="Price"
                    value={
                      activeProduct?.tokenPrice && activeProduct?.tokenSymbol
                        ? `${activeProduct.tokenPrice} ${activeProduct.tokenSymbol}`
                        : "Claim only"
                    }
                  />
                  <InfoRow
                    label="Per-wallet limit"
                    value={
                      activeProduct?.limitPerWallet !== null && activeProduct?.limitPerWallet !== undefined
                        ? String(activeProduct.limitPerWallet)
                        : "Infinite"
                    }
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {store.acceptedAssets.map((asset) => (
                    <Badge className="w-fit" key={asset} variant="neutral">
                      {asset}
                    </Badge>
                  ))}
                  {store.worldIdProtection ? (
                    <Badge variant="success">World ID gate</Badge>
                  ) : (
                    <Badge variant="warning">Wallet-only pilot</Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/80 px-3 py-3 dark:border-white/10 dark:bg-slate-900/60">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">{value}</p>
    </div>
  );
}

function shortenWallet(walletAddress: string) {
  return `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`;
}
