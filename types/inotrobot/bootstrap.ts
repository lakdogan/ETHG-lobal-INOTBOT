import type {
  CheckoutSession,
  MerchantProfile,
  MerchantStore,
} from "./domain";
import type { InotrobotProtectedViewId } from "./simulator";

export interface InotrobotMetric {
  accent: "sky" | "emerald" | "violet" | "amber";
  helper: string;
  label: string;
  value: string;
}

export interface InotrobotNavItem {
  current?: boolean;
  description: string;
  label: string;
  viewId: InotrobotProtectedViewId;
}

export interface InotrobotBootstrapData {
  activeCheckout: CheckoutSession;
  merchant: MerchantProfile;
  metrics: InotrobotMetric[];
  navItems: InotrobotNavItem[];
  stores: MerchantStore[];
}
