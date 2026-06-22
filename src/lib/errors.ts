import { ApiErrorPayload } from "../types/drive";

export class DriveApiError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly retryable: boolean;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "DriveApiError";
    this.code = payload.code;
    this.status = payload.status;
    this.retryable = payload.retryable ?? false;
  }
}

export function isDriveApiError(error: unknown): error is DriveApiError {
  return error instanceof DriveApiError;
}

export function toUserFacingMessage(error: unknown): string {
  if (isDriveApiError(error)) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

export async function parseDriveError(response: Response): Promise<DriveApiError> {
  let message = response.statusText;
  let code = `HTTP_${response.status}`;

  try {
    const body = (await response.json()) as { error?: { message?: string; code?: number; status?: string } };
    if (body.error?.message) {
      message = body.error.message;
    }
    if (body.error?.status) {
      code = body.error.status;
    }
  } catch {
    // ignore JSON parse failures
  }

  return new DriveApiError({
    code,
    message,
    status: response.status,
    retryable: response.status >= 500 || response.status === 429,
  });
}
