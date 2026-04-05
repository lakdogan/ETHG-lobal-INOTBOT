"use client";

import QRCode from "react-qr-code";
import { Copy, ExternalLink, LoaderCircle, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  WorldIdRequestEventDetail,
  WorldIdStatusEventDetail,
} from "@/tspapi/types/client";

export function InotrobotWorldIdModal({
  onCancelVerification,
  onClose,
  onCopy,
  request,
  status,
}: {
  onCancelVerification: () => void;
  onClose: () => void;
  onCopy: () => void;
  request: WorldIdRequestEventDetail | null;
  status: WorldIdStatusEventDetail | null;
}) {
  if (!request) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[1.8rem] border border-white/10 bg-slate-950/95 p-5 text-white shadow-[0_30px_90px_rgba(2,6,23,0.55)]">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <Badge variant={request.environment === "staging" ? "warning" : "neutral"}>
              {request.environment}
            </Badge>
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-white">
                Verify with World ID
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-300">
                Scan the QR code, copy the connect data, or open the handoff in the simulator or
                World App.
              </p>
            </div>
          </div>
          <button
            aria-label="Close World ID modal"
            className="rounded-full border border-white/10 p-2 text-slate-300 transition hover:border-white/20 hover:text-white"
            onClick={onClose}
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex min-h-[280px] items-center justify-center rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
          {request.connectUrl ? (
            <div className="rounded-[1.25rem] bg-white p-4 shadow-[0_18px_40px_rgba(34,211,238,0.08)]">
              <QRCode size={220} value={request.connectUrl} />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 text-center text-slate-300">
              <LoaderCircle className="h-8 w-8 animate-spin text-cyan-300" />
              <p className="max-w-xs text-sm leading-6">
                Preparing the World ID handoff.
              </p>
            </div>
          )}
        </div>

        <div className="mt-4 rounded-[1.35rem] border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200">
            Live status
          </p>
          <p className="mt-2 text-sm font-medium text-white">
            {status?.message ?? "Waiting for the wallet and World ID client to connect."}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Request {request.requestId}
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button className="h-11 flex-1" onClick={onCopy} type="button" variant="outline">
            <Copy className="mr-2 h-4 w-4" />
            Copy connect data
          </Button>
          <Button
            className="h-11 flex-1"
            disabled={!request.openUrl}
            onClick={() => {
              if (!request.openUrl) {
                return;
              }

              window.open(request.openUrl, "_blank", "noopener,noreferrer");
            }}
            type="button"
          >
            {request.environment === "staging" ? "Open simulator" : "Open handoff"}
            <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
          <Button
            className="h-11 sm:w-auto"
            onClick={onCancelVerification}
            type="button"
            variant="outline"
          >
            Cancel verification
          </Button>
        </div>

        <textarea
          className="mt-4 min-h-[100px] w-full rounded-[1.35rem] border border-white/10 bg-slate-900/80 p-3 text-xs leading-5 text-slate-200 outline-none"
          readOnly
          value={request.connectUrl ?? ""}
        />
      </div>
    </div>
  );
}
