import type { ClaimRecord } from "@/types/claim";
import type { WorldVerificationRecord } from "@/types/world";

const usedNullifiers = new Set<string>();
const verificationRecords = new Map<string, WorldVerificationRecord>();
const claimsByAddress = new Map<string, ClaimRecord>();

export function getVerification(nullifierHash: string) {
  return verificationRecords.get(nullifierHash);
}

export function hasUsedNullifier(nullifierHash: string) {
  return usedNullifiers.has(nullifierHash);
}

export function saveVerification(record: WorldVerificationRecord) {
  verificationRecords.set(record.nullifierHash, record);
}

export function getClaimByAddress(address: string) {
  return claimsByAddress.get(address.toLowerCase());
}

export function saveClaim(record: ClaimRecord) {
  usedNullifiers.add(record.nullifierHash);
  claimsByAddress.set(record.address.toLowerCase(), record);
}

export function resetClaimStore() {
  usedNullifiers.clear();
  verificationRecords.clear();
  claimsByAddress.clear();
}
