"use client";

import { InotrobotSidebar } from "@/components/inotrobot/layout/inotrobot-sidebar";
import { InotrobotTopbar } from "@/components/inotrobot/layout/inotrobot-topbar";
import { InotrobotViewOutlet } from "@/components/inotrobot/views/inotrobot-view-outlet";
import { cn } from "@/lib/utils/cn";
import { useInotrobotUIStore } from "@/stores/inotrobot-ui-store";
import type { InotrobotBootstrapData } from "@/types/inotrobot/bootstrap";

export function InotrobotShell({ data }: { data: InotrobotBootstrapData }) {
  const contrast = useInotrobotUIStore((state) => state.contrast);
  const navOpen = useInotrobotUIStore((state) => state.navOpen);
  const setNavOpen = useInotrobotUIStore((state) => state.setNavOpen);

  return (
    <div
      className={cn(
        "min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(14,165,233,0.16),transparent_26%),radial-gradient(circle_at_top_right,rgba(139,92,246,0.18),transparent_24%),linear-gradient(180deg,#f8fbff,#eef4ff)] p-4 dark:bg-[radial-gradient(circle_at_top_left,rgba(6,182,212,0.16),transparent_22%),radial-gradient(circle_at_top_right,rgba(124,58,237,0.18),transparent_24%),linear-gradient(180deg,#030712,#0f172a)]",
        contrast === "high" ? "text-white" : "text-slate-950 dark:text-white",
      )}
      data-inotrobot-app
    >
      {navOpen ? (
        <button
          aria-label="Close navigation overlay"
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setNavOpen(false)}
          type="button"
        />
      ) : null}

      <div className="grid min-h-[calc(100vh-2rem)] gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <InotrobotSidebar items={data.navItems} />
        <div className="flex min-w-0 flex-col gap-4">
          <InotrobotTopbar />
          <InotrobotViewOutlet data={data} />
        </div>
      </div>
    </div>
  );
}
