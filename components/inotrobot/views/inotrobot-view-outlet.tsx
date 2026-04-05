"use client";

import { useEffect } from "react";

import { useInotrobotAuth } from "@/components/inotrobot/providers/inotrobot-auth-provider";
import { InotrobotAddStoreView } from "@/components/inotrobot/views/inotrobot-add-store-view";
import { InotrobotCheckoutFlowView } from "@/components/inotrobot/views/inotrobot-checkout-flow-view";
import { InotrobotContextRail } from "@/components/inotrobot/views/inotrobot-context-rail";
import { InotrobotEditStoreView } from "@/components/inotrobot/views/inotrobot-edit-store-view";
import { InotrobotLoginView } from "@/components/inotrobot/views/inotrobot-login-view";
import { InotrobotManagePlatformView } from "@/components/inotrobot/views/inotrobot-manage-platform-view";
import { InotrobotManageStoresView } from "@/components/inotrobot/views/inotrobot-manage-stores-view";
import { InotrobotMerchantView } from "@/components/inotrobot/views/inotrobot-merchant-view";
import { InotrobotNoticeBanner } from "@/components/inotrobot/views/inotrobot-notice-banner";
import { InotrobotRegisterView } from "@/components/inotrobot/views/inotrobot-register-view";
import { useInotrobotSimulatorStore } from "@/stores/inotrobot-simulator-store";
import type { InotrobotBootstrapData } from "@/types/inotrobot/bootstrap";

export function InotrobotViewOutlet({ data }: { data: InotrobotBootstrapData }) {
  const { session } = useInotrobotAuth();
  const activeCheckout = useInotrobotSimulatorStore((state) => state.activeCheckout);
  const clearNotice = useInotrobotSimulatorStore((state) => state.clearNotice);
  const currentView = useInotrobotSimulatorStore((state) => state.currentView);
  const initialize = useInotrobotSimulatorStore((state) => state.initialize);
  const metrics = useInotrobotSimulatorStore((state) => state.metrics);
  const notice = useInotrobotSimulatorStore((state) => state.notice);
  const stores = useInotrobotSimulatorStore((state) => state.stores);

  useEffect(() => {
    initialize(data);
  }, [data, initialize]);

  const effectiveView =
    !session && currentView !== "login" && currentView !== "register" ? "login" : currentView;
  const merchantLabel = session?.merchant.name ?? data.merchant.name;
  const organizationName = session?.merchant.organizationName ?? data.merchant.organizationName;

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-4">
        {notice ? <InotrobotNoticeBanner notice={notice} onDismiss={clearNotice} /> : null}

        {effectiveView === "login" ? <InotrobotLoginView /> : null}
        {effectiveView === "register" ? <InotrobotRegisterView /> : null}
        {effectiveView === "merchant" ? (
          <InotrobotMerchantView
            merchantLabel={merchantLabel}
            metrics={metrics}
            organizationName={organizationName}
            sessionActive={Boolean(session)}
            stores={stores}
          />
        ) : null}
        {effectiveView === "manage-stores" ? (
          <InotrobotManageStoresView stores={stores} />
        ) : null}
        {effectiveView === "add-store" ? <InotrobotAddStoreView /> : null}
        {effectiveView === "edit-store" ? <InotrobotEditStoreView stores={stores} /> : null}
        {effectiveView === "manage-platform" ? <InotrobotManagePlatformView /> : null}
        {effectiveView === "checkout-flow" ? (
          <InotrobotCheckoutFlowView activeCheckout={activeCheckout} stores={stores} />
        ) : null}
      </div>

      <InotrobotContextRail
        activeCheckout={activeCheckout}
        merchantName={merchantLabel}
        sessionActive={Boolean(session)}
        stores={stores}
      />
    </div>
  );
}
