"use client";

import { createContext, useContext, useState } from "react";

import { simulateSandboxLogin, simulateSandboxRegister } from "@/services/inotrobot/auth-service";
import type {
  InotrobotAuthContextValue,
  InotrobotAuthSession,
} from "@/types/inotrobot/auth";
import type { MerchantProfile } from "@/types/inotrobot/domain";

const InotrobotAuthContext = createContext<InotrobotAuthContextValue | null>(null);

export function InotrobotAuthProvider({
  children,
  initialSession,
  merchantSeed,
}: {
  children: React.ReactNode;
  initialSession: InotrobotAuthSession | null;
  merchantSeed: MerchantProfile;
}) {
  const [session, setSession] = useState<InotrobotAuthSession | null>(initialSession);

  return (
    <InotrobotAuthContext.Provider
      value={{
        login: async (input) => {
          const result = await simulateSandboxLogin(input, merchantSeed);

          if (result.success) {
            setSession(result.data);
          }

          return result;
        },
        logout: () => setSession(null),
        register: async (input) => {
          const result = await simulateSandboxRegister(input);

          if (result.success) {
            setSession(result.data);
          }

          return result;
        },
        session,
      }}
    >
      {children}
    </InotrobotAuthContext.Provider>
  );
}

export function useInotrobotAuth() {
  const context = useContext(InotrobotAuthContext);

  if (!context) {
    throw new Error("useInotrobotAuth must be used within InotrobotAuthProvider");
  }

  return context;
}
