"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useInotrobotSimulatorStore } from "@/stores/inotrobot-simulator-store";
import type { InotrobotPlatformControl } from "@/types/inotrobot/simulator";

const platformControls: InotrobotPlatformControl[] = [
  {
    description: "Admin-ready placeholder for marketplace account governance and merchant visibility.",
    status: "Ready placeholder",
    title: "Manage Merchants",
    tone: "success",
  },
  {
    description: "Simulates the UML add provision discount action for the platform operator.",
    status: "Sandbox stub",
    title: "Add provision Discount",
    tone: "warning",
  },
  {
    description: "Simulates the edit discount branch so merchants can see pricing control points.",
    status: "Sandbox stub",
    title: "Edit Discount",
    tone: "warning",
  },
  {
    description: "Represents the service pause branch for emergency or compliance control.",
    status: "Admin placeholder",
    title: "Pause Service",
    tone: "error",
  },
  {
    description: "Represents the platform API surface that the cashier and merchant layers depend on.",
    status: "Linked in UI only",
    title: "I!BOT API",
    tone: "success",
  },
];

export function InotrobotManagePlatformView() {
  const setNotice = useInotrobotSimulatorStore((state) => state.setNotice);

  return (
    <div className="space-y-4">
      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="space-y-4 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
              Admin-ready
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
              Manage Platform
            </h2>
            <p className="inotrobot-muted mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
              This area mirrors the platform-level UML actions so the dashboard can demo
              merchant operations and operator controls inside one consistent shell.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        {platformControls.map((control) => (
          <Card
            className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70"
            key={control.title}
          >
            <CardContent className="space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
                  {control.title}
                </h3>
                <Badge variant={badgeVariant(control.tone)}>{control.status}</Badge>
              </div>
              <p className="inotrobot-muted text-sm leading-6 text-slate-500 dark:text-slate-300">
                {control.description}
              </p>
              <Button
                className="h-10"
                onClick={() =>
                  setNotice({
                    message: `${control.title} is wired as a simulator placeholder from the UML admin branch.`,
                    title: control.title,
                    tone: control.tone,
                  })
                }
                type="button"
                variant="outline"
              >
                Simulate action
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function badgeVariant(tone: InotrobotPlatformControl["tone"]) {
  if (tone === "success") {
    return "success";
  }

  if (tone === "error") {
    return "danger";
  }

  return "warning";
}
