import type { ApiError, ErrorCode } from "@runify/validation";

const STATUS = {
  bad_request: 400,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
  internal: 500,
} as const satisfies Record<ErrorCode, number>;

/** Throw anywhere in a handler; app.ts turns it into the shared ApiError body. */
export class AppError extends Error {
  readonly status: number;
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.status = STATUS[code];
  }
  body(): ApiError {
    return { error: { code: this.code, message: this.message, fields: this.fields } };
  }
}

export const notFound = (what: string) => new AppError("not_found", `${what} not found`);

/** Throws a 400 when any cross-field rule failed. */
export function assertNoProblems(problems: Record<string, string>) {
  if (Object.keys(problems).length > 0)
    throw new AppError("bad_request", "Check the highlighted fields", problems);
}
