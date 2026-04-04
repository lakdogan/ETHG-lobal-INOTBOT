"use client";

import { Gift } from "lucide-react";

import { SectionCard } from "@/components/layout/section-card";
import { StatusBadge } from "@/components/status/status-badge";
import { Button } from "@/components/ui/button";
import type { ClaimStatus } from "@/types/claim";

interface ClaimEligibilityCardProps {
  canClaim: boolean;
  claimStatus: ClaimStatus;
  onClaim: () => Promise<void>;
}

export function ClaimEligibilityCard({
  canClaim,
  claimStatus,
  onClaim,
}: ClaimEligibilityCardProps) {
  const label =
    claimStatus === "claimed"
      ? "claimed"
      : claimStatus === "duplicate"
        ? "duplicate claim"
        : canClaim
          ? "eligible"
          : "blocked";

  const tone =
    claimStatus === "claimed"
      ? "success"
      : claimStatus === "duplicate"
        ? "danger"
        : canClaim
          ? "success"
          : "warning";

  return (
    <SectionCard
      className="xl:col-span-4"
      description="Only backend-verified identities can claim the demo reward once."
      contentClassName="h-full justify-between"
      title="Claim Eligibility"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <StatusBadge label={label} tone={tone} />
          <p className="text-sm text-muted-foreground">
            Duplicate claims are blocked using the verified nullifier hash.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-secondary/40 p-3">
          <Gift className="h-10 w-10 text-primary" />
        </div>
      </div>
      <Button
        className="h-11 w-full sm:w-auto"
        disabled={!canClaim || claimStatus === "claimed"}
        onClick={onClaim}
      >
        Claim reward
      </Button>
    </SectionCard>
  );
}
