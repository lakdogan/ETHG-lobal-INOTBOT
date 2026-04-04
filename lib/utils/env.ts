export function getPublicEnv(name: string, fallback: string) {
  const publicEnvMap: Record<string, string | undefined> = {
    NEXT_PUBLIC_APP_ID: process.env.NEXT_PUBLIC_APP_ID,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_RP_ID: process.env.NEXT_PUBLIC_RP_ID,
    NEXT_PUBLIC_WORLD_APP_ID: process.env.NEXT_PUBLIC_WORLD_APP_ID,
    NEXT_PUBLIC_WORLD_ACTION: process.env.NEXT_PUBLIC_WORLD_ACTION,
    NEXT_PUBLIC_WORLD_ENVIRONMENT: process.env.NEXT_PUBLIC_WORLD_ENVIRONMENT,
    NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID:
      process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID,
  };

  return publicEnvMap[name] ?? fallback;
}

export function getServerEnv(name: string) {
  return process.env[name];
}
