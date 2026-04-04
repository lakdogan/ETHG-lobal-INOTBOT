export interface ApiError {
  code: string;
  message: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: ApiError;
}
export interface ClaimRequest {
  address: string;
  nullifierHash: string;
  verificationReceipt: string;
}

export interface ClaimResponse {
  alreadyClaimed: boolean;
  claim: import("./claim").ClaimRecord;
}
