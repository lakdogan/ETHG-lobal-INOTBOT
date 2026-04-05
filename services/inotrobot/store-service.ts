import type { MerchantStore } from "@/types/inotrobot/domain";
import type { InotrobotStoreInput } from "@/types/inotrobot/simulator";

import {
  createDashboardStore,
  removeDashboardStore,
  updateDashboardStore,
} from "./dashboard-api-service";
import type { InotrobotServiceResult } from "./inotrobot-service-result";

export function createSandboxStore(
  input: InotrobotStoreInput,
  _stores: MerchantStore[],
): Promise<InotrobotServiceResult<MerchantStore>> {
  return createDashboardStore(input);
}

export function updateSandboxStore(
  storeId: string,
  input: InotrobotStoreInput,
  _stores: MerchantStore[],
): Promise<InotrobotServiceResult<MerchantStore>> {
  return updateDashboardStore(storeId, input);
}

export function removeSandboxStore(storeId: string) {
  return removeDashboardStore(storeId);
}
