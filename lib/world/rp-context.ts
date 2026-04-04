import type { RPContext } from "@/types/world";

export function toRPContext(signature: {
  createdAt: number;
  expiresAt: number;
  nonce: string;
  sig: string;
}, rpId: string): RPContext {
  return {
    created_at: signature.createdAt,
    expires_at: signature.expiresAt,
    nonce: signature.nonce,
    rp_id: rpId,
    signature: signature.sig,
  };
}
