"use client";

import { ThemeProvider } from "next-themes";

import { InotrobotA11ySync } from "@/components/inotrobot/providers/inotrobot-a11y-sync";
import { InotrobotAuthProvider } from "@/components/inotrobot/providers/inotrobot-auth-provider";
import type { InotrobotAuthSession } from "@/types/inotrobot/auth";
import type { MerchantProfile } from "@/types/inotrobot/domain";

export function InotrobotRootProvider({
  children,
  initialSession,
  merchantSeed,
}: {
  children: React.ReactNode;
  initialSession: InotrobotAuthSession | null;
  merchantSeed: MerchantProfile;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      disableTransitionOnChange
      enableSystem
      storageKey="inotrobot-theme"
    >
      <InotrobotAuthProvider initialSession={initialSession} merchantSeed={merchantSeed}>
        <InotrobotA11ySync />
        {children}
      </InotrobotAuthProvider>
    </ThemeProvider>
  );
}
