import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { CheckoutSession } from "@/types/inotrobot/domain";

export function InotrobotCheckoutPreview({
  session,
}: {
  session: CheckoutSession | null;
}) {
  if (!session) {
    return (
      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="space-y-4 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
              Consumer checkout
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
              Checkout flow placeholder
            </h2>
          </div>
          <p className="inotrobot-muted text-sm leading-6 text-slate-500 dark:text-slate-300">
            No active checkout session is loaded into the simulator right now.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
      <CardContent className="space-y-5 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
            Consumer checkout
          </p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
            Wallet plus World ID branch
          </h2>
          <p className="inotrobot-muted mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
            This mirrors the UML path from connect wallet to verify with World ID, then
            into either the start sale or limited giveaway branch.
          </p>
        </div>

        <div className="rounded-[1.45rem] border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-white/5">
          <p className="font-semibold text-slate-950 dark:text-white">
            {session.customerLabel}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <InfoRow label="Amount" value={session.amountLabel} />
            <InfoRow label="Settlement rail" value={session.chainLabel} />
            <InfoRow label="Wallet state" value={session.walletState} />
            <InfoRow label="World ID state" value={session.verificationState} />
            <InfoRow
              label="Product URL"
              value={session.productUrlPath}
            />
            <InfoRow
              label="Action"
              value={session.optionType === "giveaway" ? "Claim only" : "Pay"}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="neutral">{session.status.replaceAll("_", " ")}</Badge>
          <Badge variant="warning">
            {session.verificationState === "verified"
              ? "Ready to confirm purchase"
              : "Awaiting World ID"}
          </Badge>
          {session.optionType === "giveaway" ? (
            <Badge variant="neutral">Giveaway</Badge>
          ) : (
            <Badge variant="neutral">
              {session.saleType === "permanent" ? "Permanent sale" : "Limited sale"}
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="mt-2 font-semibold text-slate-950 dark:text-white">{value}</p>
    </div>
  );
}
