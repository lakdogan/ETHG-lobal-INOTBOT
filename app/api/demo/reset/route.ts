import { NextResponse } from "next/server";

import { resetClaimStore } from "@/store/claim-store";
import type { ApiResponse } from "@/types/api";

export async function POST() {
  resetClaimStore();

  return NextResponse.json<ApiResponse<{ reset: true }>>({
    data: {
      reset: true,
    },
  });
}
