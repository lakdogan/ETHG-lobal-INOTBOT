"use client";

import { useEffect } from "react";

import { useInotrobotUIStore } from "@/stores/inotrobot-ui-store";

export function InotrobotA11ySync() {
  const contrast = useInotrobotUIStore((state) => state.contrast);
  const motion = useInotrobotUIStore((state) => state.motion);

  useEffect(() => {
    document.documentElement.dataset.inotrobotContrast = contrast;
    document.documentElement.dataset.inotrobotMotion = motion;

    return () => {
      delete document.documentElement.dataset.inotrobotContrast;
      delete document.documentElement.dataset.inotrobotMotion;
    };
  }, [contrast, motion]);

  return null;
}
