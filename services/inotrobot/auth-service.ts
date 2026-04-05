import type { InotrobotAuthSession } from "@/types/inotrobot/auth";
import type { MerchantProfile } from "@/types/inotrobot/domain";
import type {
  InotrobotLoginInput,
  InotrobotRegisterInput,
} from "@/types/inotrobot/simulator";

import {
  inotrobotError,
  inotrobotSuccess,
  type InotrobotServiceResult,
} from "./inotrobot-service-result";

function toOrganizationSlug(name: string) {
  return `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "merchant"}-workspace`;
}

function buildSession(merchant: MerchantProfile): InotrobotAuthSession {
  return {
    environment: "sandbox",
    merchant,
    organizationSlug: toOrganizationSlug(merchant.organizationName),
  };
}

export async function simulateSandboxLogin(
  input: InotrobotLoginInput,
  merchantSeed: MerchantProfile,
): Promise<InotrobotServiceResult<InotrobotAuthSession>> {
  const fallbackEmail = merchantSeed.email;
  const normalizedEmail = input.email.trim() || fallbackEmail;
  const organizationName = merchantSeed.organizationName;

  return inotrobotSuccess(
    buildSession({
      ...merchantSeed,
      email: normalizedEmail,
      name: merchantSeed.name,
      organizationName,
    }),
  );
}

export async function simulateSandboxRegister(
  input: InotrobotRegisterInput,
): Promise<InotrobotServiceResult<InotrobotAuthSession>> {
  if (!input.proofOfHumanComplete) {
    return inotrobotError(
      "PROOF_REQUIRED",
      "Complete the simulated Proof of Human step before registering.",
    );
  }

  if (!input.name.trim() || !input.email.trim() || !input.password.trim()) {
    return inotrobotError(
      "MISSING_FIELDS",
      "Name, email, and password are required for registration.",
    );
  }

  if (input.name.trim().toLowerCase() === "already taken") {
    return inotrobotError(
      "NAME_TAKEN",
      "This display name is already taken. Please retry with another input.",
    );
  }

  const merchant: MerchantProfile = {
    email: input.email.trim(),
    id: `merch_${input.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
    name: input.name.trim(),
    organizationName: `${input.name.trim()} Labs`,
    role: "owner",
  };

  return inotrobotSuccess(buildSession(merchant));
}
