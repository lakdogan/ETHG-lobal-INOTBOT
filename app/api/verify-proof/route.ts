import { NextResponse } from "next/server";

import type { VerifyProofRequest } from "@/types/world-staging";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<VerifyProofRequest>;
    const defaultRpId = process.env.WORLD_RP_ID ?? process.env.NEXT_PUBLIC_RP_ID;
    const rpId = body.rp_id ?? defaultRpId;

    if (!rpId || !body.idkitResponse) {
      return NextResponse.json(
        { message: "rp_id and idkitResponse are required." },
        { status: 400 },
      );
    }

    const response = await fetch(
      `https://developer.world.org/api/v4/verify/${rpId}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "HumanGate-IDKit/1.0",
        },
        body: JSON.stringify(body.idkitResponse),
      },
    );

    const result = await response.json();

    return NextResponse.json(result, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: "Failed to verify the proof." },
      { status: 500 },
    );
  }
}
