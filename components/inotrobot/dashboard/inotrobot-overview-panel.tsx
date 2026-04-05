import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export function InotrobotOverviewPanel({
  merchantLabel,
  organizationName,
  sessionActive,
  storeCount,
}: {
  merchantLabel: string;
  organizationName: string;
  sessionActive: boolean;
  storeCount: number;
}) {
  return (
    <Card className="inotrobot-card overflow-hidden rounded-[1.8rem] border border-slate-200/70 bg-[linear-gradient(135deg,rgba(255,255,255,0.92),rgba(240,249,255,0.94),rgba(237,233,254,0.92))] shadow-[0_24px_80px_rgba(15,23,42,0.1)] dark:border-white/10 dark:bg-[linear-gradient(135deg,rgba(2,6,23,0.96),rgba(12,18,42,0.94),rgba(30,27,75,0.88))]">
      <CardContent className="space-y-5 p-6">
        <Badge className="w-fit" variant="neutral">
          Control center
        </Badge>
        <div className="space-y-3">
          <h2 className="max-w-2xl text-4xl font-semibold leading-[0.94] tracking-tight text-slate-950 dark:text-white">
            Merchant-safe cashier tooling for sales, giveaways, and World ID gated checkout.
          </h2>
          <p className="inotrobot-muted max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-300">
            This workspace follows the UML flow directly: auth, add store, edit store,
            remove store, admin-ready controls, and the sale versus giveaway checkout
            branches all live inside one premium simulator.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <FeatureChip
            title="Sandbox auth"
            value={
              sessionActive
                ? `${merchantLabel} is active and ready for control-center testing.`
                : "Reset auth to test register and login from the UML flow."
            }
          />
          <FeatureChip
            title="Merchant workspace"
            value={`${organizationName} is currently tracking ${storeCount} cashier surfaces.`}
          />
          <FeatureChip
            title="Diagram coverage"
            value="Store CRUD, Proof of Human, discount placeholders, service pause, and checkout flow are linked together."
          />
        </div>
      </CardContent>
    </Card>
  );
}

function FeatureChip({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-[1.45rem] border border-slate-200/80 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-600 dark:text-cyan-300">
        {title}
      </p>
      <p className="inotrobot-muted mt-2 text-sm leading-6 text-slate-600 dark:text-slate-200">
        {value}
      </p>
    </div>
  );
}
