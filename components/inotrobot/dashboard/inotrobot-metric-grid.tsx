import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import type { InotrobotMetric } from "@/types/inotrobot/bootstrap";

const accentClasses: Record<InotrobotMetric["accent"], string> = {
  amber: "from-amber-500/20 to-orange-500/10 text-amber-600 dark:text-amber-300",
  emerald:
    "from-emerald-500/20 to-emerald-400/10 text-emerald-600 dark:text-emerald-300",
  sky: "from-sky-500/20 to-cyan-400/10 text-sky-600 dark:text-cyan-300",
  violet:
    "from-violet-500/20 to-fuchsia-400/10 text-violet-600 dark:text-violet-300",
};

export function InotrobotMetricGrid({ metrics }: { metrics: InotrobotMetric[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
      {metrics.map((metric) => (
        <Card
          className="inotrobot-card rounded-[1.7rem] border border-slate-200/70 bg-white/80 shadow-[0_18px_60px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/65"
          key={metric.label}
        >
          <CardContent className="space-y-3 p-5">
            <div
              className={cn(
                "inline-flex rounded-full bg-gradient-to-r px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em]",
                accentClasses[metric.accent],
              )}
            >
              {metric.label}
            </div>
            <p className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
              {metric.value}
            </p>
            <p className="inotrobot-muted text-sm leading-6 text-slate-500 dark:text-slate-300">
              {metric.helper}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
