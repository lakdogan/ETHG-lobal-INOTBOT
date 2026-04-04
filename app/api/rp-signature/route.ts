import { NextResponse } from "next/server";
import { signRequest } from "@worldcoin/idkit-core/signing";

import type { RPSignatureRequest, RPSignatureResponse } from "@/types/world-staging";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<RPSignatureRequest>;
    const action = body.action?.trim();

    if (!action) {
      return NextResponse.json(
        { message: "A valid action is required." },
        { status: 400 },
      );
    }

    const signingKey =
      process.env.RP_SIGNING_KEY ?? process.env.WORLD_RP_SIGNING_KEY;

    if (!signingKey) {
      return NextResponse.json(
        { message: "RP_SIGNING_KEY is not configured." },
        { status: 500 },
      );
    }

    const signature = signRequest({
      action,
      signingKeyHex: signingKey,
    });
    const payload: RPSignatureResponse = {
      created_at: signature.createdAt,
      expires_at: signature.expiresAt,
      nonce: signature.nonce,
      sig: signature.sig,
    };

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { message: "Failed to create RP signature." },
      { status: 500 },
    );
  }
}
