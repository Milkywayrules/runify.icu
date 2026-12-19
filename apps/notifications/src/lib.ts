import type { ApiError, ErrorCode } from "@runify/validation";

const STATUS: Record<ErrorCode, number> = {
  bad_request: 400,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
  internal: 500,
};

export class AppError extends Error {
  readonly status: number;
  constructor(
    readonly code: ErrorCode,
    message: string,
    status?: number,
  ) {
    super(message);
    this.status = status ?? STATUS[code];
  }
  body(): ApiError {
    return { error: { code: this.code, message: this.message } };
  }
}

/** The session service could not be asked; the caller is not necessarily signed out. */
export const sessionUnavailable = () =>
  new AppError("internal", "Sign-in check is unavailable. Try again in a moment.", 503);

export type SessionResolver = (cookie: string) => Promise<{ userId: string } | null>;

/** Forwards only the Cookie header; no caching, so sign-out takes effect at once. */
export function httpSessionResolver(serverUrl: string): SessionResolver {
  return async (cookie) => {
    let response: Response;
    try {
      response = await fetch(`${serverUrl}/api/auth/get-session`, {
        headers: { cookie },
        signal: AbortSignal.timeout(3000),
      });
    } catch {
      throw sessionUnavailable();
    }
    if (!response.ok) throw sessionUnavailable();
    const data = (await response.json().catch(() => {
      throw sessionUnavailable();
    })) as { user?: { id?: string } } | null;
    return data?.user?.id ? { userId: data.user.id } : null;
  };
}
