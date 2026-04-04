"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Gift,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useAccount, useConnect, useDisconnect } from "wagmi";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/toaster";
import { WorldIdCard } from "@/components/world-id/world-id-card";
import { getResultCopy } from "@/lib/claim/result-copy";
import {
  fetchJsonWithTimeout,
  RequestTimeoutError,
} from "@/lib/utils/fetch-json-with-timeout";
import { useHydrated } from "@/lib/utils/use-hydrated";
import { isWalletConnectConfigured } from "@/lib/wallet/config";
import { clearWalletConnectStorage } from "@/lib/wallet/walletconnect-storage";
import type { ApiResponse, ClaimResponse } from "@/types/api";
import type { ClaimStatus } from "@/types/claim";
import type { VerificationStatus } from "@/types/verification";
import type { WorldVerifyPayload, WorldVerifyResult } from "@/types/world";

interface HomePageProps {
  worldAction: string;
  worldAppId: string;
  worldEnvironment: "staging" | "production";
}

type FlowState = "idle" | "active" | "blocked" | "complete" | "error";
type ConnectorState = "blocked" | "active" | "complete";
type StepKey = "wallet" | "verify" | "claim";

const STEP_SEQUENCE: StepKey[] = ["wallet", "verify", "claim"];
const FAST_EASE = "easeOut" as const;
const QUICK_TRANSITION = { duration: 0.2, ease: FAST_EASE };
const SHORT_TRANSITION = { duration: 0.18, ease: FAST_EASE };
const PANEL_TRANSITION = { duration: 0.15, ease: FAST_EASE };
const FLOW_STATE_STORAGE_KEY = "humangate.flow-state.v1";

interface PersistedFlowState {
  claimStatus: ClaimStatus;
  errorMessage?: string;
  nullifierHash?: string;
  verificationReceipt?: string;
  verificationStatus: VerificationStatus;
  walletAddress?: string;
}

