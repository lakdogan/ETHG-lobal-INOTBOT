"use client";

import { InotrobotMetricGrid } from "@/components/inotrobot/dashboard/inotrobot-metric-grid";
import { InotrobotOverviewPanel } from "@/components/inotrobot/dashboard/inotrobot-overview-panel";
import { InotrobotStoreList } from "@/components/inotrobot/dashboard/inotrobot-store-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useInotrobotSimulatorStore } from "@/stores/inotrobot-simulator-store";
import type { InotrobotMetric } from "@/types/inotrobot/bootstrap";
import type { MerchantStore } from "@/types/inotrobot/domain";

export function InotrobotMerchantView({
  merchantLabel,
  metrics,
  organizationName,
  sessionActive,
  stores,
}: {
  merchantLabel: string;
  metrics: InotrobotMetric[];
  organizationName: string;
  sessionActive: boolean;
  stores: MerchantStore[];
}) {
  const openEditStore = useInotrobotSimulatorStore((state) => state.openEditStore);
  const setView = useInotrobotSimulatorStore((state) => state.setView);

  return (
    <div className="space-y-4">
      <InotrobotOverviewPanel
        merchantLabel={merchantLabel}
        organizationName={organizationName}
        sessionActive={sessionActive}
        storeCount={stores.length}
      />

      <InotrobotMetricGrid metrics={metrics} />

      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
              UML links
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
              Jump to the next merchant action
            </h3>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button className="h-11" onClick={() => setView("manage-stores")} type="button">
              Manage Stores
            </Button>
            <Button
              className="h-11"
              onClick={() => setView("add-store")}
              type="button"
              variant="outline"
            >
              Add Store
            </Button>
            <Button
              className="h-11"
              onClick={() => setView("checkout-flow")}
              type="button"
              variant="outline"
            >
              Checkout Flow
            </Button>
            <Button
              className="h-11"
              onClick={() => setView("manage-platform")}
              type="button"
              variant="outline"
            >
              Manage Platform
            </Button>
          </div>
        </CardContent>
      </Card>

      <InotrobotStoreList onEditStore={openEditStore} stores={stores} />
    </div>
  );
}
