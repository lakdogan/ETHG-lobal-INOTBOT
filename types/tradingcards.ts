import type { WorldVerificationRecord } from "@/types/world";

export interface TradingCardsVerificationResult {
  receipt: string;
  verification: WorldVerificationRecord;
}

export interface TradingCardsDemoState {
  maxPerHuman: number;
  pricePerPack: number;
  productId: string;
  purchasesByHuman: Record<string, number>;
  stockRemaining: number;
  totalStock: number;
  updatedAt: string;
}