export function HomePage({
  worldAction,
  worldAppId,
  worldEnvironment,
}: HomePageProps) {
  const { address, connector, isConnected } = useAccount();
  const { connectAsync, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { pushToast } = useToast();
  const isHydrated = useHydrated();

  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>("idle");
  const [claimStatus, setClaimStatus] = useState<ClaimStatus>("idle");
  const [nullifierHash, setNullifierHash] = useState<string>();
  const [verificationReceipt, setVerificationReceipt] = useState<string>();
  const [errorMessage, setErrorMessage] = useState<string>();
  const [selectedStep, setSelectedStep] = useState<StepKey>("wallet");
  const [isResettingDemo, setIsResettingDemo] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [connectingConnectorId, setConnectingConnectorId] = useState<string>();

  const walletAddress = isHydrated ? address : undefined;
  const walletConnected = isHydrated && isConnected;
  const result = getResultCopy(
    verificationStatus,
    claimStatus,
    errorMessage,
    walletConnected,
    {
      isClaiming,
      isConnectingWallet: Boolean(connectingConnectorId),
    },
  );
  const injectedConnector = connectors.find((connector) => connector.id === "injected");
  const metaMaskConnector = connectors.find((connector) => connector.id === "metaMaskSDK");
  const walletConnectConnector = connectors.find(
    (connector) => connector.id === "walletConnect",
  );

  const walletStepRef = useRef<HTMLDivElement | null>(null);
  const verifyStepRef = useRef<HTMLDivElement | null>(null);
  const claimStepRef = useRef<HTMLDivElement | null>(null);
  const previousWalletAddressRef = useRef<string>();
  const restoredSnapshotKeyRef = useRef<string | null>(null);

  const stepRefs = {
    wallet: walletStepRef,
    verify: verifyStepRef,
    claim: claimStepRef,
  };

  const walletStepState: FlowState = walletConnected ? "complete" : "active";
  const verifyStepState: FlowState =
    verificationStatus === "verified"
      ? "complete"
      : verificationStatus === "rejected"
        ? "error"
        : verificationStatus === "duplicate"
          ? "blocked"
          : verificationStatus === "preparing" || verificationStatus === "verifying"
            ? "active"
            : walletConnected
              ? "active"
              : "blocked";
  const claimStepState: FlowState =
    claimStatus === "claimed"
      ? "complete"
      : claimStatus === "duplicate"
        ? "blocked"
        : claimStatus === "rejected"
          ? "error"
          : verificationStatus === "verified"
            ? "active"
            : "blocked";

  const stepStateMap: Record<StepKey, FlowState> = {
    wallet: walletStepState,
    verify: verifyStepState,
    claim: claimStepState,
  };

  const walletConnectorState: ConnectorState = !walletConnected
    ? "blocked"
    : verificationStatus === "verified" || claimStatus === "claimed"
      ? "complete"
      : "active";

  const claimConnectorState: ConnectorState =
    verificationStatus !== "verified"
      ? "blocked"
      : claimStatus === "claimed"
        ? "complete"
        : "active";

  const autoStep: StepKey =
    !walletConnected
      ? "wallet"
      : verificationStatus !== "verified"
        ? "verify"
        : "claim";

  useEffect(() => {
    setSelectedStep(autoStep);
  }, [autoStep]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const snapshot = readPersistedFlowState();
    const normalizedWalletAddress = walletAddress?.toLowerCase();

    if (!snapshot || !normalizedWalletAddress || snapshot.walletAddress !== normalizedWalletAddress) {
      return;
    }

    const snapshotKey = getPersistedFlowStateKey(snapshot);

    if (restoredSnapshotKeyRef.current === snapshotKey) {
      return;
    }

    setVerificationStatus(snapshot.verificationStatus);
    setClaimStatus(snapshot.claimStatus);
    setNullifierHash(snapshot.nullifierHash);
    setVerificationReceipt(snapshot.verificationReceipt);
    setErrorMessage(snapshot.errorMessage);
    restoredSnapshotKeyRef.current = snapshotKey;
  }, [isHydrated, walletAddress]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const normalizedWalletAddress = walletAddress?.toLowerCase();
    const previousWalletAddress = previousWalletAddressRef.current;

    if (normalizedWalletAddress && previousWalletAddress && previousWalletAddress !== normalizedWalletAddress) {
      resetLocalFlowState();
      clearPersistedFlowState();
      restoredSnapshotKeyRef.current = null;
      pushToast("Wallet changed. The flow was reset for safety.", "success");
    }

    previousWalletAddressRef.current = normalizedWalletAddress;
  }, [isHydrated, pushToast, walletAddress]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const snapshot: PersistedFlowState = {
      claimStatus,
      errorMessage,
      nullifierHash,
      verificationReceipt,
      verificationStatus: normalizeVerificationStatusForPersistence(verificationStatus),
      walletAddress: walletAddress?.toLowerCase(),
    };

    const shouldPersist =
      Boolean(snapshot.walletAddress) &&
      (
        snapshot.claimStatus !== "idle" ||
        snapshot.verificationStatus !== "idle" ||
        Boolean(snapshot.errorMessage) ||
        Boolean(snapshot.nullifierHash) ||
        Boolean(snapshot.verificationReceipt)
      );

    if (!shouldPersist) {
      clearPersistedFlowState();
      restoredSnapshotKeyRef.current = null;
      return;
    }

    writePersistedFlowState(snapshot);
    restoredSnapshotKeyRef.current = getPersistedFlowStateKey(snapshot);
  }, [
    claimStatus,
    errorMessage,
    isHydrated,
    nullifierHash,
    verificationReceipt,
    verificationStatus,
    walletAddress,
  ]);

  function resetLocalFlowState() {
    setVerificationStatus("idle");
    setClaimStatus("idle");
    setNullifierHash(undefined);
    setVerificationReceipt(undefined);
    setErrorMessage(undefined);
    setIsClaiming(false);
    setConnectingConnectorId(undefined);
  }

  function handleDisconnect() {
    disconnect();
    if (connector?.id === "walletConnect") {
      void clearWalletConnectStorage();
    }
    resetLocalFlowState();
    clearPersistedFlowState();
    restoredSnapshotKeyRef.current = null;
    setSelectedStep("wallet");
  }

  async function handleWalletConnect(connectorId: string) {
    if (connectingConnectorId || isPending) {
      return;
    }

    const connector = connectors.find((item) => item.id === connectorId);

    if (!connector) {
      const message =
        connectorId === "walletConnect"
          ? "WalletConnect is unavailable right now."
          : "No compatible browser wallet was found.";
      setErrorMessage(message);
      pushToast(message, "error");
      return;
    }

    setConnectingConnectorId(connector.id);
    setErrorMessage(undefined);

    try {
      await connectAsync({ connector });
      pushToast("Wallet connected successfully.", "success");
    } catch (error) {
      const message = getWalletConnectionMessage(error, connector.id);
      setErrorMessage(message);
      pushToast(message, "error");
    } finally {
      setConnectingConnectorId(undefined);
    }
  }

  async function handleVerificationSuccess(payload: WorldVerifyPayload) {
    try {
      setVerificationStatus("verifying");
      setClaimStatus("idle");
      setNullifierHash(undefined);
      setVerificationReceipt(undefined);
      setErrorMessage(undefined);

      const { body, response } = await fetchJsonWithTimeout<ApiResponse<WorldVerifyResult>>(
        "/api/world/verify",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, walletAddress }),
        },
      );

      if (!response.ok || !body?.data) {
        const isDuplicate = body?.error?.code === "DUPLICATE_CLAIM";
        setVerificationStatus(isDuplicate ? "duplicate" : "rejected");
        const message = getVerificationErrorMessage(body?.error?.message, isDuplicate);
        setErrorMessage(isDuplicate ? undefined : message);
        pushToast(message, "error");
        return;
      }

      setNullifierHash(body.data.verification.nullifierHash);
      setVerificationReceipt(body.data.receipt);
      setVerificationStatus("verified");
      setClaimStatus("eligible");
      setErrorMessage(undefined);
      pushToast("World ID proof verified by the backend.", "success");
    } catch (error) {
      const message =
        error instanceof RequestTimeoutError
          ? "Verification took too long. Please try again."
          : "Network error while sending the verification payload.";
      setVerificationStatus("rejected");
      setErrorMessage(message);
      pushToast(message, "error");
    }
  }

  async function handleClaim() {
    if (isClaiming) {
      return;
    }

    if (!walletAddress || !nullifierHash || !verificationReceipt) {
      setClaimStatus("rejected");
      setErrorMessage("Connect a wallet and complete verification first.");
      return;
    }

    setErrorMessage(undefined);
    setIsClaiming(true);

    try {
      const { body, response } = await fetchJsonWithTimeout<ApiResponse<ClaimResponse>>(
        "/api/claim",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            address: walletAddress,
            nullifierHash,
            verificationReceipt,
          }),
        },
      );

      if (!response.ok || !body?.data) {
        const isDuplicate = body?.error?.code === "DUPLICATE_CLAIM";
        setClaimStatus(isDuplicate ? "duplicate" : "rejected");
        const message = getClaimErrorMessage(body?.error?.message, isDuplicate);
        setErrorMessage(isDuplicate ? undefined : message);
        pushToast(message, "error");
        return;
      }

      setClaimStatus(body.data.alreadyClaimed ? "duplicate" : "claimed");
      setErrorMessage(undefined);
      pushToast("Reward claimed successfully.", "success");
    } catch (error) {
      const message =
        error instanceof RequestTimeoutError
          ? "Claiming took too long. Please try again."
          : "Network error while submitting the claim.";
      setClaimStatus("rejected");
      setErrorMessage(message);
      pushToast(message, "error");
    } finally {
      setIsClaiming(false);
    }
  }

  async function handleResetDemo() {
    setIsResettingDemo(true);

    try {
      const { response } = await fetchJsonWithTimeout<ApiResponse<{ reset: true }>>("/api/demo/reset", {
        method: "POST",
      });

      if (!response.ok) {
        pushToast("Failed to reset the demo state.", "error");
        return;
      }

      disconnect();
      resetLocalFlowState();
      clearPersistedFlowState();
      restoredSnapshotKeyRef.current = null;
      setConnectingConnectorId(undefined);
      setSelectedStep("wallet");
      pushToast("Demo state reset. Wallet disconnected and flow cleared.", "success");
    } catch (error) {
      const message =
        error instanceof RequestTimeoutError
          ? "Reset took too long. Please try again."
          : "Network error while resetting the demo state.";
      pushToast(message, "error");
    } finally {
      setIsResettingDemo(false);
    }
  }

  function copyAddress() {
    if (!walletAddress) {
      return;
    }

    navigator.clipboard.writeText(walletAddress ?? "");
    pushToast("Wallet address copied.", "success");
  }

  function focusStep(step: StepKey) {
    setSelectedStep(step);
    stepRefs[step].current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
  }

  const nextAction =
    connectingConnectorId
      ? "Approve the wallet connection in your wallet app to continue."
      : isClaiming
        ? "Please wait while the reward claim is confirmed."
      : !walletConnected
      ? "Connect a wallet to activate the claim flow."
      : claimStatus === "claimed"
        ? "Demo complete. Reset the demo state or disconnect to start again."
        : verificationStatus === "duplicate" || claimStatus === "duplicate"
          ? "Already used once. Reset the demo state to show the flow again."
      : verificationStatus !== "verified"
        ? "Complete World ID verification to unlock the reward."
        : "Claim the reward now while the verified session is active.";

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-blue-50 px-1 py-1 text-slate-900 sm:px-2 sm:py-2 2xl:h-screen 2xl:overflow-hidden">
      <div className="mx-auto flex min-h-[calc(100vh-0.5rem)] w-full max-w-[calc(100vw-0.5rem)] flex-col overflow-hidden rounded-[1.85rem] border border-blue-100 bg-white/92 shadow-[0_26px_90px_rgba(37,99,235,0.10)] backdrop-blur-xl 2xl:h-[calc(100vh-0.75rem)]">
        <CommandNavbar
          currentStep={selectedStep}
          onStepSelect={focusStep}
          stepStateMap={stepStateMap}
          walletAddress={walletAddress}
          walletConnected={walletConnected}
        />
        <div className="flex-1 min-h-0 px-3 pb-2 pt-2 sm:px-4 sm:pb-3 lg:px-5 lg:pt-3 2xl:overflow-hidden xl:px-6">
          <div className="grid min-h-0 gap-2.5 lg:grid-cols-[minmax(240px,0.82fr)_minmax(0,1.18fr)] xl:grid-cols-[minmax(220px,0.68fr)_minmax(0,1.55fr)_minmax(300px,0.92fr)] xl:gap-3 2xl:h-full 2xl:grid-cols-[minmax(250px,0.72fr)_minmax(0,2.35fr)_minmax(320px,0.88fr)]">
            <HeroPanel
              currentStep={selectedStep}
              onStart={() => focusStep(autoStep)}
              verificationStatus={verificationStatus}
              walletConnected={walletConnected}
            />
            <FlowShell result={result}>
              <div className="grid gap-3 2xl:grid-cols-[minmax(0,1fr)_32px_minmax(0,1fr)_32px_minmax(0,1fr)] 2xl:gap-4">
                <div className="h-full" ref={stepRefs.wallet}>
                  <StepBlock
                    description="Connect the wallet that should receive the reward."
                    icon={Wallet}
                    isFocused={selectedStep === "wallet"}
                    state={walletStepState}
                    step={1}
                    title="Wallet"
                  >
                    {walletConnected ? (
                      <div className="space-y-4">
                        <div className="rounded-[1.2rem] border border-blue-200 bg-blue-50/80 px-4 py-3">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-700">
                            Connected
                          </p>
                          <p className="mt-2 text-sm font-semibold text-slate-900">
                            {walletAddress?.slice(0, 6)}...{walletAddress?.slice(-4)}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                          <Button className="h-11" onClick={copyAddress} variant="outline">
                            <Copy className="mr-2 h-4 w-4" />
                            Copy
                          </Button>
                          <Button className="h-11" onClick={handleDisconnect} variant="secondary">
                            Disconnect
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-wrap gap-2.5">
                          {metaMaskConnector ? (
                            <Button
                              className="h-11"
                              disabled={!isHydrated || isPending || Boolean(connectingConnectorId)}
                              onClick={() => void handleWalletConnect("metaMaskSDK")}
                              variant="default"
                            >
                              {connectingConnectorId === "metaMaskSDK" ? (
                                <>
                                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                                  Connecting...
                                </>
                              ) : (
                                "MetaMask"
                              )}
                            </Button>
                          ) : null}
                          <Button
                            className="h-11"
                            disabled={!isHydrated || !injectedConnector || isPending || Boolean(connectingConnectorId)}
                            onClick={() => void handleWalletConnect("injected")}
                            variant={metaMaskConnector || isWalletConnectConfigured ? "outline" : "default"}
                          >
                            {connectingConnectorId === "injected" ? (
                              <>
                                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                                Connecting...
                              </>
                            ) : (
                              "Browser wallet"
                            )}
                          </Button>
                          {isWalletConnectConfigured ? (
                            <Button
                              className="h-11"
                              disabled={!isHydrated || !walletConnectConnector || isPending || Boolean(connectingConnectorId)}
                              onClick={() => void handleWalletConnect("walletConnect")}
                            >
                              {connectingConnectorId === "walletConnect" ? (
                                <>
                                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                                  Connecting...
                                </>
                              ) : (
                                "WalletConnect"
                              )}
                            </Button>
                          ) : null}
                        </div>
                        <p className="text-sm leading-6 text-slate-600">
                          {isWalletConnectConfigured
                            ? "MetaMask works best through the dedicated MetaMask button. WalletConnect QR remains available for other mobile wallets."
                            : "Browser wallets are ready. Add a WalletConnect project id for QR sessions."}
                        </p>
                      </div>
                    )}
                  </StepBlock>
                </div>
                <StepConnector state={walletConnectorState} />
                <div className="h-full" ref={stepRefs.verify}>
                  <StepBlock
                    description="World ID confirms uniqueness and the backend validates the proof."
                    icon={ShieldCheck}
                    isFocused={selectedStep === "verify"}
                    state={verifyStepState}
                    step={2}
                    title="Verify"
                  >
                    <WorldIdCard
                      canVerify={walletConnected}
                      embedded
                      onVerify={handleVerificationSuccess}
                      verificationStatus={verificationStatus}
                      worldAction={worldAction}
                      worldAppId={worldAppId}
                      worldEnvironment={worldEnvironment}
                    />
                  </StepBlock>
                </div>
                <StepConnector state={claimConnectorState} />
                <div className="h-full" ref={stepRefs.claim}>
                  <StepBlock
                    description="The reward unlocks only after successful verification."
                    icon={Gift}
                    isFocused={selectedStep === "claim"}
                    state={claimStepState}
                    step={3}
                    title="Claim"
                  >
                    <div className="space-y-4">
                      <Button
                        className="h-11 w-full sm:w-auto"
                        disabled={
                          verificationStatus !== "verified" ||
                          claimStatus === "claimed" ||
                          isClaiming
                        }
                        onClick={() => void handleClaim()}
                      >
                        {isClaiming ? (
                          <>
                            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                            Claiming...
                          </>
                        ) : claimStatus === "claimed" ? (
                          "Reward claimed"
                        ) : (
                          "Claim reward"
                        )}
                      </Button>
                      <p className="text-sm leading-6 text-slate-600">
                        {verificationStatus !== "verified"
                          ? "Claiming stays locked until the verification proof succeeds."
                          : claimStatus === "claimed"
                            ? "The reward has already been assigned to this verified flow."
                            : claimStatus === "duplicate"
                              ? "Duplicate protection blocked another claim."
                              : "The reward is ready to assign to the verified wallet."}
                      </p>
                    </div>
                  </StepBlock>
                </div>
              </div>
            </FlowShell>
            <div className="lg:col-span-2 xl:col-span-1">
              <StatusPanel
                claimStatus={claimStatus}
                connectingConnectorId={connectingConnectorId}
                currentStep={selectedStep}
                isClaiming={isClaiming}
                isResettingDemo={isResettingDemo}
                nextAction={nextAction}
                onStepSelect={focusStep}
                onResetDemo={() => void handleResetDemo()}
                resultMessage={result.message}
                resultTitle={result.title}
                verificationStatus={verificationStatus}
                walletAddress={walletAddress}
                walletConnected={walletConnected}
              />
            </div>
          </div>
        </div>
        <MiniFooter />
      </div>
    </main>
  );
}

