import { ActivitySquare } from "lucide-react";

import { SectionCard } from "@/components/layout/section-card";
import { StatusBadge } from "@/components/status/status-badge";
import { Alert } from "@/components/ui/alert";
import { getResultCopy } from "@/lib/claim/result-copy";
import type { ClaimStatus } from "@/types/claim";
import type { VerificationStatus } from "@/types/verification";

interface ResultStatusCardProps {
  claimStatus: ClaimStatus;
  errorMessage?: string;
  verificationStatus: VerificationStatus;
  walletConnected?: boolean;
}

export function ResultStatusCard({
  claimStatus,
  errorMessage,
  verificationStatus,
  walletConnected = false,
}: ResultStatusCardProps) {
  const result = getResultCopy(
    verificationStatus,
    claimStatus,
    errorMessage,
    walletConnected,
  );

  return (
    <SectionCard
      className="xl:col-span-8"
      description="Human-readable states make the demo flow easy to present and debug."
      contentClassName="h-full justify-between"
      title="Result Status"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <StatusBadge label={result.title.toLowerCase()} tone={result.tone} />
          <p className="text-sm text-muted-foreground">
            The UI distinguishes between verified, rejected, claimed, and duplicate states.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-secondary/40 p-3">
          <ActivitySquare className="h-10 w-10 text-primary" />
        </div>
      </div>
      <Alert className="min-h-28">
        <p className="text-sm text-muted-foreground">{result.message}</p>
      </Alert>
    </SectionCard>
  );
}
