"use client";

import { create } from "zustand";

import {
  createSandboxStore,
  removeSandboxStore,
  updateSandboxStore,
} from "@/services/inotrobot/store-service";
import type { InotrobotBootstrapData } from "@/types/inotrobot/bootstrap";
import type { CheckoutSession, MerchantStore } from "@/types/inotrobot/domain";
import type {
  InotrobotNotice,
  InotrobotProtectedViewId,
  InotrobotStoreInput,
  InotrobotViewId,
} from "@/types/inotrobot/simulator";

interface InotrobotSimulatorState {
  activeCheckout: InotrobotBootstrapData["activeCheckout"] | null;
  currentView: InotrobotViewId;
  editingStoreId?: string;
  initialized: boolean;
  metrics: InotrobotBootstrapData["metrics"];
  navItems: InotrobotBootstrapData["navItems"];
  notice?: InotrobotNotice;
  pendingRemovalStoreId?: string;
  postAuthView?: InotrobotProtectedViewId;
  stores: MerchantStore[];
  addStore: (input: InotrobotStoreInput) => Promise<boolean>;
  applyCheckoutUpdate: (payload: {
    checkout: CheckoutSession;
    notice?: InotrobotNotice;
    store?: MerchantStore;
  }) => void;
  clearNotice: () => void;
  confirmRemoveStore: () => Promise<void>;
  guardView: (
    view: InotrobotProtectedViewId,
    isAuthenticated: boolean,
  ) => void;
  initialize: (data: InotrobotBootstrapData) => void;
  openEditStore: (storeId: string) => void;
  requestRemoveStore: (storeId?: string) => void;
  resolvePostAuthView: () => InotrobotProtectedViewId;
  setActiveCheckout: (checkout: CheckoutSession | null) => void;
  setNotice: (notice?: InotrobotNotice) => void;
  setView: (view: InotrobotViewId) => void;
  updateStore: (input: InotrobotStoreInput) => Promise<boolean>;
}

export const useInotrobotSimulatorStore = create<InotrobotSimulatorState>((set, get) => ({
  activeCheckout: null,
  currentView: "merchant",
  initialized: false,
  metrics: [],
  navItems: [],
  stores: [],
  addStore: async (input) => {
    const result = await createSandboxStore(input, get().stores);

    if (!result.success) {
      set({ notice: { message: result.error.message, title: "Retry input", tone: "error" } });
      return false;
    }

    set((state) => ({
      currentView: "manage-stores",
      notice: {
        message:
          "The store, product URL extension, pricing mode, and checkout settings were saved to the dashboard backend.",
        title: "Store created",
        tone: "success",
      },
      stores: [result.data, ...state.stores],
    }));
    return true;
  },
  applyCheckoutUpdate: ({ checkout, notice, store }) =>
    set((state) => ({
      activeCheckout: checkout,
      notice,
      stores: store
        ? state.stores.map((currentStore) =>
            currentStore.id === store.id ? store : currentStore,
          )
        : state.stores,
    })),
  clearNotice: () => set({ notice: undefined }),
  confirmRemoveStore: async () => {
    const pendingRemovalStoreId = get().pendingRemovalStoreId;

    if (!pendingRemovalStoreId) {
      return;
    }

    const result = await removeSandboxStore(pendingRemovalStoreId);

    if (!result.success) {
      set({
        notice: {
          message: result.error.message,
          title: "Remove Store failed",
          tone: "error",
        },
      });
      return;
    }

    set((state) => ({
      activeCheckout:
        state.activeCheckout?.storeId === pendingRemovalStoreId ? null : state.activeCheckout,
      notice: {
        message: "The store was removed from the dashboard backend.",
        title: "Store removed",
        tone: "warning",
      },
      pendingRemovalStoreId: undefined,
      stores: state.stores.filter((store) => store.id !== pendingRemovalStoreId),
    }));
  },
  guardView: (view, isAuthenticated) =>
    set({
      currentView: isAuthenticated ? view : "login",
      notice: isAuthenticated
        ? undefined
        : {
            message: "Authenticate in sandbox mode to continue to this dashboard area.",
            title: "Sandbox auth required",
            tone: "warning",
          },
      postAuthView: isAuthenticated ? undefined : view,
    }),
  initialize: (data) =>
    set((state) =>
      state.initialized
        ? state
        : {
            activeCheckout: data.activeCheckout,
            currentView: "merchant",
            initialized: true,
            metrics: data.metrics,
            navItems: data.navItems,
            stores: data.stores,
          },
    ),
  openEditStore: (storeId) => set({ currentView: "edit-store", editingStoreId: storeId }),
  requestRemoveStore: (storeId) => set({ pendingRemovalStoreId: storeId }),
  resolvePostAuthView: () => {
    const target = get().postAuthView ?? "merchant";
    set({ currentView: target, notice: undefined, postAuthView: undefined });
    return target;
  },
  setActiveCheckout: (checkout) => set({ activeCheckout: checkout }),
  setNotice: (notice) => set({ notice }),
  setView: (view) => set({ currentView: view }),
  updateStore: async (input) => {
    const editingStoreId = get().editingStoreId;

    if (!editingStoreId) {
      set({
        notice: {
          message: "Open a store first before trying to save edits.",
          title: "No store selected",
          tone: "error",
        },
      });
      return false;
    }

    const result = await updateSandboxStore(editingStoreId, input, get().stores);

    if (!result.success) {
      set({ notice: { message: result.error.message, title: "Retry input", tone: "error" } });
      return false;
    }

    set((state) => ({
      activeCheckout:
        state.activeCheckout?.storeId === editingStoreId
          ? {
              ...state.activeCheckout,
              amountLabel:
                result.data.products[0]?.tokenPrice && result.data.products[0]?.tokenSymbol
                  ? `${result.data.products[0].tokenPrice} ${result.data.products[0].tokenSymbol}`
                  : "Claim only",
              optionType: result.data.products[0]?.optionType ?? state.activeCheckout.optionType,
              productId: result.data.products[0]?.id ?? state.activeCheckout.productId,
              productName: result.data.products[0]?.name ?? state.activeCheckout.productName,
              productUrl:
                result.data.products[0]?.productUrl ?? state.activeCheckout.productUrl,
              productUrlPath:
                result.data.products[0]?.productUrlPath ?? state.activeCheckout.productUrlPath,
              remainingLimit:
                result.data.products[0]?.remainingLimit ?? state.activeCheckout.remainingLimit,
              saleType: result.data.products[0]?.saleType ?? state.activeCheckout.saleType,
              stockRemaining:
                result.data.products[0]?.stockRemaining ?? state.activeCheckout.stockRemaining,
              tokenPrice:
                result.data.products[0]?.tokenPrice ?? state.activeCheckout.tokenPrice,
              tokenSymbol:
                result.data.products[0]?.tokenSymbol ?? state.activeCheckout.tokenSymbol,
            }
          : state.activeCheckout,
      currentView: "manage-stores",
      editingStoreId: undefined,
      notice: {
        message:
          "The store and active product configuration were updated in the dashboard backend.",
        title: "Store updated",
        tone: "success",
      },
      stores: state.stores.map((store) =>
        store.id === editingStoreId ? result.data : store,
      ),
    }));
    return true;
  },
}));
