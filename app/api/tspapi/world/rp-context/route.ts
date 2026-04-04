import { NextResponse } from "next/server";

import { getPublicEnv, getServerEnv } from "@/lib/utils/env";
import {
  generateWorldIdRpContext,
  isWorldIdActionInput,
} from "@/tspapi/services/world-id-service";

const DEFAULT_WORLD_ACTION = "humangate-demo-action";

function toStatusCode(result: { success: boolean; error: { code: string } | null }) {
  if (result.success) {
    return 200;
  }

  if (
    result.error?.code === "WORLD_ID_NOT_CONFIGURED" ||
    result.error?.code === "RP_CONTEXT_GENERATION_FAILED"
  ) {
    return 500;
  }

  return 400;
}

export async function POST(request: Request) {
  let body: unknown = null;

  try {
    body = await request.json();
  } catch {
    body = null;
  }

  const action = isWorldIdActionInput(body)
    ? body.action
    : getPublicEnv("NEXT_PUBLIC_WORLD_ACTION", DEFAULT_WORLD_ACTION);
  const result = generateWorldIdRpContext({
    action,
    rpId: getServerEnv("WORLD_RP_ID") ?? "",
    rpSigningKey:
      getServerEnv("RP_SIGNING_KEY") ?? getServerEnv("WORLD_RP_SIGNING_KEY") ?? "",
  });

  return NextResponse.json(result, { status: toStatusCode(result) });
}
