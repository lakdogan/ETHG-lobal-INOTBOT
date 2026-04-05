"use client";

import { InotrobotCheckoutPreview } from "@/components/inotrobot/dashboard/inotrobot-checkout-preview";
import { InotrobotSettingsPanel } from "@/components/inotrobot/settings/inotrobot-settings-panel";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { CheckoutSession, MerchantStore } from "@/types/inotrobot/domain";

export function InotrobotContextRail({
  activeCheckout,
  merchantName,
  sessionActive,
  stores,
}: {
  activeCheckout: CheckoutSession | null;
  merchantName: string;
  sessionActive: boolean;
  stores: MerchantStore[];
}) {
  return (
    <div className="space-y-4">
      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
                Workspace state
              </p>
              <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
                Live operator context
              </h3>
            </div>
            <Badge variant={sessionActive ? "success" : "warning"}>
              {sessionActive ? "Auth active" : "Auth required"}
            </Badge>
          </div>

          <div className="space-y-3 rounded-[1.35rem] border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-sm font-semibold text-slate-950 dark:text-white">{merchantName}</p>
            <p className="inotrobot-muted text-sm leading-6 text-slate-500 dark:text-slate-300">
              {stores.length} merchant surfaces currently linked across the store and cashier
              preview area.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="neutral">Register</Badge>
            <Badge variant="neutral">Login</Badge>
            <Badge variant="neutral">Manage Stores</Badge>
            <Badge variant="neutral">Checkout Flow</Badge>
          </div>
        </CardContent>
      </Card>

      <InotrobotSettingsPanel />
      <InotrobotCheckoutPreview session={activeCheckout} />

      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="space-y-4 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
              Diagram coverage
            </p>
            <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
              UML branches represented
            </h3>
          </div>
          <div className="grid gap-3">
            <RailRow label="Merchant" value="Add Store / Edit Store / Remove Store" />
            <RailRow label="Auth" value="Proof of Human / Register / Login" />
            <RailRow label="Admin" value="Manage Merchants / Discount / Pause Service" />
            <RailRow label="Checkout" value="Wallet / World ID / Sale / Giveaway" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function RailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.25rem] border border-slate-200/70 bg-slate-50/75 px-3 py-3 dark:border-white/10 dark:bg-white/5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">{value}</p>
    </div>
  );
}
