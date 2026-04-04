"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "react-qr-code";
import { Copy, ExternalLink, LoaderCircle, X } from "lucide-react";
import type { IDKitResult } from "@worldcoin/idkit-core";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { getWorldIdErrorMessage, isWorldIdAbortError } from "@/lib/world/error";
import { createWorldIdRequest, getWorldIdOpenUrl } from "@/lib/world/request";
import type { RPContext } from "@/types/world";

interface WorldIdRequestModalProps {
  action: string;
  appId: `app_${string}`;
  environment: "staging" | "production";
  onClose: () => void;
  onError: (message: string) => void;
  onSuccess: (result: IDKitResult) => Promise<void>;
  rpContext: RPContext;
  signal?: string;
}

type RequestState = "preparing" | "awaiting_scan" | "awaiting_confirmation";

export function WorldIdRequestModal({
  action,
  appId,
  environment,
  onClose,
  onError,
  onSuccess,
  rpContext,
  signal,
}: WorldIdRequestModalProps) {
  const { pushToast } = useToast();
  const [connectUrl, setConnectUrl] = useState<string | null>(null);
  const [requestState, setRequestState] = useState<RequestState>("preparing");
  const onCloseRef = useRef(onClose);
  const onErrorRef = useRef(onError);
  const onSuccessRef = useRef(onSuccess);
  const openUrl = connectUrl ? getWorldIdOpenUrl(connectUrl, environment) : null;

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    let isActive = true;
    const abortController = new AbortController();

    setConnectUrl(null);
    setRequestState("preparing");

    void (async () => {
      try {
        const request = await createWorldIdRequest({
          action,
          appId,
          environment,
          rpContext,
          signal,
        });

        if (!isActive) {
          return;
        }

        setConnectUrl(request.connectorURI || null);
        setRequestState(request.connectorURI ? "awaiting_scan" : "awaiting_confirmation");

        const completion = await request.pollUntilCompletion({
          pollInterval: 2_000,
          signal: abortController.signal,
          timeout: 180_000,
        });

        if (!isActive) {
          return;
        }

        if (!completion.success) {
          onErrorRef.current(getWorldIdErrorMessage(completion.error));
          return;
        }

        setRequestState("awaiting_confirmation");
        await onSuccessRef.current(completion.result);

        if (isActive) {
          onCloseRef.current();
        }
      } catch (error) {
        if (!isActive || isWorldIdAbortError(error)) {
          return;
        }

        onErrorRef.current(getWorldIdErrorMessage(error));
      }
    })();

    return () => {
      isActive = false;
      abortController.abort();
    };
  }, [action, appId, environment, rpContext, signal]);

  const helperCopy =
    requestState === "preparing"
      ? "Creating the World ID request."
      : connectUrl
        ? environment === "staging"
          ? "Scan this QR code with World App, or copy the QR data into simulator.worldcoin.org."
          : "Scan the QR code or open the handoff link in World App."
        : "Continue the proof in World App and keep this window open.";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[1.8rem] border border-blue-100 bg-white p-5 shadow-[0_30px_90px_rgba(15,23,42,0.28)]">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <Badge variant={environment === "staging" ? "warning" : "neutral"}>
              {environment}
            </Badge>
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-slate-950">
                Verify with World ID
              </h2>
              <p className="mt-1 text-sm leading-[1.45] text-slate-600">
                {helperCopy}
              </p>
            </div>
          </div>
          <button
            aria-label="Close World ID request"
            className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:border-slate-300 hover:text-slate-700"
            onClick={onClose}
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex min-h-[280px] items-center justify-center rounded-[1.5rem] border border-blue-100 bg-blue-50/45 p-5">
          {connectUrl ? (
            <div className="rounded-[1.25rem] bg-white p-4 shadow-[0_18px_40px_rgba(37,99,235,0.10)]">
              <QRCode size={220} value={connectUrl} />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 text-center text-slate-600">
              <LoaderCircle className="h-8 w-8 animate-spin text-blue-600" />
              <p className="max-w-xs text-sm leading-[1.45]">
                {requestState === "preparing"
                  ? "Preparing the secure handoff."
                  : "Waiting for World App confirmation."}
              </p>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {environment === "staging" ? (
            <Button
              className="h-11 flex-1"
              disabled={!connectUrl}
              onClick={async () => {
                if (!connectUrl) {
                  return;
                }

                await navigator.clipboard.writeText(connectUrl);
                pushToast("QR data copied. Paste it into simulator.worldcoin.org.", "success");
              }}
              type="button"
              variant="outline"
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy QR data
            </Button>
          ) : null}
          <Button
            className="h-11 flex-1"
            disabled={!openUrl}
            onClick={() => {
              if (!openUrl) {
                return;
              }

              window.open(openUrl, "_blank", "noopener,noreferrer");
            }}
            type="button"
          >
            {environment === "staging" ? "Open simulator" : "Open in World App"}
            <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
          <Button className="h-11 sm:w-auto" onClick={onClose} type="button" variant="outline">
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
