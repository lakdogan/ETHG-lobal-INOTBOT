import { NextResponse } from "next/server";

import { isWorldVerifyPayload } from "@/lib/world/validate-request";
import { tryGetWorldProofNullifier } from "@/lib/world/result";
import { saveVerification, hasUsedNullifier } from "@/store/claim-store";
import { createVerificationReceipt } from "@/services/claim/verification-receipt";
import { verifyWorldProof, WorldVerifyError } from "@/services/world/verify-world-proof";
import type { ApiResponse } from "@/types/api";
import type { WorldVerifyPayload, WorldVerifyResult } from "@/types/world";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as WorldVerifyPayload;

    if (!isWorldVerifyPayload(body)) {
      return NextResponse.json<ApiResponse<WorldVerifyResult>>(
        { error: { code: "INVALID_REQUEST", message: "World verification payload is malformed." } },
        { status: 400 },
      );
    }

    const nullifier = tryGetWorldProofNullifier(body.idkitResponse);

    if (nullifier && hasUsedNullifier(nullifier)) {
      return NextResponse.json<ApiResponse<WorldVerifyResult>>(
        {
          error: {
            code: "DUPLICATE_CLAIM",
            message: "This human has already claimed the reward.",
          },
        },
        { status: 409 },
      );
    }

    const verification = await verifyWorldProof(body);
    saveVerification(verification);
    const receipt = createVerificationReceipt({
      action: verification.action,
      nullifierHash: verification.nullifierHash,
      verifiedAt: verification.verifiedAt,
      walletAddress: body.walletAddress?.toLowerCase(),
    });

    return NextResponse.json<ApiResponse<WorldVerifyResult>>({
      data: {
        canClaim: true,
        receipt,
        verification,
      },
    });
  } catch (error) {
    if (error instanceof WorldVerifyError) {
      return NextResponse.json<ApiResponse<WorldVerifyResult>>(
        { error: { code: error.code, message: error.message } },
        { status: 400 },
      );
    }

    return NextResponse.json<ApiResponse<WorldVerifyResult>>(
      { error: { code: "SERVER_ERROR", message: "Unexpected world verification error." } },
      { status: 500 },
    );
  }
}
