import type { ZodError } from "zod";

/** First message per field path, in words a person can act on. */
export function fieldErrors(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key in out) continue;
    if (issue.code === "too_small" && issue.origin === "string")
      out[key] = issue.minimum === 1 ? "Required" : `Use at least ${issue.minimum} characters`;
    else if (issue.code === "too_big" && issue.origin === "string")
      out[key] = `Use at most ${issue.maximum} characters`;
    else if (issue.code === "too_small") out[key] = `Must be at least ${issue.minimum}`;
    else if (issue.code === "too_big") out[key] = `Must be at most ${issue.maximum}`;
    else if (issue.code === "invalid_type") out[key] = "Enter a valid value";
    else out[key] = issue.message;
  }
  return out;
}

/** Renames contract field paths to the form's own field names. */
export function renameFields(
  errors: Record<string, string>,
  names: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [path, message] of Object.entries(errors))
    out[
      path.replace(
        /(^|\.)([A-Za-z]+)$/,
        (_, dot: string, last: string) => dot + (names[last] ?? last),
      )
    ] = message;
  return out;
}

/** The fields whose value differs from the baseline; compares by content. */
export function changedFields<T extends object>(next: T, base: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key in next)
    if (JSON.stringify(next[key]) !== JSON.stringify(base[key])) out[key] = next[key];
  return out;
}
