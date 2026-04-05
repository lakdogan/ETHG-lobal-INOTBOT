"use client";

import { create } from "zustand";

import type {
  InotrobotContrastPreference,
  InotrobotMotionPreference,
} from "@/types/inotrobot/preferences";

interface InotrobotUIState {
  contrast: InotrobotContrastPreference;
  motion: InotrobotMotionPreference;
  navOpen: boolean;
  setContrast: (contrast: InotrobotContrastPreference) => void;
  setMotion: (motion: InotrobotMotionPreference) => void;
  setNavOpen: (navOpen: boolean) => void;
  toggleContrast: () => void;
  toggleMotion: () => void;
  toggleNav: () => void;
}

export const useInotrobotUIStore = create<InotrobotUIState>((set) => ({
  contrast: "standard",
  motion: "full",
  navOpen: false,
  setContrast: (contrast) => set({ contrast }),
  setMotion: (motion) => set({ motion }),
  setNavOpen: (navOpen) => set({ navOpen }),
  toggleContrast: () =>
    set((state) => ({
      contrast: state.contrast === "standard" ? "high" : "standard",
    })),
  toggleMotion: () =>
    set((state) => ({
      motion: state.motion === "full" ? "reduced" : "full",
    })),
  toggleNav: () => set((state) => ({ navOpen: !state.navOpen })),
}));