function CommandNavbar({
  currentStep,
  onStepSelect,
  stepStateMap,
  walletAddress,
  walletConnected,
}: {
  currentStep: StepKey;
  onStepSelect: (step: StepKey) => void;
  stepStateMap: Record<StepKey, FlowState>;
  walletAddress?: string;
  walletConnected: boolean;
}) {
  const navSteps: Array<{ key: StepKey; label: string; icon: LucideIcon }> = [
    { key: "wallet", label: "Wallet", icon: Wallet },
    { key: "verify", label: "Verify", icon: ShieldCheck },
    { key: "claim", label: "Claim", icon: Gift },
  ];

  return (
    <header className="sticky top-0 z-20 shrink-0 border-b border-blue-100 bg-white/95 backdrop-blur-xl">
      <div className="flex flex-col gap-2 px-4 py-2 sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:px-6 xl:px-7">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-[1.05rem] border border-blue-200 bg-blue-900 text-white shadow-sm">
            <img alt="HumanGate logo" className="h-7 w-7 rounded-lg" src="/humangate-logo.svg" />
          </div>
          <div>
            <p className="text-[15px] font-semibold tracking-tight text-slate-950">HumanGate</p>
            <p className="text-sm text-slate-600">Human-only reward claims</p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5 lg:justify-center">
          {navSteps.map((step, index) => (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2"
              initial={{ opacity: 0, y: -8 }}
              key={step.key}
              transition={{ delay: index * 0.05, duration: 0.25 }}
            >
              <button
                className={getNavStepClasses(currentStep === step.key, stepStateMap[step.key])}
                onClick={() => onStepSelect(step.key)}
                type="button"
              >
                <step.icon className="h-4 w-4" />
                <span>{step.label}</span>
                {stepStateMap[step.key] === "complete" ? (
                  <Check className="h-4 w-4 text-blue-600" />
                ) : null}
              </button>
              {index < navSteps.length - 1 ? (
                <ArrowRight className="hidden h-4 w-4 text-blue-200 sm:block" />
              ) : null}
            </motion.div>
          ))}
        </nav>

        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm text-blue-700 shadow-sm">
          <Wallet className="h-4 w-4 text-blue-700" />
          {walletConnected
            ? `${walletAddress?.slice(0, 6)}...${walletAddress?.slice(-4)}`
            : "Wallet offline"}
        </div>
      </div>
    </header>
  );
}

