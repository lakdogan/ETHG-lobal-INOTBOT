"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils/cn";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.ComponentProps<"select">
>(({ children, className, ...props }, ref) => (
  <div className="relative">
    <select
      className={cn(
        "flex h-11 w-full appearance-none rounded-2xl border border-slate-200 bg-white px-4 pr-11 text-sm text-slate-950 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-200 dark:border-white/10 dark:bg-slate-950/80 dark:text-white dark:focus:border-cyan-400 dark:focus:ring-cyan-500/20",
        className,
      )}
      ref={ref}
      {...props}
    >
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
  </div>
));

Select.displayName = "Select";
