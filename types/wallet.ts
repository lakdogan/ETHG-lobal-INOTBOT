export type WalletStatus = "disconnected" | "connected";

export interface WalletState {
  address?: string;
  chainId?: number;
  status: WalletStatus;
}
