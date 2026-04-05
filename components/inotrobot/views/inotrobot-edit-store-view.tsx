"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InotrobotStoreForm } from "@/components/inotrobot/forms/inotrobot-store-form";
import { useInotrobotSimulatorStore } from "@/stores/inotrobot-simulator-store";
import type { MerchantStore } from "@/types/inotrobot/domain";

export function InotrobotEditStoreView({ stores }: { stores: MerchantStore[] }) {
  const editingStoreId = useInotrobotSimulatorStore((state) => state.editingStoreId);
  const setView = useInotrobotSimulatorStore((state) => state.setView);
  const updateStore = useInotrobotSimulatorStore((state) => state.updateStore);
  const store = stores.find((currentStore) => currentStore.id === editingStoreId);
  const activeProduct =
    store?.products.find((product) => product.id === store.activeProductId) ??
    store?.products[0];

  if (!store) {
    return (
      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="space-y-4 p-6">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
            Edit Store
          </h2>
          <p className="inotrobot-muted text-sm leading-6 text-slate-500 dark:text-slate-300">
            Select a store from Manage Stores first so the simulator knows which record to edit.
          </p>
          <Button className="h-11 w-fit" onClick={() => setView("manage-stores")} type="button">
            Back to Manage Stores
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <InotrobotStoreForm
      description="Edit the store base URL, active product URL extension, offer type, price, and purchase or claim rules exactly like the merchant UML branch."
      initialValue={{
        acceptedAssets: store.acceptedAssets,
        campaignMode: activeProduct?.optionType ?? store.saleMode,
        displayName: store.name,
        limitPerWallet:
          activeProduct?.limitPerWallet !== null && activeProduct?.limitPerWallet !== undefined
            ? String(activeProduct.limitPerWallet)
            : "",
        productName: activeProduct?.name ?? store.name,
        productUrlPath: activeProduct?.productUrlPath ?? "/product",
        saleType: activeProduct?.saleType ?? "limited",
        shopUrl: store.shopUrl,
        stock:
          activeProduct?.stockRemaining !== null && activeProduct?.stockRemaining !== undefined
            ? String(activeProduct.stockRemaining)
            : "",
        tokenPrice: activeProduct?.tokenPrice ?? "",
        tokenSymbol: activeProduct?.tokenSymbol ?? store.acceptedAssets[0] ?? "USDC",
        username: store.slug,
        wallet: store.walletAddress,
      }}
      onCancel={() => setView("manage-stores")}
      onSubmit={async (input) => {
        await updateStore(input);
      }}
      submitLabel="Save Store Changes"
      title="Edit Store"
    />
  );
}
