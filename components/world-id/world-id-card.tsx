"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle, ShieldCheck } from "lucide-react";

import { StatusBadge } from "@/components/status/status-badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { WorldIdRequestModal } from "@/components/world-id/world-id-request-modal";
import {
  fetchJsonWithTimeout,
  RequestTimeoutError,
} from "@/lib/utils/fetch-json-with-timeout";
import type { VerificationStatus } from "@/types/verification";
import type { ApiResponse } from "@/types/api";
import type { RPContextResponse, WorldVerifyPayload } from "@/types/world";

interface WorldIdCardProps {
  canVerify: boolean;
  onVerify: (payload: WorldVerifyPayload) => Promise<void>;
  prepareEndpoint?: string;
  signal?: string;
  verificationStatus: VerificationStatus;
  worldAction: string;
  worldAppId: string;
  worldEnvironment: "staging" | "production";
  embedded?: boolean;
  compact?: boolean;
  embeddedTone?: "light" | "dark";
}

export function WorldIdCard({
  canVerify,
  onVerify,
  prepareEndpoint = "/api/world/rp-context",
  signal,
  verificationStatus,
  worldAction,
  worldAppId,
  worldEnvironment,
  embedded = false,
  compact = false,
  embeddedTone = "light",
}: WorldIdCardProps) {
  const { pushToast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [action, setAction] = useState(worldAction);
  const [rpContext, setRpContext] = useState<RPContextResponse["rpContext"] | null>(null);
  const [setupError, setSetupError] = useState<string>();
  const [isPreparingVerification, setIsPreparingVerification] = useState(false);
  const handledNonceRef = useRef<string | null>(null);
  const isPreparingOrVerifying =
    isPreparingVerification ||
    verificationStatus === "preparing" ||
    verificationStatus === "verifying";
  const isVerificationResolved =
    verificationStatus === "verified" || verificationStatus === "duplicate";
  const widgetConfigured = worldAppId.length > 0 && worldAction.length > 0;
  const isEmbeddedDark = embedded && embeddedTone === "dark";
  const embeddedTextClass = isEmbeddedDark
    ? "text-sm leading-[1.45] text-slate-300"
    : "text-sm leading-[1.45] text-slate-600";
  const embeddedSecondaryTextClass = isEmbeddedDark
    ? "text-sm font-medium text-slate-200"
    : "text-sm font-medium text-slate-600";
  const embeddedAlertClass = isEmbeddedDark
    ? "rounded-[1.25rem] border-white/10 bg-slate-950/55"
    : "rounded-[1.25rem] border-slate-200 bg-slate-50/90";

  useEffect(() => {
    if (verificationStatus !== "preparing" && verificationStatus !== "verifying") {
      setIsPreparingVerification(false);
    }
  }, [verificationStatus]);

  const label =
    verificationStatus === "verified"
      ? "verified"
      : verificationStatus === "preparing"
        ? "preparing"
      : verificationStatus === "verifying"
        ? "verifying"
        : verificationStatus === "duplicate"
          ? "duplicate claim"
          : verificationStatus === "rejected"
            ? "rejected"
            : "idle";

  const tone =
    verificationStatus === "verified"
      ? "success"
      : verificationStatus === "preparing"
        ? "neutral"
      : verificationStatus === "verifying"
        ? "neutral"
          : verificationStatus === "idle"
            ? "warning"
          : "danger";

  const content = (
    <>
      <div className={embedded ? "space-y-2" : "flex items-center justify-between gap-4"}>
        <div className="space-y-2">
          {!embedded ? <StatusBadge label={label} tone={tone} /> : null}
          <p className={embedded ? embeddedTextClass : "text-sm leading-7 text-muted-foreground"}>
            {canVerify
              ? embedded
                ? compact
                  ? "Verify one unique human to unlock purchase."
                  : "World ID validates a unique human and unlocks the reward."
                : "World ID opens the proof flow and the backend validates the result before claim opens."
              : embedded && compact
                ? "Connect a wallet first."
                : "Connect a wallet first so World ID can bind the proof to a reward destination."}
          </p>
        </div>
        {!embedded ? (
          <div className="rounded-2xl border border-border bg-secondary/40 p-3">
            <ShieldCheck className="h-10 w-10 text-primary" />
          </div>
        ) : null}
      </div>
      <div className={embedded ? "space-y-2" : "flex flex-col gap-3 sm:flex-row sm:items-center"}>
        {embedded ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge label={label} tone={tone} />
            {verificationStatus === "verified" ? (
              <span className={embeddedSecondaryTextClass}>Claim unlocked.</span>
            ) : null}
          </div>
        ) : null}
        <Button
          className={embedded ? (compact ? "h-9 w-full" : "h-10 w-full") : "h-12 w-full sm:w-auto"}
          disabled={
            !canVerify ||
            !widgetConfigured ||
            isPreparingOrVerifying ||
            isVerificationResolved
          }
          onClick={() => void prepareWorldVerification()}
        >
          {isPreparingOrVerifying ? (
            <>
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              {isPreparingVerification ? "Opening World ID..." : "Verifying..."}
            </>
          ) : verificationStatus === "verified" ? (
            "World ID verified"
          ) : verificationStatus === "duplicate" ? (
            "Already used"
          ) : (
            "Verify with World ID"
          )}
        </Button>
        {!compact ? (
          <p className={embedded ? embeddedTextClass : "text-sm leading-7 text-muted-foreground"}>
            {verificationStatus === "verified"
              ? embedded
                ? "Verification complete."
                : "Verification complete. The claim step is now unlocked."
              : verificationStatus === "duplicate"
                ? "Already used for this reward flow."
                : verificationStatus === "rejected"
                  ? "The last verification failed. Start a fresh World ID request."
                  : embedded
                    ? "One proof step unlocks the reward."
                    : "One short proof step unlocks the reward once."}
          </p>
        ) : null}
      </div>
      {!widgetConfigured ? (
        <Alert className={embedded ? embeddedAlertClass : undefined}>
          <p className={embedded ? embeddedTextClass : "text-sm text-muted-foreground"}>
            Add a valid World app id and action to enable World ID verification.
          </p>
        </Alert>
      ) : null}
      {setupError ? (
        <Alert className={embedded ? (isEmbeddedDark ? "rounded-[1.25rem] border-rose-400/20 bg-rose-400/10" : "rounded-[1.25rem] border-rose-200 bg-rose-50/90") : undefined}>
          <p className={embedded ? (isEmbeddedDark ? "text-sm text-rose-100" : "text-sm text-rose-700") : "text-sm text-muted-foreground"}>
            {setupError}
          </p>
        </Alert>
      ) : null}
      {rpContext ? (
        isOpen ? (
          <WorldIdRequestModal
            action={action}
            appId={worldAppId as `app_${string}`}
            environment={worldEnvironment}
            onClose={() => {
              setIsOpen(false);

              if (verificationStatus === "idle") {
                setRpContext(null);
              }
            }}
            onError={(message) => {
              setIsOpen(false);
              setIsPreparingVerification(false);
              setSetupError(message);
              pushToast(message, "error");

              if (verificationStatus === "idle") {
                setRpContext(null);
              }
            }}
            onSuccess={async (result) => {
              if (handledNonceRef.current === result.nonce) {
                return;
              }

              handledNonceRef.current = result.nonce;
              setIsOpen(false);

              await onVerify({
                rp_id: rpContext.rp_id,
                idkitResponse: result,
              });
            }}
            rpContext={rpContext}
            signal={signal}
          />
        ) : null
      ) : null}
    </>
  );

  async function prepareWorldVerification() {
    if (isPreparingOrVerifying || isVerificationResolved) {
      return;
    }

    setSetupError(undefined);
    handledNonceRef.current = null;
    setIsPreparingVerification(true);

    try {
      const { body, response } = await fetchJsonWithTimeout<ApiResponse<RPContextResponse>>(
        prepareEndpoint,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: worldAction }),
        },
      );

      if (!response.ok || !body?.data) {
        const message = body?.error?.message ?? "Failed to prepare World ID verification.";
        setSetupError(message);
        pushToast(message, "error");
        return;
      }

      setAction(body.data.action);
      setRpContext(body.data.rpContext);
      setIsOpen(true);
    } catch (error) {
      const message =
        error instanceof RequestTimeoutError
          ? "Preparing World ID took too long. Please try again."
          : "Network error while preparing World ID verification.";
      setSetupError(message);
      pushToast(message, "error");
    } finally {
      setIsPreparingVerification(false);
    }
  }

  if (embedded) {
    return (
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className={compact ? "space-y-3" : "space-y-4"}
        initial={{ opacity: 0.92, y: 4 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        {content}
      </motion.div>
    );
  }

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
      initial={{ opacity: 0.92, y: 4 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      {content}
    </motion.div>
  );
}
