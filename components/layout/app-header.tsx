import Image from "next/image";
import { ArrowUpRight, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export function AppHeader() {
  return (
    <header className="grid gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="overflow-hidden rounded-[1.5rem] border border-white/15 bg-slate-950/90 p-2 shadow-[0_20px_45px_rgba(15,23,42,0.18)]">
            <Image
              alt="HumanGate logo"
              className="h-14 w-14 rounded-[1rem]"
              height={56}
              priority
              src="/humangate-logo.svg"
              width={56}
            />
          </div>
          <div>
            <p className="text-lg font-extrabold tracking-tight">HumanGate</p>
            <p className="text-sm text-muted-foreground">
              Human-only reward claims powered by World ID
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Badge className="w-fit" variant="neutral">
            HumanGate MVP
          </Badge>
          <Badge className="w-fit" variant="success">
            Full human verification flow
          </Badge>
        </div>
        <div className="space-y-5">
          <h1 className="max-w-5xl text-5xl font-extrabold tracking-[-0.05em] sm:text-6xl xl:text-8xl">
            Human claims, built for a sharper demo stage.
          </h1>
          <p className="max-w-3xl text-lg leading-8 text-muted-foreground sm:text-xl">
            HumanGate turns wallet connect, World ID proof validation, and
            reward claiming into a wide-screen product experience that feels
            launch-ready in both light and dark mode.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-[0_12px_30px_hsla(var(--primary),0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:opacity-95"
            href="#claim-flow"
          >
            Start verification
            <ArrowUpRight className="ml-2 h-4 w-4" />
          </a>
          <ThemeToggle />
        </div>
      </div>
      <div className="rounded-[2rem] border border-white/15 bg-card/65 p-6 shadow-[0_20px_80px_rgba(15,23,42,0.16)] backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground">
              Live demo stack
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight">World ID + WalletConnect</p>
          </div>
          <Sparkles className="h-8 w-8 text-primary" />
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-3 xl:grid-cols-1">
          <div className="rounded-[1.5rem] border border-border bg-secondary/45 p-4">
            <p className="text-3xl font-extrabold tracking-tight">01</p>
            <p className="mt-2 text-sm text-muted-foreground">Connect a wallet</p>
          </div>
          <div className="rounded-[1.5rem] border border-border bg-secondary/45 p-4">
            <p className="text-3xl font-extrabold tracking-tight">02</p>
            <p className="mt-2 text-sm text-muted-foreground">Verify personhood</p>
          </div>
          <div className="rounded-[1.5rem] border border-border bg-secondary/45 p-4">
            <p className="text-3xl font-extrabold tracking-tight">03</p>
            <p className="mt-2 text-sm text-muted-foreground">Claim once, clearly</p>
          </div>
        </div>
      </div>
    </header>
  );
}
