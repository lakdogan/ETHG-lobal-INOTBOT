export interface InotrobotServiceError {
  code: string;
  message: string;
}

export type InotrobotServiceResult<T> =
  | { data: T; error: null; success: true }
  | { data: null; error: InotrobotServiceError; success: false };

export function inotrobotSuccess<T>(data: T): InotrobotServiceResult<T> {
  return { data, error: null, success: true };
}

export function inotrobotError<T>(
  code: string,
  message: string,
): InotrobotServiceResult<T> {
  return { data: null, error: { code, message }, success: false };
}
