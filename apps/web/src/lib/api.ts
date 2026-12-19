import { treaty } from "@elysiajs/eden";
import type { App as NotificationsApp } from "@runify/notifications";
import type { App as ServerApp } from "@runify/server";
import { ApiError } from "@runify/validation";
import type { GetServerSidePropsContext } from "next";

const origin = typeof window === "undefined" ? "http://127.0.0.1:3100" : window.location.origin;
/** Dates stay strings: the contracts use ISO dates, and Eden would turn them into Date objects. */
const options = { parseDate: false } as const;

/** Browser clients, same origin. `api` covers /api, `notifyApi` covers /notify/api. */
export const api = treaty<ServerApp>(origin, options).api;
export const notifyApi = treaty<NotificationsApp>(origin, options).notify.api;

/** For getServerSideProps: talks to the server directly, as the visitor when a cookie is present. */
export function serverApi(context?: Pick<GetServerSidePropsContext, "req">) {
  const cookie = context?.req.headers.cookie;
  return treaty<ServerApp>(process.env.SERVER_INTERNAL_URL ?? "http://127.0.0.1:3101", {
    ...options,
    headers: cookie ? { cookie } : {},
  }).api;
}

export class RequestError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

interface EdenResult<T> {
  data: T;
  error: { status: unknown; value: unknown } | null;
}
/** Unwraps an Eden call for TanStack Query: returns data or throws a RequestError with field messages. */
export async function unwrap<T>(call: Promise<EdenResult<T>>): Promise<NonNullable<T>> {
  const { data, error } = await call;
  if (!error) return data as NonNullable<T>;
  const parsed = ApiError.safeParse(error.value);
  if (parsed.success) {
    const { message, code, fields } = parsed.data.error;
    throw new RequestError(message, code, fields);
  }
  throw new RequestError("Could not reach runify.icu. Try again in a moment.", "network");
}
