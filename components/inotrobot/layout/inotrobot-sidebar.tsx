"use client";

import { CircuitBoard, Layers3, ShieldCheck, Store, X } from "lucide-react";

import { useInotrobotAuth } from "@/components/inotrobot/providers/inotrobot-auth-provider";
import { InotrobotBrand } from "@/components/inotrobot/layout/inotrobot-brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { useInotrobotSimulatorStore } from "@/stores/inotrobot-simulator-store";
import { useInotrobotUIStore } from "@/stores/inotrobot-ui-store";
import type { InotrobotNavItem } from "@/types/inotrobot/bootstrap";

const navIcons = [CircuitBoard, Store, ShieldCheck] as const;

export function InotrobotSidebar({ items }: { items: InotrobotNavItem[] }) {
  const { session } = useInotrobotAuth();
  const currentView = useInotrobotSimulatorStore((state) => state.currentView);
  const guardView = useInotrobotSimulatorStore((state) => state.guardView);
  const navOpen = useInotrobotUIStore((state) => state.navOpen);
  const setNavOpen = useInotrobotUIStore((state) => state.setNavOpen);

  return (
    <aside
      className={cn(
        "inotrobot-card fixed inset-y-4 left-4 z-40 w-[280px] rounded-[2rem] border border-white/10 bg-slate-950/95 p-4 text-white shadow-[0_28px_90px_rgba(2,6,23,0.55)] backdrop-blur-2xl transition-transform lg:static lg:w-auto lg:translate-x-0 dark:bg-slate-950/88",
        navOpen ? "translate-x-0" : "-translate-x-[118%]",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <InotrobotBrand
          subtitle="Cashier infrastructure"
          titleClassName="text-white"
        />
        <Button
          aria-label="Close navigation"
          className="h-10 w-10 px-0 lg:hidden"
          onClick={() => setNavOpen(false)}
          variant="outline"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="mt-4 rounded-[1.6rem] border border-white/10 bg-white/5 p-4">
        <Badge
          className="border-emerald-400/20 bg-emerald-400/10 text-emerald-200"
          variant="neutral"
        >
          Sandbox workspace
        </Badge>
        <p className="inotrobot-muted mt-3 text-sm leading-6 text-slate-300">
          Multi-view merchant simulator with login, register, store CRUD, checkout,
          and platform placeholders.
        </p>
      </div>

      <nav aria-label="BOT sections" className="mt-5 space-y-2">
        {items.map((item, index) => {
          const Icon = navIcons[index] ?? Layers3;
          const isActive =
            currentView === item.viewId ||
            (item.viewId === "manage-stores" &&
              (currentView === "add-store" || currentView === "edit-store"));

          return (
            <button
              className={cn(
                "block w-full rounded-[1.4rem] border px-4 py-3 text-left transition-all duration-200",
                isActive
                  ? "border-cyan-400/30 bg-cyan-400/10 shadow-[0_18px_40px_rgba(34,211,238,0.08)]"
                  : "border-white/10 bg-white/5 hover:border-cyan-400/20 hover:bg-white/10",
              )}
              key={item.label}
              onClick={() => {
                guardView(item.viewId, Boolean(session));
                setNavOpen(false);
              }}
              type="button"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-2.5">
                  <Icon className="h-4 w-4 text-cyan-200" />
                </div>
                <div>
                  <p className="font-semibold text-white">{item.label}</p>
                  <p className="inotrobot-muted text-sm leading-5 text-slate-300">
                    {item.description}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="mt-5 rounded-[1.5rem] border border-white/10 bg-[linear-gradient(135deg,rgba(14,165,233,0.14),rgba(139,92,246,0.12))] p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200">
          Current phase
        </p>
        <p className="mt-2 text-lg font-semibold">Workflow simulator</p>
        <p className="inotrobot-muted mt-2 text-sm leading-6 text-slate-200">
          Every major UML merchant branch now has a linked dark-mode view.
        </p>
      </div>

      <Button
        className="mt-5 h-11 w-full"
        onClick={() => guardView("manage-platform", Boolean(session))}
      >
        Admin-ready platform view
      </Button>
    </aside>
  );
}