function HeroPanel({
  currentStep,
  onStart,
  verificationStatus,
  walletConnected,
}: {
  currentStep: StepKey;
  onStart: () => void;
  verificationStatus: VerificationStatus;
  walletConnected: boolean;
}) {
  const verificationSummary =
    verificationStatus === "verified"
      ? "Server validated"
      : verificationStatus === "duplicate"
        ? "Duplicate blocked"
        : verificationStatus === "rejected"
          ? "Retry needed"
          : verificationStatus === "preparing" || verificationStatus === "verifying"
            ? "Checking proof"
            : "Awaiting proof";

  return (
    <section className="flex h-full min-h-0 flex-col justify-between overflow-hidden rounded-[1.7rem] border border-blue-100 bg-white p-3.5 shadow-[0_18px_45px_rgba(37,99,235,0.05)] xl:p-4">
      <div className="space-y-3">
        <Badge className="w-fit border-blue-200 bg-blue-50 text-blue-600" variant="neutral">
          Human-only reward claims
        </Badge>
        <div className="space-y-2.5">
          <h1 className="text-[3.05rem] font-semibold leading-[0.88] tracking-[-0.055em] text-slate-950 sm:text-[3.6rem] xl:text-[4rem]">
            Connect.
            <br />
            Verify.
            <br />
            Claim.
          </h1>
          <p className="max-w-sm text-[15px] leading-[1.45] text-slate-600">
            Human-only reward claims
            <br />
            powered by World ID.
          </p>
        </div>
        <Button className="h-10 w-full shadow-lg sm:w-auto" onClick={onStart}>
          {walletConnected ? "Continue flow" : "Start flow"}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>

      <div className="grid gap-2 pt-4">
        <HeroMetric label="Current focus" value={capitalizeStep(currentStep)} />
        <HeroMetric label="Verification" value={verificationSummary} />
        <HeroMetric label="Protection" value="One claim only" />
      </div>
    </section>
  );
}

