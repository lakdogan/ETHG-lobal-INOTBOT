import type { ServiceError, ServiceResult } from "../types/service";

export function createServiceSuccess<T>(data: T): ServiceResult<T> {
  return {
    success: true,
    data,
    error: null,
  };
}

export function createServiceError<T>(
  code: string,
  message: string,
  details?: unknown,
): ServiceResult<T> {
  const error: ServiceError =
    details === undefined ? { code, message } : { code, details, message };

  return {
    success: false,
    data: null,
    error,
  };
}

export function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
