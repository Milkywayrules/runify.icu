import { z } from "zod";

export const Uuid = z.uuid();
/** Calendar date without a time, e.g. 2027-04-18. */
export const CalendarDate = z.iso.date();

/** Empty form inputs arrive as ""; store them as null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);

export const HttpUrl = z
  .string()
  .trim()
  .max(2048)
  .pipe(
    z.url({ protocol: /^https?$/, hostname: z.regexes.domain, error: "Use a full http(s) link" }),
  );

export const LINK_KINDS = ["official", "registration", "social", "results", "other"] as const;
export const RaceLink = z.object({
  kind: z.enum(LINK_KINDS),
  label: z.string().trim().min(1).max(60),
  url: HttpUrl,
});
export type RaceLink = z.infer<typeof RaceLink>;

export const PageQuery = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export const ERROR_CODES = [
  "bad_request",
  "unauthenticated",
  "forbidden",
  "not_found",
  "conflict",
  "rate_limited",
  "internal",
] as const;
export const ApiError = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    /** Field path to message, for forms. */
    fields: z.record(z.string(), z.string()).optional(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;
export type ErrorCode = (typeof ERROR_CODES)[number];
