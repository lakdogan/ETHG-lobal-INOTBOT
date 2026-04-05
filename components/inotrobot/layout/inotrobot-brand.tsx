"use client";

import Image from "next/image";

import { cn } from "@/lib/utils/cn";

export function InotrobotBrand({
  className,
  logoClassName,
  subtitle,
  titleClassName,
}: {
  className?: string;
  logoClassName?: string;
  subtitle?: string;
  titleClassName?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className={cn(
          "relative h-12 w-12 overflow-hidden rounded-xl ring-1 ring-slate-200/70 dark:ring-white/10",
          logoClassName,
        )}
      >
        <Image
          alt="BOT logo"
          className="object-cover dark:hidden"
          fill
          sizes="48px"
          src="/LIGHT-LOGO-INOTHUMAN.jpeg"
        />
        <Image
          alt="BOT logo"
          className="hidden object-cover dark:block"
          fill
          sizes="48px"
          src="/DARK-LOGO-INOTHUMAN.jpeg"
        />
      </div>
      <div className="min-w-0">
        <p
          className={cn(
            "text-lg font-semibold uppercase tracking-[0.26em] text-slate-950 dark:text-white",
            titleClassName,
          )}
        >
          BOT
        </p>
        {subtitle ? (
          <p className="text-sm text-slate-500 dark:text-slate-300">{subtitle}</p>
        ) : null}
      </div>
    </div>
  );
}
