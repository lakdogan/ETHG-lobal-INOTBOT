export type MerchantRole = "owner" | "operator";
export type StoreStatus = "live" | "review" | "draft";
export type StoreCampaignMode = "sale" | "giveaway";
export type StoreSaleType = "limited" | "permanent";
export type CheckoutStatus =
  | "ready"
  | "requires_world_id"
  | "awaiting_wallet"
  | "settling";

export interface MerchantProfile {
  email: string;
  id: string;
  name: string;
  organizationName: string;
  role: MerchantRole;
}

export interface MerchantStoreProduct {
  id: string;
  isActive: boolean;
  limitPerWallet: number | null;
  name: string;
  optionType: StoreCampaignMode;
  productUrl: string;
  productUrlPath: string;
  remainingLimit: number | null;
  saleType: StoreSaleType | null;
  stockRemaining: number | null;
  tokenPrice: string | null;
  tokenSymbol: string | null;
}

export interface MerchantStore {
  apiKey: string;
  acceptedAssets: string[];
  activeProductId: string | null;
  apiKeyPreview: string;
  cashierLabel: string;
  id: string;
  monthlyVolumeUsd: string;
  name: string;
  networkLabel: string;
  products: MerchantStoreProduct[];
  saleMode: StoreCampaignMode;
  shopUrl: string;
  slug: string;
  status: StoreStatus;
  walletAddress: string;
  worldIdProtection: boolean;
}

export interface CheckoutSession {
  amountLabel: string;
  chainLabel: string;
  claimState: "idle" | "claimed";
  customerLabel: string;
  id: string;
  limitPerWallet: number | null;
  optionType: StoreCampaignMode;
  paymentState: "idle" | "paid";
  productId: string;
  productName: string;
  productUrl: string;
  productUrlPath: string;
  remainingLimit: number | null;
  saleType: StoreSaleType | null;
  status: CheckoutStatus;
  stockRemaining: number | null;
  storeId: string;
  tokenPrice: string | null;
  tokenSymbol: string | null;
  verificationState: "pending" | "verified";
  walletAddress: string | null;
  walletState: "idle" | "connected";
}
