"use client";

import { useState } from "react";
import { ArrowRight, LogIn } from "lucide-react";

import { useInotrobotAuth } from "@/components/inotrobot/providers/inotrobot-auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useInotrobotSimulatorStore } from "@/stores/inotrobot-simulator-store";

export function InotrobotLoginView() {
  const { login } = useInotrobotAuth();
  const resolvePostAuthView = useInotrobotSimulatorStore((state) => state.resolvePostAuthView);
  const setNotice = useInotrobotSimulatorStore((state) => state.setNotice);
  const setView = useInotrobotSimulatorStore((state) => state.setView);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="space-y-6 p-6">
          <div>
            <Badge variant="neutral">Login</Badge>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
              Sandbox login for the BOT dashboard
            </h2>
            <p className="inotrobot-muted mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">
              The UML login branch is intentionally test-friendly right now. Any email and
              password combination is accepted so you can move directly into the merchant view.
            </p>
          </div>

          <form
            className="grid gap-4 md:max-w-xl"
            onSubmit={async (event) => {
              event.preventDefault();
              setPending(true);
              const result = await login({ email, password });
              setPending(false);

              if (!result.success) {
                setNotice({
                  message: result.error.message,
                  title: "Login failed",
                  tone: "error",
                });
                return;
              }

              const target = resolvePostAuthView();
              setNotice({
                message: `Sandbox login succeeded and routed you to ${target}.`,
                title: "Login simulated",
                tone: "success",
              });
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="inotrobot-login-email">Email</Label>
              <Input
                id="inotrobot-login-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="merchant@bot.cash"
                value={email}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inotrobot-login-password">Password</Label>
              <Input
                id="inotrobot-login-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter any password"
                type="password"
                value={password}
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button className="h-11" disabled={pending} type="submit">
                <LogIn className="mr-2 h-4 w-4" />
                {pending ? "Logging in..." : "Login"}
              </Button>
              <Button
                className="h-11"
                onClick={() => setView("register")}
                type="button"
                variant="outline"
              >
                Go to register
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="space-y-4 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-sky-600 dark:text-cyan-300">
              Login rules
            </p>
            <h3 className="mt-2 text-lg font-semibold tracking-tight text-slate-950 dark:text-white">
              Current sandbox behavior
            </h3>
          </div>
          <div className="space-y-3 rounded-[1.4rem] border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Accepts any email and password
            </p>
            <p className="inotrobot-muted text-sm leading-6 text-slate-500 dark:text-slate-300">
              This is intentional so the auth flow stays easy to demo while the rest of the
              UML dashboard is under active sandbox development.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
