"use client";

import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { InotrobotNotice } from "@/types/inotrobot/simulator";

const toneClasses: Record<InotrobotNotice["tone"], string> = {
  error:
    "border-red-300/70 bg-red-50/90 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-100",
  success:
    "border-emerald-300/70 bg-emerald-50/90 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100",
  warning:
    "border-amber-300/70 bg-amber-50/90 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100",
};

export function InotrobotNoticeBanner({
  notice,
  onDismiss,
}: {
  notice: InotrobotNotice;
  onDismiss: () => void;
}) {
  const Icon =
    notice.tone === "success"
      ? CheckCircle2
      : notice.tone === "error"
        ? AlertTriangle
        : Info;

  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 rounded-[1.6rem] border px-5 py-4 shadow-[0_18px_50px_rgba(15,23,42,0.08)]",
        toneClasses[notice.tone],
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-full bg-white/60 p-2 dark:bg-slate-950/30">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em]">{notice.title}</p>
          <p className="mt-2 text-sm leading-6 opacity-90">{notice.message}</p>
        </div>
      </div>
      <Button className="h-9 px-3" onClick={onDismiss} type="button" variant="outline">
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
