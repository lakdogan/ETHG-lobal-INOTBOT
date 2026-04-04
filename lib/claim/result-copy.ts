import type { ClaimStatus } from "@/types/claim";
import type { VerificationStatus } from "@/types/verification";

export function getResultCopy(
  verificationStatus: VerificationStatus,
  claimStatus: ClaimStatus,
  errorMessage?: string,
  walletConnected = false,
  transientState?: {
    isClaiming?: boolean;
    isConnectingWallet?: boolean;
  },
) {
  if (transientState?.isClaiming) {
    return {
      tone: "neutral" as const,
      title: "Submitting claim",
      message: "The reward request is being confirmed by the backend.",
    };
  }

  if (transientState?.isConnectingWallet) {
    return {
      tone: "neutral" as const,
      title: "Connecting wallet",
      message: "Approve the wallet connection to continue the human verification flow.",
    };
  }

  if (claimStatus === "claimed") {
    return {
      tone: "success" as const,
      title: "Claim completed",
      message: "The demo reward has been assigned to your verified wallet.",
    };
  }

  if (claimStatus === "duplicate" || verificationStatus === "duplicate") {
    return {
      tone: "warning" as const,
      title: "Duplicate prevented",
      message: "This identity already used the reward once.",
    };
  }

  if (errorMessage) {
    return {
      tone: "danger" as const,
      title: "Request failed",
      message: errorMessage,
    };
  }

  if (verificationStatus === "rejected" || claimStatus === "rejected") {
    return {
      tone: "danger" as const,
      title: "Verification rejected",
      message: "The backend could not validate this proof for claiming.",
    };
  }

  if (!walletConnected) {
    return {
      tone: "neutral" as const,
      title: "Connect wallet first",
      message: "Start by connecting a wallet so the human verification flow can begin.",
    };
  }

  if (verificationStatus === "verified") {
    return {
      tone: "success" as const,
      title: "Ready to claim",
      message: "Verification passed and the backend marked this identity as eligible.",
    };
  }

  if (
    verificationStatus === "preparing" ||
    verificationStatus === "verifying"
  ) {
    return {
      tone: "neutral" as const,
      title: "Verification in progress",
      message: "Complete the World ID check to unlock claiming.",
    };
  }

  return {
    tone: "neutral" as const,
    title: "Wallet connected",
    message: "Continue with World ID verification to unlock claiming.",
  };
}
