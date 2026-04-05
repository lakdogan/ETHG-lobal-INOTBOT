"use client";

import * as React from "react";

import { cn } from "@/lib/utils/cn";

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.ComponentProps<"label">
>(({ className, ...props }, ref) => (
  <label
    className={cn(
      "text-sm font-semibold text-slate-800 dark:text-slate-100",
      className,
    )}
    ref={ref}
    {...props}
  />
));

Label.displayName = "Label";