function FlowShell({
  children,
  result,
}: {
  children: ReactNode;
  result: ReturnType<typeof getResultCopy>;
}) {
  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-[1.7rem] border border-blue-100 bg-gradient-to-br from-white via-blue-50/35 to-slate-50 p-2.5 shadow-[0_20px_60px_rgba(37,99,235,0.08)] xl:p-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-blue-600">
            Command center
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-950 xl:text-[1.45rem]">
            One connected flow from wallet to reward.
          </h2>
        </div>
        <Badge className="hidden border-blue-200 bg-blue-50 text-blue-600 2xl:inline-flex" variant="neutral">
          Blue-first command flow
        </Badge>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <div className="min-h-0 flex-1 px-2 pb-1.5 pt-2.5 2xl:overflow-hidden">
          {children}
        </div>
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[1.35rem] border border-blue-100 bg-white px-3 py-2.5 shadow-[0_12px_30px_rgba(37,99,235,0.06)]"
          initial={false}
          transition={SHORT_TRANSITION}
        >
          <AnimatePresence mode="wait">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between"
              initial={{ opacity: 0.7, y: 6 }}
              key={`${result.title}-${result.message}`}
              transition={QUICK_TRANSITION}
            >
              <div className="flex items-start gap-3">
                <motion.div
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-2xl border border-blue-200 bg-blue-50 p-2 text-blue-600 shadow-sm"
                  initial={{ opacity: 0.8, scale: 0.94 }}
                  transition={QUICK_TRANSITION}
                >
                  <StatusIcon resultTitle={result.title} resultTone={result.tone} />
                </motion.div>
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-600">
                    Live summary
                  </p>
                  <p className="text-sm font-semibold text-slate-950">
                    {result.title}
                  </p>
                </div>
              </div>
              <p className="max-w-2xl text-sm leading-[1.45] text-slate-600 lg:text-right">
                {result.message}
              </p>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}

