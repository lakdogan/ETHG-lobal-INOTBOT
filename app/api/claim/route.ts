import { NextResponse } from "next/server";

import { isClaimRequest } from "@/lib/claim/validate-request";
import { ClaimError, processClaim } from "@/services/claim/claim-service";
import type { ApiResponse, ClaimRequest, ClaimResponse } from "@/types/api";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ClaimRequest;

    if (!isClaimRequest(body)) {
      return NextResponse.json<ApiResponse<ClaimResponse>>(
        { error: { code: "INVALID_REQUEST", message: "Claim request is malformed." } },
        { status: 400 },
      );
    }

    const claim = processClaim(
      body.address,
      body.nullifierHash,
      body.verificationReceipt,
    );

    return NextResponse.json<ApiResponse<ClaimResponse>>({
      data: {
        alreadyClaimed: false,
        claim,
      },
    });
  } catch (error) {
    if (error instanceof ClaimError) {
      return NextResponse.json<ApiResponse<ClaimResponse>>(
        { error: { code: error.code, message: error.message } },
        { status: error.code === "DUPLICATE_CLAIM" ? 409 : 400 },
      );
    }

    return NextResponse.json<ApiResponse<ClaimResponse>>(
      { error: { code: "SERVER_ERROR", message: "Unexpected claim error." } },
      { status: 500 },
    );
  }
}
