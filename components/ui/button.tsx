"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:opacity-80 disabled:shadow-none disabled:hover:translate-y-0 disabled:hover:bg-slate-200",
  {
    variants: {
      variant: {
        default:
          "ring-1 ring-blue-400/30 bg-blue-600 px-5 py-2.5 text-white shadow-md hover:scale-[1.03] hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl active:scale-[0.97]",
        outline:
          "border border-blue-200 bg-white px-5 py-2.5 text-blue-600 shadow-sm hover:border-blue-300 hover:bg-blue-50/70",
        secondary:
          "border border-blue-200 bg-white px-5 py-2.5 text-blue-600 shadow-sm hover:border-blue-300 hover:bg-blue-50/70",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, ...props }, ref) => (
    <button
      className={cn(buttonVariants({ variant }), className)}
      ref={ref}
      {...props}
    />
  ),
);

Button.displayName = "Button";
