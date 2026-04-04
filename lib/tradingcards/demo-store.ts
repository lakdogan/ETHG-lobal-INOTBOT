import type { TradingCardsDemoState } from "@/types/tradingcards";

export const TRADING_CARDS_DEMO_STORAGE_KEY = "humangate.tradingcards.demo.v1";

export const tradingCardsDemoDefaults: TradingCardsDemoState = {
  maxPerHuman: 5,
  pricePerPack: 7.99,
  productId: "collector-booster-pack",
  purchasesByHuman: {},
  stockRemaining: 100,
  totalStock: 100,
  updatedAt: new Date(0).toISOString(),
};

function getFreshDefaults(): TradingCardsDemoState {
  return {
    ...tradingCardsDemoDefaults,
    purchasesByHuman: {},
  };
}

function toSafeInteger(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : fallback;
}

function normalizeTradingCardsDemoState(value: unknown): TradingCardsDemoState {
  const defaults = getFreshDefaults();

  if (!value || typeof value !== "object") {
    return defaults;
  }

  const candidate = value as Partial<TradingCardsDemoState>;
  const totalStock = toSafeInteger(candidate.totalStock, defaults.totalStock);
  const stockRemaining = Math.min(
    totalStock,
    toSafeInteger(candidate.stockRemaining, defaults.stockRemaining),
  );
  const purchasesByHuman =
    candidate.purchasesByHuman && typeof candidate.purchasesByHuman === "object"
      ? Object.fromEntries(
          Object.entries(candidate.purchasesByHuman).flatMap(([humanId, purchased]) =>
            typeof humanId === "string" && humanId.length > 0
              ? [[humanId, toSafeInteger(purchased, 0)]]
              : [],
          ),
        )
      : defaults.purchasesByHuman;

  return {
    maxPerHuman: Math.max(1, toSafeInteger(candidate.maxPerHuman, defaults.maxPerHuman)),
    pricePerPack:
      typeof candidate.pricePerPack === "number" && Number.isFinite(candidate.pricePerPack)
        ? Math.max(0, candidate.pricePerPack)
        : defaults.pricePerPack,
    productId:
      typeof candidate.productId === "string" && candidate.productId.length > 0
        ? candidate.productId
        : defaults.productId,
    purchasesByHuman,
    stockRemaining,
    totalStock,
    updatedAt:
      typeof candidate.updatedAt === "string" && candidate.updatedAt.length > 0
        ? candidate.updatedAt
        : defaults.updatedAt,
  };
}

export function readTradingCardsDemoState() {
  if (typeof window === "undefined") {
    return getFreshDefaults();
  }

  try {
    const rawValue = window.localStorage.getItem(TRADING_CARDS_DEMO_STORAGE_KEY);

    if (!rawValue) {
      return getFreshDefaults();
    }

    return normalizeTradingCardsDemoState(JSON.parse(rawValue));
  } catch {
    return getFreshDefaults();
  }
}

export function writeTradingCardsDemoState(state: TradingCardsDemoState) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    TRADING_CARDS_DEMO_STORAGE_KEY,
    JSON.stringify({
      ...state,
      updatedAt: new Date().toISOString(),
    }),
  );
}

export function getPurchasedPacksForHuman(
  state: TradingCardsDemoState,
  humanId?: string,
) {
  if (!humanId) {
    return 0;
  }

  return state.purchasesByHuman[humanId] ?? 0;
}

export function purchaseTradingCards(
  state: TradingCardsDemoState,
  input: {
    humanId: string;
    quantity: number;
  },
) {
  const quantity = Math.max(0, Math.floor(input.quantity));
  const alreadyPurchased = getPurchasedPacksForHuman(state, input.humanId);
  const remainingPersonalAllowance = Math.max(0, state.maxPerHuman - alreadyPurchased);
  const maxPurchasable = Math.min(remainingPersonalAllowance, state.stockRemaining);

  if (!input.humanId) {
    throw new Error("A verified human identifier is required before purchasing.");
  }

  if (quantity < 1 || quantity > maxPurchasable) {
    throw new Error("The selected quantity exceeds the fair-access purchase allowance.");
  }

  const nextState: TradingCardsDemoState = {
    ...state,
    purchasesByHuman: {
      ...state.purchasesByHuman,
      [input.humanId]: alreadyPurchased + quantity,
    },
    stockRemaining: state.stockRemaining - quantity,
    updatedAt: new Date().toISOString(),
  };

  writeTradingCardsDemoState(nextState);
  return nextState;
}

export function resetTradingCardsDemoState() {
  const nextState = getFreshDefaults();
  writeTradingCardsDemoState(nextState);
  return nextState;
}