function StepBlock({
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
  state: FlowState;
  step: number;
  title: string;
}) {
  return (
    <motion.div
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className={getStepBlockClasses(state, isFocused)}
      initial={{ opacity: 0, scale: 0.98, y: 14 }}
      layout
      transition={QUICK_TRANSITION}
    >
      <div className="flex h-full min-h-[248px] flex-col gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm font-semibold text-slate-900 shadow-sm">
              {step}
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-700">
              <Icon className="h-4.5 w-4.5" />
            </div>
          </div>
          <motion.div
            animate={{ opacity: 1, scale: 1 }}
            initial={{ opacity: 0.7, scale: 0.96 }}
            key={state}
            transition={QUICK_TRANSITION}
          >
            <Badge className="capitalize" variant={getBadgeVariantForState(state)}>
              {state === "complete" ? (
                <span className="inline-flex items-center gap-1.5">
                  <motion.span
                    animate={{ opacity: 1, scale: 1 }}
                    initial={{ opacity: 0, scale: 0.9 }}
                    transition={QUICK_TRANSITION}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </motion.span>
                  complete
                </span>
              ) : (
                state
              )}
            </Badge>
          </motion.div>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-[1.75rem] font-semibold tracking-tight text-slate-950">{title}</h3>
          <p className="text-sm leading-[1.45] text-slate-600">{description}</p>
        </div>

        <div className="mt-auto flex min-h-[92px] flex-col justify-end">{children}</div>
      </div>
    </motion.div>
  );
}

function StepConnector({ state }: { state: ConnectorState }) {
  const isLit = state !== "blocked";
  const connectorTone =
    state === "complete" ? "bg-blue-300" : state === "active" ? "bg-blue-500" : "bg-transparent";

  return (
    <>
      <div className="hidden items-center justify-center 2xl:flex">
        <div className="relative h-[2px] w-full bg-slate-200">
          <motion.div
            animate={{ opacity: isLit ? 1 : 0, width: isLit ? "100%" : "0%" }}
            className={`absolute left-0 top-0 h-[2px] ${connectorTone}`}
            initial={false}
            transition={QUICK_TRANSITION}
          />
        </div>
      </div>
      <div className="flex justify-center 2xl:hidden">
        <div className="relative h-10 w-[2px] bg-slate-200">
          <motion.div
            animate={{ opacity: isLit ? 1 : 0, height: isLit ? "100%" : "0%" }}
            className={`absolute left-0 top-0 w-[2px] ${connectorTone}`}
            initial={false}
            transition={QUICK_TRANSITION}
          />
        </div>
      </div>
    </>
  );
}

