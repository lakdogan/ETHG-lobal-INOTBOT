import { NextResponse } from "next/server";

import { isRPContextRequest } from "@/lib/world/validate-request";
import { generateRPContext, RPContextError } from "@/services/world/generate-rp-signature";
import type { ApiResponse } from "@/types/api";
import type { RPContextRequest, RPContextResponse } from "@/types/world";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RPContextRequest;

    if (!isRPContextRequest(body)) {
      return NextResponse.json<ApiResponse<RPContextResponse>>(
        { error: { code: "INVALID_REQUEST", message: "A valid action is required." } },
        { status: 400 },
      );
    }

    const data = generateRPContext(body.action);

    return NextResponse.json<ApiResponse<RPContextResponse>>({ data });
  } catch (error) {
    if (error instanceof RPContextError) {
      return NextResponse.json<ApiResponse<RPContextResponse>>(
        { error: { code: error.code, message: error.message } },
        { status: 400 },
      );
    }

    return NextResponse.json<ApiResponse<RPContextResponse>>(
      { error: { code: "SERVER_ERROR", message: "Failed to generate RP context." } },
      { status: 500 },
    );
  }
}
