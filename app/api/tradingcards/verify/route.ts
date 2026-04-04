import { NextResponse } from "next/server";

import { isWorldVerifyPayload } from "@/lib/world/validate-request";
import { createVerificationReceipt } from "@/services/claim/verification-receipt";
import { verifyWorldProof, WorldVerifyError } from "@/services/world/verify-world-proof";
import type { ApiResponse } from "@/types/api";
import type { TradingCardsVerificationResult } from "@/types/tradingcards";
import type { WorldVerifyPayload } from "@/types/world";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as WorldVerifyPayload;

    if (!isWorldVerifyPayload(body)) {
      return NextResponse.json<ApiResponse<TradingCardsVerificationResult>>(
        {
          error: {
            code: "INVALID_REQUEST",
            message: "World verification payload is malformed.",
          },
        },
        { status: 400 },
      );
    }

    const verification = await verifyWorldProof(body);
    const receipt = createVerificationReceipt({
      action: verification.action,
      nullifierHash: verification.nullifierHash,
      verifiedAt: verification.verifiedAt,
      walletAddress: body.walletAddress?.toLowerCase(),
    });

    return NextResponse.json<ApiResponse<TradingCardsVerificationResult>>({
      data: {
        receipt,
        verification,
      },
    });
  } catch (error) {
    if (error instanceof WorldVerifyError) {
      return NextResponse.json<ApiResponse<TradingCardsVerificationResult>>(
        { error: { code: error.code, message: error.message } },
        { status: 400 },
      );
    }

    return NextResponse.json<ApiResponse<TradingCardsVerificationResult>>(
      {
        error: {
          code: "SERVER_ERROR",
          message: "Unexpected trading card verification error.",
        },
      },
      { status: 500 },
    );
  }
}
