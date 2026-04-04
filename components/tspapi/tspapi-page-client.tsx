"use client";

import { useState } from "react";

import { WorldIdCard } from "@/components/world-id/world-id-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { inspectWalletConnectSession } from "@/tspapi/services/wallet-connect-service";
import type { ServiceResult } from "@/tspapi/types/service";
import type { WalletConnectSessionSnapshot } from "@/tspapi/types/wallet-connect";
import type { WorldIdVerifyRouteData } from "@/tspapi/types/world-id";
import type { VerificationStatus } from "@/types/verification";
import type { WorldVerifyPayload } from "@/types/world";

interface TspapiPageClientProps {
  worldAction: string;
  worldAppId: string;
  worldEnvironment: "staging" | "production";
}

interface DemoRunResult {
  ranAt: string;
  walletConnect: ServiceResult<WalletConnectSessionSnapshot>;
  worldIdRpContext: unknown;
}

interface VerifyPanelResult {
  checkedAt: string;
  response: unknown;
}

function prettyJson(value: unknown) {
  return JSON.stringify(value, null, 2);
}

export function TspapiPageClient({
  worldAction,
  worldAppId,
  worldEnvironment,
}: TspapiPageClientProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [smokeResult, setSmokeResult] = useState<DemoRunResult | null>(null);
  const [smokeErrorMessage, setSmokeErrorMessage] = useState<string>();
  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>("idle");
  const [verificationResult, setVerificationResult] =
    useState<VerifyPanelResult | null>(null);
  const [verificationError, setVerificationError] = useState<string>();

  async function handleRunChecks() {
    setIsRunning(true);
    setSmokeErrorMessage(undefined);

    try {
      const [worldIdResponse, walletConnectResult] = await Promise.all([
        fetch("/api/tspapi/world/rp-context", {
          body: JSON.stringify({ action: worldAction }),
          headers: { "Content-Type": "application/json" },
          method: "POST",
        }).then(async (response) => ({
          body: await response.json().catch(() => null),
          ok: response.ok,
          status: response.status,
        })),
        inspectWalletConnectSession(),
      ]);

      setSmokeResult({
        ranAt: new Date().toISOString(),
        walletConnect: walletConnectResult,
        worldIdRpContext: worldIdResponse,
      });
    } catch (error) {
      setSmokeErrorMessage(
        error instanceof Error
          ? error.message
          : "The TSPAPI smoke test failed unexpectedly.",
      );
    } finally {
      setIsRunning(false);
    }
  }

  async function handleVerify(payload: WorldVerifyPayload) {
    setVerificationStatus("verifying");
    setVerificationError(undefined);
    setVerificationResult(null);

    try {
      const response = await fetch("/api/tspapi/world/verify", {
        body: JSON.stringify({
          fallbackAction: worldAction,
          idkitResponse: payload.idkitResponse,
          rpId: payload.rp_id,
          walletAddress: payload.walletAddress,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const body = (await response.json().catch(() => null)) as ServiceResult<WorldIdVerifyRouteData> | null;

      setVerificationResult({
        checkedAt: new Date().toISOString(),
        response: {
          ok: response.ok,
          status: response.status,
          body,
        },
      });

      if (!response.ok || !body?.success) {
        const errorCode = body?.error?.code;
        const nextStatus =
          errorCode === "DUPLICATE_CLAIM" ? "duplicate" : "rejected";

        setVerificationStatus(nextStatus);
        setVerificationError(
          body?.error?.message ?? "World ID verification failed.",
        );
        return;
      }

      setVerificationStatus("verified");
    } catch (error) {
      setVerificationStatus("rejected");
      setVerificationError(
        error instanceof Error
          ? error.message
          : "Unexpected network error while verifying World ID.",
      );
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.18),_transparent_28%),linear-gradient(180deg,_#020617,_#0f172a)] px-4 py-10 text-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <Card className="border-white/10 bg-slate-950/80 shadow-[0_30px_80px_rgba(2,6,23,0.45)]">
          <CardContent className="space-y-5 p-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-300">
                TSPAPI test page
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-white">
                Verify that the World ID flow still works
              </h1>
              <p className="max-w-3xl text-sm leading-6 text-slate-300">
                This page does two things: it can launch a real World ID verification
                against the new `tspapi` routes, and it can still run the smoke test
                for RP context generation plus WalletConnect session inspection.
              </p>
            </div>

            <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-300">
                  App ID
                </p>
                <p className="mt-2 break-all text-sm text-white">
                  {worldAppId || "Missing"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-300">
                  Action
                </p>
                <p className="mt-2 break-all text-sm text-white">{worldAction}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-300">
                  Environment
                </p>
                <p className="mt-2 text-sm text-white">{worldEnvironment}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <Card className="border-white/10 bg-slate-950/70">
            <CardContent className="space-y-5 p-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-300">
                  Real verification
                </p>
                <h2 className="text-2xl font-semibold tracking-tight text-white">
                  Test the live World ID proof flow
                </h2>
                <p className="text-sm leading-6 text-slate-300">
                  Use the button below to open the World ID flow. After the proof
                  finishes, the page sends the result to `/api/tspapi/world/verify`
                  and prints the exact response.
                </p>
              </div>

              <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                <WorldIdCard
                  canVerify
                  onVerify={handleVerify}
                  prepareEndpoint="/api/tspapi/world/rp-context"
                  verificationStatus={verificationStatus}
                  worldAction={worldAction}
                  worldAppId={worldAppId}
                  worldEnvironment={worldEnvironment}
                />
              </div>

              {verificationError ? (
                <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 p-4 text-sm text-rose-100">
                  {verificationError}
                </div>
              ) : null}

              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">
                  Latest verify response
                </p>
                <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-slate-950/90 p-4 text-xs leading-6 text-slate-200">
                  {prettyJson(
                    verificationResult ?? {
                      hint: "Run a World ID proof here to verify that the new system still works.",
                    },
                  )}
                </pre>
              </div>
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-slate-950/70">
            <CardContent className="space-y-5 p-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-300">
                  Smoke test
                </p>
                <h2 className="text-2xl font-semibold tracking-tight text-white">
                  Check the supporting services
                </h2>
                <p className="text-sm leading-6 text-slate-300">
                  This keeps the quick diagnostics you already had: one button for RP
                  context generation and WalletConnect session inspection.
                </p>
              </div>

              <Button
                className="h-11 w-full sm:w-auto"
                disabled={isRunning}
                onClick={() => void handleRunChecks()}
              >
                {isRunning ? "Running checks..." : "Run TSPAPI checks"}
              </Button>

              {smokeErrorMessage ? (
                <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 p-4 text-sm text-rose-100">
                  {smokeErrorMessage}
                </div>
              ) : null}

              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">
                  Latest smoke test result
                </p>
                <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-slate-950/90 p-4 text-xs leading-6 text-slate-200">
                  {prettyJson(
                    smokeResult ?? {
                      hint: "Click the button above to run the smoke checks.",
                    },
                  )}
                </pre>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
