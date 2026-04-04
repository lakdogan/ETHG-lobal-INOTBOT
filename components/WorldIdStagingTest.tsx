"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import QRCode from "react-qr-code";
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  LoaderCircle,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
  type LucideIcon,
} from "lucide-react";
import { type IDKitResult, type RpContext } from "@worldcoin/idkit-core";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/toaster";
import { getWorldIdErrorMessage, isWorldIdAbortError } from "@/lib/world/error";
import { createWorldIdRequest, getWorldIdOpenUrl } from "@/lib/world/request";
import type {
  RPSignatureResponse,
  SimulatorFlowConfig,
  SimulatorStatus,
  VerifyProofResult,
} from "@/types/world-staging";

type StageKey = "request" | "connect" | "verify";
type StageState = "idle" | "active" | "complete" | "error";

interface WorldIdStagingTestProps {
  action: string;
  appId?: string;
  environment: "staging" | "production";
  rpId?: string;
}

function prettyJson(value: unknown) {
  return JSON.stringify(value, null, 2);
}

function formatTimestamp(value?: number | null) {
  if (!value) {
    return "Pending";
  }

  const milliseconds = value < 1_000_000_000_000 ? value * 1000 : value;

  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "2-digit",
    second: "2-digit",
  }).format(new Date(milliseconds));
}

function truncateMiddle(value?: string | null, head = 8, tail = 6) {
  if (!value) {
    return "Missing";
  }

  if (value.length <= head + tail + 3) {
    return value;
  }

  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}

function getStatusVariant(status: SimulatorStatus) {
  if (status === "success") return "success";
  if (status === "error") return "danger";
  if (status === "waiting") return "warning";
  return "neutral";
}

function getStageChipClasses(isCurrent: boolean, state: StageState) {
  const base =
    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition-all duration-200";

  if (isCurrent) {
    return `${base} border-blue-500 bg-blue-50 text-blue-700 shadow-[0_0_0_2px_rgba(37,99,235,0.18)]`;
  }

  if (state === "complete") return `${base} border-blue-200 bg-white text-blue-600`;
  if (state === "error") return `${base} border-rose-200 bg-rose-50 text-rose-700`;
  if (state === "idle") return `${base} border-slate-200 bg-slate-50 text-slate-400`;

  return `${base} border-slate-200 bg-white text-slate-700`;
}

function getStageBlockClasses(state: StageState, isFocused: boolean) {
  const base = "h-full min-w-0 rounded-[1.55rem] border p-3.5 transition-all duration-300 xl:p-4";
  const focusRing = isFocused ? " ring-2 ring-blue-300 ring-offset-2 ring-offset-transparent" : "";
  const activeStyle = `${base} border-blue-500 bg-blue-50 shadow-[0_0_0_2px_rgba(37,99,235,0.25),0_18px_38px_rgba(37,99,235,0.08)]${focusRing}`;

  if (state === "complete") {
    return isFocused
      ? activeStyle
      : `${base} border-slate-200 bg-white shadow-[0_12px_24px_rgba(15,23,42,0.04)]`;
  }

  if (state === "error") {
    return `${base} border-red-300 bg-red-50 shadow-[0_14px_30px_rgba(248,113,113,0.10)]${focusRing}`;
  }

  if (state === "idle") {
    return `${base} border-slate-200 bg-white opacity-70 shadow-[0_12px_24px_rgba(15,23,42,0.04)]${focusRing}`;
  }

  return activeStyle;
}

function StatusPill({ status }: { status: SimulatorStatus }) {
  return (
    <Badge className="w-fit" variant={getStatusVariant(status)}>
      {status}
    </Badge>
  );
}

