"use client";

import { useEffect, useState } from "react";
import { Contrast, MoonStar, Settings2, Sparkles } from "lucide-react";
import { useTheme } from "next-themes";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useInotrobotUIStore } from "@/stores/inotrobot-ui-store";

const themeModes = ["system", "light", "dark"] as const;

export function InotrobotSettingsPanel() {
  const { resolvedTheme, setTheme, theme } = useTheme();
  const contrast = useInotrobotUIStore((state) => state.contrast);
  const motion = useInotrobotUIStore((state) => state.motion);
  const toggleContrast = useInotrobotUIStore((state) => state.toggleContrast);
  const toggleMotion = useInotrobotUIStore((state) => state.toggleMotion);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/70">
      <CardContent className="space-y-5 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
              Settings
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
              Theme and accessibility
            </h2>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-2.5 dark:border-white/10 dark:bg-white/5">
            <Settings2 className="h-5 w-5 text-sky-600 dark:text-cyan-200" />
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Visual mode
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {themeModes.map((mode) => (
              <Button
                className="h-10"
                key={mode}
                onClick={() => setTheme(mode)}
                variant={theme === mode ? "default" : "outline"}
              >
                {mode === "dark" ? <MoonStar className="mr-2 h-4 w-4" /> : null}
                {mode === "system" ? <Sparkles className="mr-2 h-4 w-4" /> : null}
                {mode}
              </Button>
            ))}
          </div>
          <p className="inotrobot-muted text-sm text-slate-500 dark:text-slate-300">
            Active theme: {mounted ? resolvedTheme ?? theme : "loading"}
          </p>
        </div>

        <div className="space-y-3 rounded-[1.4rem] border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/5">
          <ToggleRow
            checked={motion === "reduced"}
            description="Trim animation and motion intensity across the BOT workspace."
            icon={<Sparkles className="h-4 w-4 text-sky-500" />}
            label="Reduced motion"
            onCheckedChange={toggleMotion}
          />
          <ToggleRow
            checked={contrast === "high"}
            description="Strengthen borders and text contrast for clearer cashier operations."
            icon={<Contrast className="h-4 w-4 text-violet-500" />}
            label="High contrast"
            onCheckedChange={toggleContrast}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="neutral">next-themes</Badge>
          <Badge variant="warning">Zustand a11y state</Badge>
        </div>
      </CardContent>
    </Card>
  );
}

function ToggleRow({
  checked,
  description,
  icon,
  label,
  onCheckedChange,
}: {
  checked: boolean;
  description: string;
  icon: React.ReactNode;
  label: string;
  onCheckedChange: () => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {icon}
          <span className="font-semibold text-slate-950 dark:text-white">{label}</span>
        </div>
        <p className="inotrobot-muted mt-2 text-sm leading-6 text-slate-500 dark:text-slate-300">
          {description}
        </p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </label>
  );
}
