import type { StoreCampaignMode, StoreSaleType } from "./domain";

export type InotrobotViewId =
  | "merchant"
  | "manage-stores"
  | "add-store"
  | "edit-store"
  | "manage-platform"
  | "checkout-flow"
  | "login"
  | "register";

export type InotrobotProtectedViewId = Exclude<
  InotrobotViewId,
  "login" | "register"
>;

export type InotrobotNoticeTone = "success" | "error" | "warning";

export interface InotrobotLoginInput {
  email: string;
  password: string;
}

export interface InotrobotRegisterInput {
  email: string;
  name: string;
  password: string;
  proofOfHumanComplete: boolean;
}

export interface InotrobotStoreInput {
  acceptedAssets: string[];
  campaignMode: StoreCampaignMode;
  displayName: string;
  limitPerWallet: string;
  productName: string;
  productUrlPath: string;
  saleType: StoreSaleType;
  shopUrl: string;
  stock: string;
  tokenPrice: string;
  tokenSymbol: string;
  username: string;
  wallet: string;
}

export interface InotrobotNotice {
  message: string;
  title: string;
  tone: InotrobotNoticeTone;
}

export interface InotrobotPlatformControl {
  description: string;
  status: string;
  title: string;
  tone: InotrobotNoticeTone;
}
