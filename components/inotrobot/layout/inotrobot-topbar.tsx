"use client";

import { Menu, MoonStar, ShieldCheck, Sparkles, SunMedium } from "lucide-react";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

import { useInotrobotAuth } from "@/components/inotrobot/providers/inotrobot-auth-provider";
import { InotrobotBrand } from "@/components/inotrobot/layout/inotrobot-brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useInotrobotSimulatorStore } from "@/stores/inotrobot-simulator-store";
import { useInotrobotUIStore } from "@/stores/inotrobot-ui-store";

const themeModes = ["system", "light", "dark"] as const;

export function InotrobotTopbar() {
  const { resolvedTheme, setTheme, theme } = useTheme();
  const { logout, session } = useInotrobotAuth();
  const contrast = useInotrobotUIStore((state) => state.contrast);
  const motion = useInotrobotUIStore((state) => state.motion);
  const toggleContrast = useInotrobotUIStore((state) => state.toggleContrast);
  const toggleMotion = useInotrobotUIStore((state) => state.toggleMotion);
  const toggleNav = useInotrobotUIStore((state) => state.toggleNav);
  const setNotice = useInotrobotSimulatorStore((state) => state.setNotice);
  const setView = useInotrobotSimulatorStore((state) => state.setView);
  const [mounted, setMounted] = useState(false);
  const initials = session?.merchant.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 p-4 shadow-[0_20px_70px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/70">
      <div className="flex flex-col gap-4 2xl:flex-row 2xl:items-center 2xl:justify-between">
        <div className="flex items-center gap-3">
          <Button
            aria-label="Open navigation"
            className="h-11 w-11 px-0 lg:hidden"
            onClick={() => toggleNav()}
            type="button"
            variant="outline"
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div>
            <InotrobotBrand
              logoClassName="h-10 w-10"
              subtitle="Infrastructure as a Service"
              titleClassName="text-base tracking-[0.22em]"
            />
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
              Merchant and checkout workflow control
            </h1>
          </div>
        </div>

        <div className="flex flex-col gap-3 xl:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className="h-10"
              onClick={() => {
                if (session) {
                  logout();
                  setView("login");
                  setNotice({
                    message:
                      "Sandbox auth was reset. You can now test login and registration again.",
                    title: "Session cleared",
                    tone: "warning",
                  });
                  return;
                }

                setView("login");
              }}
              type="button"
            >
              <ShieldCheck className="mr-2 h-4 w-4" />
              Sandbox auth
            </Button>
            {!session ? (
              <>
                <Button
                  className="h-10"
                  onClick={() => setView("login")}
                  type="button"
                  variant="outline"
                >
                  Login
                </Button>
                <Button
                  className="h-10"
                  onClick={() => setView("register")}
                  type="button"
                  variant="outline"
                >
                  Register
                </Button>
              </>
            ) : (
              <Badge variant="success">Auth active</Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-2 rounded-full border border-slate-200 bg-white/85 p-1 dark:border-white/10 dark:bg-white/5">
              {themeModes.map((mode) => (
                <Button
                  className="h-9 px-4"
                  key={mode}
                  onClick={() => setTheme(mode)}
                  type="button"
                  variant={theme === mode ? "default" : "outline"}
                >
                  {mode === "dark" ? <MoonStar className="mr-2 h-4 w-4" /> : null}
                  {mode === "light" ? <SunMedium className="mr-2 h-4 w-4" /> : null}
                  {mode === "system" ? <Sparkles className="mr-2 h-4 w-4" /> : null}
                  {mode}
                </Button>
              ))}
            </div>

            <div className="rounded-[1.35rem] border border-slate-200 bg-white/85 px-4 py-3 dark:border-white/10 dark:bg-white/5">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  Reduced motion
                  <Switch checked={motion === "reduced"} onCheckedChange={toggleMotion} />
                </label>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  High contrast
                  <Switch checked={contrast === "high"} onCheckedChange={toggleContrast} />
                </label>
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Theme: {mounted ? resolvedTheme ?? theme : "loading"}
              </p>
            </div>

            {session ? (
              <div className="flex items-center gap-3 rounded-full border border-slate-200 bg-white px-2 py-1 pr-4 dark:border-white/10 dark:bg-white/5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[linear-gradient(135deg,#0ea5e9,#8b5cf6)] text-sm font-semibold text-white">
                  {initials}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-950 dark:text-white">
                    {session.merchant.name}
                  </p>
                  <p className="inotrobot-muted text-xs text-slate-500 dark:text-slate-300">
                    {session.organizationSlug} / {session.merchant.role}
                  </p>
                </div>
              </div>
            ) : (
              <Badge variant="warning">Testing auth views</Badge>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