function StatusPanel({
  claimStatus,
  connectingConnectorId,
  currentStep,
  isClaiming,
  isResettingDemo,
  nextAction,
  onStepSelect,
  onResetDemo,
  resultMessage,
  resultTitle,
  verificationStatus,
  walletAddress,
  walletConnected,
}: {
  claimStatus: ClaimStatus;
  connectingConnectorId?: string;
  currentStep: StepKey;
  isClaiming: boolean;
  isResettingDemo: boolean;
  nextAction: string;
  onStepSelect: (step: StepKey) => void;
  onResetDemo: () => void;
  resultMessage: string;
  resultTitle: string;
  verificationStatus: VerificationStatus;
  walletAddress?: string;
  walletConnected: boolean;
}) {
  return (
    <aside className="h-full min-h-0 xl:sticky xl:top-0">
      <Card className="h-full overflow-hidden border-[#1e293b] bg-[#0b1220] text-blue-100 shadow-[0_24px_70px_rgba(15,23,42,0.18)]">
        <CardContent className="flex h-full min-h-0 flex-col gap-2.5 overflow-hidden p-3.5 xl:p-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-blue-200">
              Mission control
            </p>
            <h2 className="text-[1.8rem] font-semibold tracking-tight">Live status</h2>
            <p className="text-sm leading-[1.45] text-blue-100/80">
              Everything important, instantly readable.
            </p>
          </div>

          <motion.div
            animate={{ opacity: 1 }}
            initial={{ opacity: 0.7 }}
            key={`${verificationStatus}-${claimStatus}-${currentStep}`}
            transition={PANEL_TRANSITION}
          >
            <div className="grid gap-1.5">
            <StatusRow
              label="Wallet"
              value={
                connectingConnectorId
                  ? "Connecting..."
                  : walletConnected
                  ? `${walletAddress?.slice(0, 6)}...${walletAddress?.slice(-4)}`
                  : "Not connected"
              }
            />
            <StatusRow
              label="Verification"
              value={
                verificationStatus === "verified"
                  ? "Verified"
                  : verificationStatus === "duplicate"
                    ? "Duplicate blocked"
                    : capitalizeLabel(verificationStatus)
              }
            />
            <StatusRow
              label="Claim"
              value={
                isClaiming
                  ? "Claiming..."
                  : claimStatus === "eligible"
                  ? "Ready to claim"
                  : capitalizeLabel(claimStatus)
              }
            />
            <StatusRow label="Current step" value={capitalizeStep(currentStep)} />
            </div>
          </motion.div>

          <Separator className="bg-slate-800" />

          <AnimatePresence mode="wait">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="rounded-[1.35rem] border border-slate-700 bg-slate-800/85 p-3"
              initial={{ opacity: 0.7, y: 6 }}
              key={`${resultTitle}-${nextAction}`}
              transition={QUICK_TRANSITION}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-200">
                Next best action
              </p>
              <p className="mt-2 text-base font-semibold">{resultTitle}</p>
              <p className="mt-2 text-sm leading-[1.45] text-blue-100/80">{nextAction}</p>
            </motion.div>
          </AnimatePresence>

          <motion.div
            animate={{ opacity: 1 }}
            className="rounded-[1.35rem] border border-slate-700 bg-slate-800/70 p-3"
            initial={{ opacity: 0.88 }}
            transition={PANEL_TRANSITION}
          >
            <p className="text-sm font-semibold text-blue-50">Status detail</p>
            <p className="mt-2 text-sm leading-[1.45] text-blue-100/80">{resultMessage}</p>
            <Button
              className="mt-2.5 h-10 w-full border-blue-300/20 bg-slate-900 text-blue-100 hover:bg-blue-600 hover:text-white"
              disabled={isResettingDemo}
              onClick={onResetDemo}
              variant="outline"
            >
              {isResettingDemo ? "Resetting demo..." : "Reset demo state"}
            </Button>
          </motion.div>

          <div className="mt-auto flex flex-wrap gap-1.5">
            {STEP_SEQUENCE.map((step) => (
              <button
                className="rounded-full border border-slate-700 bg-slate-800/65 px-3 py-1.25 text-xs font-semibold uppercase tracking-[0.18em] text-blue-100 transition hover:border-blue-300/40 hover:bg-blue-600 hover:text-white"
                key={step}
                onClick={() => onStepSelect(step)}
                type="button"
              >
                {step}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </aside>
  );
}

function HeroMetric({ label, value }: { label: string; value: string }) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[1.15rem] border border-blue-100 bg-slate-50 px-3.5 py-2.5"
      initial={{ opacity: 0.9, y: 4 }}
      transition={SHORT_TRANSITION}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-600">
        {label}
      </p>
      <p className="mt-1.5 text-sm font-semibold text-slate-900">{value}</p>
    </motion.div>
  );
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.1rem] border border-slate-800 bg-slate-800/55 px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-200/65">
        {label}
      </p>
      <p className="mt-1.5 text-sm font-semibold text-blue-50">{value}</p>
    </div>
  );
}

function MiniFooter() {
  return (
    <footer className="shrink-0 border-t border-slate-200/80 px-4 py-1.5 sm:px-5 lg:px-6 xl:px-7">
      <div className="flex flex-col gap-1.5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <p>Built with World ID - WalletConnect - Server validation</p>
        <a
          className="inline-flex items-center gap-1.5 font-semibold text-blue-700 transition hover:text-blue-800"
          href="/staging-test"
        >
          Open staging test
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </footer>
  );
}