export function WorldIdStagingTest({
  action,
  appId,
  environment,
  rpId,
}: WorldIdStagingTestProps) {
  const { pushToast } = useToast();
  const [status, setStatus] = useState<SimulatorStatus>("idle");
  const [connectUrl, setConnectUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [idkitResponse, setIdkitResponse] = useState<IDKitResult | null>(null);
  const [verifyResponse, setVerifyResponse] = useState<VerifyProofResult | null>(null);
  const [verifyStatusCode, setVerifyStatusCode] = useState<number | null>(null);
  const [flowConfig, setFlowConfig] = useState<SimulatorFlowConfig | null>(null);
  const [signaturePayload, setSignaturePayload] = useState<RPSignatureResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const processedNonceRef = useRef<string | null>(null);
  const openUrl = connectUrl ? getWorldIdOpenUrl(connectUrl, environment) : null;

  useEffect(() => {
    if (!flowConfig) {
      return;
    }

    let isActive = true;
    const abortController = new AbortController();

    setConnectUrl(null);

    void (async () => {
      try {
        const request = await createWorldIdRequest({
          action: flowConfig.action,
          appId: flowConfig.appId,
          environment: flowConfig.environment,
          rpContext: flowConfig.rpContext,
          signal: "local-election-1",
        });

        if (!isActive) {
          return;
        }

        setConnectUrl(request.connectorURI || null);

        const completion = await request.pollUntilCompletion({
          pollInterval: 2_000,
          signal: abortController.signal,
          timeout: 180_000,
        });

        if (!isActive) {
          return;
        }

        if (!completion.success) {
          setStatus("error");
          setErrorMessage(getWorldIdErrorMessage(completion.error));
          return;
        }

        if (processedNonceRef.current === completion.result.nonce) {
          return;
        }

        processedNonceRef.current = completion.result.nonce;
        setIdkitResponse(completion.result);
        setStatus("waiting");
        setErrorMessage(null);

        try {
          const response = await fetch("/api/verify-proof", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              idkitResponse: completion.result,
              rp_id: rpId,
            }),
          });

          if (!isActive) {
            return;
          }

          const payload = (await response.json()) as VerifyProofResult;
          setVerifyStatusCode(response.status);
          setVerifyResponse(payload);

          if (!response.ok || !payload.success) {
            setStatus("error");
            setErrorMessage(payload.detail ?? payload.message ?? "World verification failed.");
            return;
          }

          setStatus("success");
          setErrorMessage(null);
        } catch {
          if (!isActive) {
            return;
          }

          setStatus("error");
          setErrorMessage("Network error while forwarding the proof to the backend.");
        }
      } catch (error) {
        if (!isActive || isWorldIdAbortError(error)) {
          return;
        }

        setStatus("error");
        setErrorMessage(getWorldIdErrorMessage(error));
      }
    })();

    return () => {
      isActive = false;
      abortController.abort();
    };
  }, [flowConfig, rpId]);

  const requestState: StageState =
    status === "error" && !signaturePayload
      ? "error"
      : isSubmitting
        ? "active"
        : signaturePayload
          ? "complete"
          : "active";
  const connectState: StageState =
    !signaturePayload
      ? "idle"
      : status === "error" && !idkitResponse
        ? "error"
        : idkitResponse || verifyResponse || status === "success"
          ? "complete"
          : connectUrl || flowConfig
            ? "active"
            : "idle";
  const verifyState: StageState =
    !idkitResponse && !verifyResponse
      ? connectState === "complete"
        ? "active"
        : "idle"
      : status === "error"
        ? "error"
        : status === "success"
          ? "complete"
          : "active";
  const stageStates: Record<StageKey, StageState> = {
    connect: connectState,
    request: requestState,
    verify: verifyState,
  };
  const currentStage: StageKey =
    verifyState !== "idle"
      ? "verify"
      : connectState !== "idle"
        ? "connect"
        : "request";
  const nextAction =
    isSubmitting
      ? "Backend is creating a fresh RP signature and nonce."
      : status === "error" && errorMessage
        ? errorMessage
        : !signaturePayload
          ? "Generate a fresh request to create the short-lived RP signature."
          : !connectUrl
            ? flowConfig
              ? "Continue in World App or wait for the World ID handoff URL."
              : "Preparing the World ID handoff URL."
            : !idkitResponse
              ? environment === "staging"
                ? "Scan the QR code with World App, or copy the QR data into simulator.worldcoin.org immediately."
                : "Scan the QR code or open the connect URL in World App immediately."
              : !verifyResponse
                ? "Forwarding the proof to the verify endpoint."
                : status === "success"
                  ? "Verification succeeded. Review the payloads on the right."
                  : "Inspect the backend response and request a fresh proof if needed.";

  function copyText(value: string | null | undefined, message: string) {
    if (!value) {
      return;
    }

    navigator.clipboard.writeText(value);
    pushToast(message, "success");
  }

  async function handleConnect() {
    if (!appId || !rpId) {
      setStatus("error");
      setErrorMessage(
        "Set WORLD_APP_ID and WORLD_RP_ID before starting the IDKit flow.",
      );
      return;
    }

    setIsSubmitting(true);
    setStatus("waiting");
    setConnectUrl(null);
    setErrorMessage(null);
    setIdkitResponse(null);
    setVerifyResponse(null);
    setVerifyStatusCode(null);
    setFlowConfig(null);
    setSignaturePayload(null);
    processedNonceRef.current = null;

    try {
      const response = await fetch("/api/rp-signature", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action }),
      });

      const payload = (await response.json()) as RPSignatureResponse & {
        message?: string;
      };

      if (!response.ok) {
        setStatus("error");
        setErrorMessage(payload.message ?? "Failed to fetch the RP signature.");
        return;
      }

      const rpContext: RpContext = {
        created_at: payload.created_at,
        expires_at: payload.expires_at,
        nonce: payload.nonce,
        rp_id: rpId,
        signature: payload.sig,
      };

      setSignaturePayload(payload);
      setFlowConfig({
        action,
        appId: appId as `app_${string}`,
        environment,
        rpContext,
      });
    } catch {
      setStatus("error");
      setErrorMessage("Network error while requesting the RP signature.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-blue-50 px-1 py-1 text-slate-900 sm:px-2 sm:py-2 lg:h-screen lg:overflow-hidden">
      <div className="mx-auto flex min-h-[calc(100vh-0.5rem)] w-full max-w-[calc(100vw-0.5rem)] flex-col overflow-hidden rounded-[1.85rem] border border-blue-100 bg-white/92 shadow-[0_26px_90px_rgba(37,99,235,0.10)] backdrop-blur-xl lg:h-[calc(100vh-0.75rem)]">
        <StagingNavbar
          currentStage={currentStage}
          environment={environment}
          stageStates={stageStates}
          status={status}
        />

        <div className="flex-1 min-h-0 px-3 pb-2 pt-2 sm:px-4 sm:pb-3 lg:overflow-hidden lg:px-5 lg:pt-3 xl:px-6">
          <div className="grid h-full min-h-0 gap-3 lg:grid-cols-[240px_minmax(0,1fr)] xl:gap-4">
            <StagingHeroPanel
              appId={appId}
              environment={environment}
              expiresAt={signaturePayload?.expires_at}
              isSubmitting={isSubmitting}
              onRequest={() => void handleConnect()}
              rpId={rpId}
              status={status}
            />

            <FlowShell
              connectUrl={connectUrl}
              environment={environment}
              errorMessage={errorMessage}
              idkitResponse={idkitResponse}
              nextAction={nextAction}
              signaturePayload={signaturePayload}
              status={status}
              verifyResponse={verifyResponse}
              verifyStatusCode={verifyStatusCode}
            >
              <div className="grid h-full min-h-0 gap-3 lg:grid-cols-3">
                <StageBlock
                  description="Mint a short-lived RP signature before opening IDKit."
                  icon={KeyRound}
                  isFocused={currentStage === "request"}
                  state={requestState}
                  step={1}
                  title="Request"
                >
                  <div className="grid gap-2 sm:grid-cols-2">
                    <InlineMetric label="App ID" value={truncateMiddle(appId, 8, 8)} />
                    <InlineMetric label="RP ID" value={truncateMiddle(rpId, 8, 8)} />
                    <InlineMetric
                      label="Nonce"
                      value={signaturePayload ? truncateMiddle(signaturePayload.nonce, 10, 8) : "Not created"}
                    />
                    <InlineMetric
                      label="Expires"
                      value={formatTimestamp(signaturePayload?.expires_at)}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      className="h-10"
                      disabled={isSubmitting}
                      onClick={() => void handleConnect()}
                    >
                      {isSubmitting ? (
                        <>
                          <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                          Requesting...
                        </>
                      ) : (
                        <>
                          Fresh request
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                    {signaturePayload ? (
                      <Button
                        className="h-10"
                        onClick={() =>
                          copyText(
                            prettyJson(signaturePayload),
                            "RP signature payload copied.",
                          )
                        }
                        type="button"
                        variant="outline"
                      >
                        <Copy className="mr-2 h-4 w-4" />
                        Copy payload
                      </Button>
                    ) : null}
                  </div>

                  <p className="text-sm leading-5 text-slate-600">
                    Only nonce, expiry, and signature leave the server. The signing key stays
                    private.
                  </p>
                </StageBlock>

                <StageBlock
                  description="Use the fresh handoff URL immediately in World App or the simulator."
                  icon={QrCode}
                  isFocused={currentStage === "connect"}
                  state={connectState}
                  step={2}
                  title="Connect"
                >
                  <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_132px]">
                    <div className="min-w-0 rounded-[1.1rem] border border-slate-200 bg-white px-3.5 py-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-700">
                        Connect URL
                      </p>
                      <p className="mt-2 max-h-[110px] overflow-auto break-all text-sm leading-5 text-slate-700">
                        {connectUrl ?? "A fresh World ID URL will appear here after requesting a session."}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          className="h-9"
                          disabled={!connectUrl}
                          onClick={() =>
                            copyText(
                              connectUrl,
                              environment === "staging"
                                ? "QR data copied for simulator."
                                : "Connect URL copied.",
                            )
                          }
                          type="button"
                          variant="outline"
                        >
                          <Copy className="mr-2 h-4 w-4" />
                          {environment === "staging" ? "Copy QR data" : "Copy URL"}
                        </Button>
                        <Button
                          className="h-9"
                          disabled={!openUrl}
                          onClick={() => {
                            if (!openUrl) {
                              return;
                            }

                            window.open(openUrl, "_blank", "noopener,noreferrer");
                          }}
                          type="button"
                          variant="secondary"
                        >
                          <ExternalLink className="mr-2 h-4 w-4" />
                          {environment === "staging" ? "Open simulator" : "Open"}
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-center rounded-[1.1rem] border border-slate-200 bg-white p-2.5">
                      {connectUrl ? (
                        <div className="rounded-[1rem] bg-white p-2 shadow-[0_10px_26px_rgba(15,23,42,0.08)]">
                          <QRCode size={112} value={connectUrl} />
                        </div>
                      ) : (
                        <div className="flex h-[128px] w-[128px] items-center justify-center rounded-[1rem] border border-dashed border-slate-200 bg-slate-50 text-slate-400">
                          <ScanLine className="h-7 w-7" />
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-sm leading-5 text-slate-600">
                    These URLs expire fast. In staging, scan the raw QR or paste copied QR data into the simulator.
                  </p>
                </StageBlock>

                <StageBlock
                  description="Watch proof capture and backend relay without leaving this view."
                  icon={ShieldCheck}
                  isFocused={currentStage === "verify"}
                  state={verifyState}
                  step={3}
                  title="Verify"
                >
                  <div className="grid gap-2.5">
                    <VerificationSummaryRow
                      label="IDKit proof"
                      tone={idkitResponse ? "success" : verifyState === "error" ? "danger" : "warning"}
                      value={
                        idkitResponse
                          ? "Received"
                          : connectUrl
                            ? "Waiting for completion"
                            : "Not started"
                      }
                    />
                    <VerificationSummaryRow
                      label="Backend relay"
                      tone={
                        status === "success"
                          ? "success"
                          : verifyState === "error"
                            ? "danger"
                            : "warning"
                      }
                      value={
                        verifyStatusCode
                          ? `${verifyStatusCode} ${verifyResponse?.success ? "OK" : "Response"}`
                          : "Pending"
                      }
                    />
                  </div>

                  <div className="rounded-[1.1rem] border border-slate-200 bg-white px-3.5 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-700">
                      Relay note
                    </p>
                    <p className="mt-2 text-sm leading-5 text-slate-700">
                      {status === "success"
                        ? "The backend accepted the proof. Compare all payloads side by side below."
                        : errorMessage
                          ? errorMessage
                          : "When IDKit completes, the proof and verify response will populate in the inspect row."}
                    </p>
                  </div>

                  <p className="text-sm leading-5 text-slate-600">
                    The staging workbench keeps request, scan, and inspect in one readable pass.
                  </p>
                </StageBlock>
              </div>
            </FlowShell>
          </div>
        </div>

        <StagingFooter />
      </div>
    </main>
  );
}

function StagingNavbar({
  currentStage,
  environment,
  stageStates,
  status,
}: {
  currentStage: StageKey;
  environment: "staging" | "production";
  stageStates: Record<StageKey, StageState>;
  status: SimulatorStatus;
}) {
  const navStages: Array<{ icon: LucideIcon; key: StageKey; label: string }> = [
    { icon: KeyRound, key: "request", label: "Request" },
    { icon: QrCode, key: "connect", label: "Connect" },
    { icon: ShieldCheck, key: "verify", label: "Verify" },
  ];

  return (
    <header className="sticky top-0 z-20 shrink-0 border-b border-blue-100 bg-white/95 backdrop-blur-xl">
      <div className="flex flex-col gap-2 px-4 py-1.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:px-6 xl:px-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[1rem] border border-blue-200 bg-blue-900 text-white shadow-sm">
            <img alt="HumanGate logo" className="h-6.5 w-6.5 rounded-lg" src="/humangate-logo.svg" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-slate-950">HumanGate</p>
            <p className="text-[13px] text-slate-600">World ID staging harness</p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5 lg:justify-center">
          {navStages.map((stage, index) => (
            <div className="flex items-center gap-2" key={stage.key}>
              <div className={getStageChipClasses(currentStage === stage.key, stageStates[stage.key])}>
                <stage.icon className="h-4 w-4" />
                <span>{stage.label}</span>
                {stageStates[stage.key] === "complete" ? (
                  <Check className="h-4 w-4 text-blue-600" />
                ) : null}
              </div>
              {index < navStages.length - 1 ? (
                <ArrowRight className="hidden h-4 w-4 text-blue-200 sm:block" />
              ) : null}
            </div>
          ))}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={environment === "staging" ? "warning" : "neutral"}>
            {environment}
          </Badge>
          <StatusPill status={status} />
        </div>
      </div>
    </header>
  );
}

function StagingHeroPanel({
  appId,
  environment,
  expiresAt,
  isSubmitting,
  onRequest,
  rpId,
  status,
}: {
  appId?: string;
  environment: "staging" | "production";
  expiresAt?: number;
  isSubmitting: boolean;
  onRequest: () => void;
  rpId?: string;
  status: SimulatorStatus;
}) {
  const isConfigured = Boolean(appId && rpId);

  return (
    <section className="flex h-full min-h-0 flex-col justify-between overflow-hidden rounded-[1.65rem] border border-blue-100 bg-white p-3.5 shadow-[0_18px_45px_rgba(37,99,235,0.05)]">
      <div className="space-y-3.5">
        <div className="flex flex-wrap gap-2">
          <Badge className="w-fit border-blue-200 bg-blue-50 text-blue-600" variant="neutral">
            Staging harness
          </Badge>
          <Badge className="w-fit" variant={isConfigured ? "success" : "warning"}>
            {isConfigured ? "Config ready" : "Config missing"}
          </Badge>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-blue-600">
            Control rail
          </p>
          <h1 className="max-w-[10ch] text-[2.2rem] font-semibold leading-[0.92] tracking-[-0.05em] text-slate-950 sm:text-[2.45rem] lg:text-[2.3rem] xl:text-[2.55rem]">
            One screen.
            <br />
            Full proof context.
          </h1>
          <p className="max-w-sm text-sm leading-6 text-slate-600">
            Compact staging rail for fast RP-signature, QR handoff, and verify-relay checks.
          </p>
        </div>

        <Button className="h-10 w-full shadow-lg" onClick={onRequest}>
          {isSubmitting ? (
            <>
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              Requesting...
            </>
          ) : (
            <>
              Fresh request
              <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>

        <div className="rounded-[1.2rem] border border-blue-100 bg-blue-50/45 px-3.5 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-700">
            Fast loop
          </p>
          <div className="mt-2 space-y-1.5 text-sm leading-5 text-slate-600">
            <p>1. Request a fresh nonce and signature.</p>
            <p>2. Open the handoff immediately in World App.</p>
            <p>3. Compare proof and backend relay below.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-2 pt-4 sm:grid-cols-2 lg:grid-cols-1">
        <HeroMetric label="Environment" value={environment === "staging" ? "Staging" : "Production"} />
        <HeroMetric label="Session status" value={status === "waiting" ? "In progress" : capitalizeLabel(status)} />
        <HeroMetric label="Expires at" value={formatTimestamp(expiresAt)} />
        <HeroMetric label="App / RP" value={isConfigured ? "Ready" : "Missing env"} />
      </div>
    </section>
  );
}

function FlowShell({
  children,
  connectUrl,
  environment,
  errorMessage,
  idkitResponse,
  nextAction,
  signaturePayload,
  status,
  verifyResponse,
  verifyStatusCode,
}: {
  children: ReactNode;
  connectUrl: string | null;
  environment: "staging" | "production";
  errorMessage: string | null;
  idkitResponse: IDKitResult | null;
  nextAction: string;
  signaturePayload: RPSignatureResponse | null;
  status: SimulatorStatus;
  verifyResponse: VerifyProofResult | null;
  verifyStatusCode: number | null;
}) {
  const openUrl = connectUrl ? getWorldIdOpenUrl(connectUrl, environment) : null;

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-[1.7rem] border border-blue-100 bg-gradient-to-br from-white via-blue-50/35 to-slate-50 p-3 shadow-[0_20px_60px_rgba(37,99,235,0.08)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-blue-600">
            Command center
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-950 xl:text-[1.35rem]">
            One-screen staging workbench.
          </h2>
        </div>
        <Badge className="hidden border-blue-200 bg-blue-50 text-blue-600 lg:inline-flex" variant="neutral">
          IDKit + verify relay
        </Badge>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.95fr)]">
        <div className="rounded-[1.35rem] border border-blue-100 bg-white px-4 py-3 shadow-[0_12px_30px_rgba(37,99,235,0.06)]">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-2 text-blue-600 shadow-sm">
              {status === "waiting" ? (
                <LoaderCircle className="h-5 w-5 animate-spin" />
              ) : status === "success" ? (
                <Check className="h-5 w-5" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-600">
                Next action
              </p>
              <p className="mt-1 text-base font-semibold text-slate-950">
                Keep the active request fresh.
              </p>
              <p className="mt-2 text-sm leading-5 text-slate-600">{nextAction}</p>
            </div>
          </div>

          {errorMessage ? (
            <Alert className="mt-3 border-rose-200 bg-rose-50 px-4 py-3">
              <p className="text-sm leading-5 text-rose-700">{errorMessage}</p>
            </Alert>
          ) : (
            <p className="mt-3 text-sm leading-5 text-slate-500">
              All inspect panels stay visible below, so request, proof, and backend relay can be
              compared side by side.
            </p>
          )}
        </div>

        <div className="rounded-[1.35rem] border border-blue-100 bg-white px-4 py-3 shadow-[0_12px_30px_rgba(37,99,235,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-600">
                Live summary
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-950">Readable diagnostics</p>
            </div>
            <StatusPill status={status} />
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <SummaryMetric label="Request" value={signaturePayload ? "Ready" : "Idle"} />
            <SummaryMetric
              label="Proof"
              value={idkitResponse ? "Captured" : connectUrl ? "Pending" : "Idle"}
            />
            <SummaryMetric
              label="Relay"
              value={
                verifyStatusCode
                  ? `${verifyStatusCode}${verifyResponse?.success ? " OK" : ""}`
                  : "Pending"
              }
            />
          </div>

          <p className="mt-3 text-sm leading-5 text-slate-600">
            Fresh handoff URLs expire quickly. Open them right away or request a new session.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <a
              className="inline-flex h-9 items-center justify-center rounded-full border border-blue-200 bg-white px-4 text-sm font-semibold text-blue-700 shadow-sm transition-all duration-200 hover:border-blue-300 hover:bg-blue-50/70"
              href="/"
            >
              Product page
              <ExternalLink className="ml-2 h-4 w-4" />
            </a>
            {connectUrl ? (
              <a
                className="inline-flex h-9 items-center justify-center rounded-full border border-blue-200 bg-white px-4 text-sm font-semibold text-blue-700 shadow-sm transition-all duration-200 hover:border-blue-300 hover:bg-blue-50/70"
                href={openUrl ?? connectUrl}
                rel="noreferrer"
                target="_blank"
              >
                {environment === "staging" ? "Open simulator" : "Open URL"}
                <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            ) : null}
          </div>

          <p className="mt-3 text-xs font-medium text-slate-500">
            Expires:{" "}
            <span className="font-semibold text-slate-700">
              {formatTimestamp(signaturePayload?.expires_at)}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-3 grid min-h-0 flex-1 gap-3 lg:grid-rows-[minmax(0,1.06fr)_minmax(0,0.94fr)]">
        <div className="min-h-0">{children}</div>
        <div className="grid min-h-0 gap-3 lg:grid-cols-3">
          <DebugJsonCard
            subtitle="Server-generated nonce, expiry, and signature."
            title="RP signature payload"
            value={signaturePayload ?? { message: "No request created yet." }}
          />

          <DebugJsonCard
            subtitle="Raw result returned by IDKit."
            title="Raw IDKit response"
            value={idkitResponse ?? { message: "Waiting for IDKit completion." }}
          />

          <DebugJsonCard
            footer={
              <p className="text-xs text-slate-500">
                HTTP status:{" "}
                <span className="font-semibold text-slate-900">{verifyStatusCode ?? "pending"}</span>
              </p>
            }
            subtitle="Direct relay to /api/verify-proof."
            title="Verify API response"
            value={verifyResponse ?? { message: "No verification result yet." }}
          />
        </div>
      </div>
    </section>
  );
}

function StageBlock({
  children,
  description,
  icon: Icon,
  isFocused,
  state,
  step,
  title,
}: {
  children: ReactNode;
  description: string;
  icon: LucideIcon;
  isFocused: boolean;
  state: StageState;
  step: number;
  title: string;
}) {
  return (
    <div className={getStageBlockClasses(state, isFocused)}>
      <div className="flex h-full min-h-[248px] flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8.5 w-8.5 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm font-semibold text-slate-900 shadow-sm">
              {step}
            </div>
            <div className="flex h-8.5 w-8.5 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-700">
              <Icon className="h-4 w-4" />
            </div>
          </div>
          <StatusBadgeForStage state={state} />
        </div>

        <div className="space-y-1">
          <h3 className="text-lg font-semibold tracking-tight text-slate-950">{title}</h3>
          <p className="text-sm leading-5 text-slate-600">{description}</p>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3">{children}</div>
      </div>
    </div>
  );
}

function StatusBadgeForStage({ state }: { state: StageState }) {
  if (state === "complete") {
    return (
      <div className="rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">
        Ready
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="rounded-full border border-rose-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">
        Error
      </div>
    );
  }

  if (state === "idle") {
    return (
      <div className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
        Idle
      </div>
    );
  }

  return (
    <div className="rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">
      Active
    </div>
  );
}

function InlineMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.1rem] border border-slate-200 bg-white px-3.5 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
        {label}
      </p>
      <p className="mt-1.5 break-all text-sm font-semibold leading-5 text-slate-900">{value}</p>
    </div>
  );
}

function VerificationSummaryRow({
  label,
  tone,
  value,
}: {
  label: string;
  tone: "success" | "warning" | "danger";
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[1.1rem] border border-slate-200 bg-white px-3.5 py-3">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
          {label}
        </p>
        <p className="mt-1 text-sm font-semibold text-slate-900">{value}</p>
      </div>
      <Badge variant={tone}>{tone === "danger" ? "Issue" : tone === "warning" ? "Pending" : "Done"}</Badge>
    </div>
  );
}

function DebugJsonCard({
  footer,
  subtitle,
  title,
  value,
}: {
  footer?: ReactNode;
  subtitle: string;
  title: string;
  value: unknown;
}) {
  return (
    <Card className="min-h-0 h-full overflow-hidden rounded-[1.55rem] border border-blue-100 bg-white shadow-[0_18px_45px_rgba(37,99,235,0.05)]">
      <CardContent className="flex h-full min-h-0 flex-col p-4">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-950">{title}</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">{subtitle}</p>
          </div>
          <TerminalSquare className="mt-0.5 h-4.5 w-4.5 text-blue-500" />
        </div>

        <Separator className="mb-3 bg-slate-200" />

        <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-all rounded-[1.05rem] border border-slate-200 bg-slate-950 px-3 py-2.5 text-[11px] leading-5 text-slate-100">
          {prettyJson(value)}
        </pre>

        {footer ? <div className="mt-3">{footer}</div> : null}
      </CardContent>
    </Card>
  );
}

function StagingFooter() {
  return (
    <footer className="shrink-0 border-t border-slate-200/80 px-4 py-1 sm:px-5 lg:px-6 xl:px-7">
      <div className="flex flex-col gap-1.5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <p>Built for quick RP signature, QR handoff, and backend verify checks.</p>
        <a
          className="inline-flex items-center gap-1.5 font-semibold text-blue-700 transition hover:text-blue-800"
          href="/"
        >
          Open product flow
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </footer>
  );
}

function HeroMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.2rem] border border-blue-100 bg-blue-50/55 px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-600">
        {label}
      </p>
      <p className="mt-1.5 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function SummaryMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1rem] border border-slate-200 bg-slate-50 px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function capitalizeLabel(value: string) {
  if (!value) return "Unknown";
  return value.charAt(0).toUpperCase() + value.slice(1).replaceAll("-", " ");
}
