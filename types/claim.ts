export type ClaimStatus =
  | "idle"
  | "eligible"
  | "claimed"
  | "duplicate"
  | "rejected";

export interface ClaimRecord {
  address: string;
  claimedAt: string;
  nullifierHash: string;
}
