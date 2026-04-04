export interface ServiceError {
  code: string;
  message: string;
  details?: unknown;
}

export type ServiceResult<T> =
  | {
      success: true;
      data: T;
      error: null;
    }
  | {
      success: false;
      data: null;
      error: ServiceError;
    };