function StatusIcon({
  resultTitle,
  resultTone,
}: {
  resultTitle: string;
  resultTone: "neutral" | "success" | "warning" | "danger";
}) {
  if (resultTone === "success") {
    return <Check className="h-5 w-5" />;
  }
  if (resultTone === "danger") {
    return <LockKeyhole className="h-5 w-5" />;
  }
  if (resultTone === "warning") {
    return <ShieldCheck className="h-5 w-5" />;
  }
  if (resultTitle === "Verification in progress") {
    return <LoaderCircle className="h-5 w-5 animate-spin" />;
  }
  return <Wallet className="h-5 w-5" />;
}

function getBadgeVariantForState(state: FlowState) {
  if (state === "complete") return "success" as const;
  if (state === "error") return "danger" as const;
  if (state === "blocked") return "warning" as const;
  return "neutral" as const;
}

function getNavStepClasses(isCurrent: boolean, state: FlowState) {
  const base =
    "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition-all duration-200";
  if (isCurrent) {
    return `${base} border-blue-500 bg-blue-50 text-blue-700 shadow-[0_0_0_2px_rgba(37,99,235,0.18)]`;
  }
  if (state === "complete") return `${base} border-blue-200 bg-white text-blue-600`;
  if (state === "blocked") return `${base} border-slate-200 bg-slate-50 text-slate-400`;
  if (state === "error") return `${base} border-rose-200 bg-rose-50 text-rose-700`;
  return `${base} border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:text-blue-700`;
}

function getStepBlockClasses(state: FlowState, isFocused: boolean) {
  const base = "h-full min-w-0 rounded-[1.7rem] border p-4 transition-all duration-300 xl:p-5";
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
  if (state === "blocked") {
    return `${base} border-slate-200 bg-white opacity-60 shadow-[0_12px_24px_rgba(15,23,42,0.04)]${focusRing}`;
  }
  return activeStyle;
}

function readPersistedFlowState() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const rawValue = window.sessionStorage.getItem(FLOW_STATE_STORAGE_KEY);

    if (!rawValue) {
      return null;
    }

    return JSON.parse(rawValue) as PersistedFlowState;
  } catch {
    return null;
  }
}

function writePersistedFlowState(state: PersistedFlowState) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.setItem(FLOW_STATE_STORAGE_KEY, JSON.stringify(state));
}

function clearPersistedFlowState() {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.removeItem(FLOW_STATE_STORAGE_KEY);
}

function getPersistedFlowStateKey(state: PersistedFlowState) {
  return JSON.stringify(state);
}

function normalizeVerificationStatusForPersistence(status: VerificationStatus) {
  if (status === "preparing" || status === "verifying") {
    return "idle" as const;
  }

  return status;
}

function getWalletConnectionMessage(error: unknown, connectorId?: string) {
  const rawMessage = error instanceof Error ? error.message : "";
  const isWalletConnect = connectorId === "walletConnect";
  const isMetaMask = connectorId === "metaMaskSDK";

  if (/rejected|declined|denied|cancelled|canceled|user rejected/i.test(rawMessage)) {
    return "Wallet connection was cancelled. Try again when you're ready.";
  }

  if (/proposal expired/i.test(rawMessage)) {
    return isWalletConnect
      ? "The QR request expired before the wallet approved it. Open a fresh QR code and confirm it quickly in MetaMask, or use the MetaMask button instead."
      : "The wallet request expired before it was approved. Please try again.";
  }

  if (/provider|connector|walletconnect|not found|unavailable/i.test(rawMessage)) {
    if (isMetaMask) {
      return "MetaMask did not respond. On mobile, the MetaMask button is more reliable than scanning the generic WalletConnect QR.";
    }

    return isWalletConnect
      ? "WalletConnect is unavailable right now. Try again in a moment."
      : "No compatible browser wallet was found in this browser.";
  }

  return "Wallet connection failed. Please try again.";
}

function getVerificationErrorMessage(message?: string, isDuplicate = false) {
  if (isDuplicate) {
    return "This identity has already used the available reward.";
  }

  if (!message) {
    return "Verification failed. Please try again.";
  }

  if (/timeout/i.test(message)) {
    return "Verification took too long. Please try again.";
  }

  if (/invalid/i.test(message)) {
    return "Verification failed because the proof could not be validated. Please try again.";
  }

  return message;
}

function getClaimErrorMessage(message?: string, isDuplicate = false) {
  if (isDuplicate) {
    return "This reward has already been claimed.";
  }

  if (!message) {
    return "Claim request failed. Please try again.";
  }

  if (/receipt/i.test(message)) {
    return "Your verification session expired. Please verify again before claiming.";
  }

  return message;
}

function capitalizeLabel(value: string) {
  if (!value) return "Unknown";
  return value.charAt(0).toUpperCase() + value.slice(1).replaceAll("-", " ");
}

function capitalizeStep(step: StepKey) {
  if (step === "wallet") return "Wallet";
  if (step === "verify") return "Verify";
  return "Claim";
}
