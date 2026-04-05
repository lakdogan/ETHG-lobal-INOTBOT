"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";

import { useInotrobotAuth } from "@/components/inotrobot/providers/inotrobot-auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useInotrobotSimulatorStore } from "@/stores/inotrobot-simulator-store";

export function InotrobotRegisterView() {
  const { register } = useInotrobotAuth();
  const resolvePostAuthView = useInotrobotSimulatorStore((state) => state.resolvePostAuthView);
  const setNotice = useInotrobotSimulatorStore((state) => state.setNotice);
  const setView = useInotrobotSimulatorStore((state) => state.setView);
  const [proofOfHumanComplete, setProofOfHumanComplete] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="inotrobot-card rounded-[1.8rem] border border-slate-200/70 bg-white/80 shadow-[0_20px_70px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-slate-950/70">
        <CardContent className="space-y-6 p-6">
          <div>
            <Badge variant="neutral">Register</Badge>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
              Proof of Human, add name, then register
            </h2>
            <p className="inotrobot-muted mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-300">
              This view mirrors the UML registration branch exactly. Complete the simulated
              Proof of Human step first, then enter a name, email, and password.
            </p>
          </div>

          <div className="rounded-[1.5rem] border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-white/5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-950 dark:text-white">
                  Proof of Human
                </p>
                <p className="inotrobot-muted mt-1 text-sm leading-6 text-slate-500 dark:text-slate-300">
                  Required before the simulated register action is allowed.
                </p>
              </div>
              <Button
                className="h-10"
                onClick={() => setProofOfHumanComplete((current) => !current)}
                type="button"
                variant={proofOfHumanComplete ? "outline" : "default"}
              >
                {proofOfHumanComplete ? (
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                ) : (
                  <ShieldCheck className="mr-2 h-4 w-4" />
                )}
                {proofOfHumanComplete ? "Proof complete" : "Complete proof"}
              </Button>
            </div>
          </div>

          <form
            className="grid gap-4 md:max-w-xl"
            onSubmit={async (event) => {
              event.preventDefault();
              setPending(true);
              const result = await register({
                email,
                name,
                password,
                proofOfHumanComplete,
              });
              setPending(false);

              if (!result.success) {
                setNotice({
                  message: result.error.message,
                  title: "Retry input",
                  tone: "error",
                });
                return;
              }

              const target = resolvePostAuthView();
              setNotice({
                message: `Sandbox registration succeeded and routed you to ${target}.`,
                title: "Registration simulated",
                tone: "success",
              });
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="inotrobot-register-name">Add Name</Label>
              <Input
                id="inotrobot-register-name"
                onChange={(event) => setName(event.target.value)}
                placeholder="Maya Chen"
                value={name}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inotrobot-register-email">Email</Label>
              <Input
                id="inotrobot-register-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="owner@bot.cash"
                value={email}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inotrobot-register-password">Password</Label>
              <Input
                id="inotrobot-register-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Choose a sandbox password"
                type="password"
                value={password}
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button className="h-11" disabled={pending} type="submit">
                {pending ? "Registering..." : "Register"}
              </Button>
              <Button
                className="h-11"
                onClick={() => setView("login")}
                type="button"
                variant="outline"
              >
                Go to login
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
              Validation branch
            </p>
            <h3 className="mt-2 text-lg font-semibold tracking-tight text-slate-950 dark:text-white">
              Retry input trigger
            </h3>
          </div>
          <p className="inotrobot-muted text-sm leading-6 text-slate-500 dark:text-slate-300">
            Enter the exact name <span className="font-semibold">already taken</span> to
            simulate the UML retry branch before a successful registration.
          </p>
          <Badge variant="warning">Name already taken</Badge>
        </CardContent>
      </Card>
    </div>
  );
}
