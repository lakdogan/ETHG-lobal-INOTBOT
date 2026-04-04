import { NextResponse } from "next/server";

import { getPublicEnv, getServerEnv } from "@/lib/utils/env";
import {
  createWorldIdVerificationReceipt,
  isWorldIdVerifyPayload,
  verifyWorldIdProof,
} from "@/tspapi/services/world-id-service";
import { createServiceError, createServiceSuccess } from "@/tspapi/utils/service-result";
import type { ServiceResult } from "@/tspapi/types/service";
import type { WorldIdVerifyRouteData } from "@/tspapi/types/world-id";

const DEFAULT_WORLD_ACTION = "humangate-demo-action";

function toStatusCode(result: { success: boolean; error: { code: string } | null }) {
  if (result.success) {
    return 200;
  }

  if (
    result.error?.code === "WORLD_ID_VERIFY_FAILED" ||
    result.error?.code === "RECEIPT_CREATION_FAILED"
  ) {
    return 500;
  }

  return 400;
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    const invalidJsonResult = createServiceError<WorldIdVerifyRouteData>(
      "INVALID_REQUEST",
      "The request body must be valid JSON.",
    );

    return NextResponse.json(invalidJsonResult, {
      status: toStatusCode(invalidJsonResult),
    });
  }

  if (!isWorldIdVerifyPayload(body)) {
    const invalidPayloadResult = createServiceError<WorldIdVerifyRouteData>(
      "INVALID_REQUEST",
      "The World ID verification payload is malformed.",
    );

    return NextResponse.json(invalidPayloadResult, {
      status: toStatusCode(invalidPayloadResult),
    });
  }

  const verifyResult = await verifyWorldIdProof({
    ...body,
    fallbackAction: body.fallbackAction ?? getPublicEnv("NEXT_PUBLIC_WORLD_ACTION", DEFAULT_WORLD_ACTION),
  });

  if (!verifyResult.success) {
    return NextResponse.json(verifyResult, {
      status: toStatusCode(verifyResult),
    });
  }

  const receiptResult = createWorldIdVerificationReceipt(
    {
      action: verifyResult.data.action,
      nullifierHash: verifyResult.data.nullifierHash,
      verifiedAt: verifyResult.data.verifiedAt,
      walletAddress: body.walletAddress?.toLowerCase(),
    },
    getServerEnv("CLAIM_RECEIPT_SECRET") ??
      getServerEnv("RP_SIGNING_KEY") ??
      getServerEnv("WORLD_RP_SIGNING_KEY") ??
      "",
  );

  if (!receiptResult.success) {
    return NextResponse.json(receiptResult, {
      status: toStatusCode(receiptResult),
    });
  }

  const responseResult: ServiceResult<WorldIdVerifyRouteData> = createServiceSuccess({
    canClaim: true,
    receipt: receiptResult.data,
    verification: verifyResult.data,
  });

  return NextResponse.json(responseResult, {
    status: toStatusCode(responseResult),
  });
}
