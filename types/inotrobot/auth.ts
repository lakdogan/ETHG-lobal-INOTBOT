import type { MerchantProfile } from "./domain";
import type {
  InotrobotLoginInput,
  InotrobotRegisterInput,
} from "./simulator";
import type { InotrobotServiceResult } from "@/services/inotrobot/inotrobot-service-result";

export interface InotrobotAuthSession {
  environment: "sandbox";
  merchant: MerchantProfile;
  organizationSlug: string;
}

export interface InotrobotAuthContextValue {
  login: (
    input: InotrobotLoginInput,
  ) => Promise<InotrobotServiceResult<InotrobotAuthSession>>;
  logout: () => void;
  register: (
    input: InotrobotRegisterInput,
  ) => Promise<InotrobotServiceResult<InotrobotAuthSession>>;
  session: InotrobotAuthSession | null;
}
