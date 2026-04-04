import { IDKitErrorCodes } from "@worldcoin/idkit-core";

export function isWorldIdAbortError(error: unknown) {
  return (
    error instanceof Error &&
    (error.name === "AbortError" || /abort|cancelled|canceled/i.test(error.message))
  );
}

export function getWorldIdErrorMessage(error: unknown) {
  if (typeof error === "string") {
    return getWorldIdErrorMessageFromCode(error);
  }

  if (error instanceof Error) {
    if (/verify v2 is not supported/i.test(error.message)) {
      return "This World App version is too old for World ID 4. Please update World App and try again.";
    }

    return getWorldIdErrorMessageFromCode(error.message);
  }

  return "World ID verification failed. Please try again.";
}

function getWorldIdErrorMessageFromCode(code: string) {
  if (
    code === IDKitErrorCodes.UserRejected ||
    code === IDKitErrorCodes.Cancelled ||
    code === IDKitErrorCodes.MaxVerificationsReached
  ) {
    return "Verification was not completed. Try again when you're ready.";
  }

  if (code === IDKitErrorCodes.CredentialUnavailable) {
    return "This World ID credential is not available yet for the selected account.";
  }

  if (code === IDKitErrorCodes.InclusionProofPending) {
    return "Your World ID is still syncing. Please wait a moment and try again.";
  }

  if (code === IDKitErrorCodes.InvalidNetwork) {
    return "World ID opened in the wrong environment. Please switch to the correct World App environment and try again.";
  }

  if (code === IDKitErrorCodes.FailedByHostApp) {
    return "The app rejected the proof after World ID finished. Please try again.";
  }

  if (
    code === IDKitErrorCodes.ConnectionFailed ||
    /connection|network/i.test(code)
  ) {
    return "World ID could not connect right now. Please try again.";
  }

  if (
    code === IDKitErrorCodes.VerificationRejected ||
    code === IDKitErrorCodes.InclusionProofFailed ||
    code === IDKitErrorCodes.MalformedRequest ||
    code === IDKitErrorCodes.UnexpectedResponse ||
    code === IDKitErrorCodes.GenericError ||
    /verification|proof/i.test(code)
  ) {
    return "Verification failed. Please try again.";
  }

  return code || "World ID verification failed. Please try again.";
}
