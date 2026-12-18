import { type Executor, eventEdition } from "@runify/db";
import { and, eq, ne, sql } from "drizzle-orm";

export function slugify(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug || "race";
}

/** Call inside the transaction that writes the slug; the lock stops two writers picking the same one. */
export async function uniqueSlug(tx: Executor, title: string, ownId?: string): Promise<string> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('runify.edition_slug'))`);
  const base = slugify(title);
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    const taken = await tx.$count(
      eventEdition,
      and(eq(eventEdition.slug, candidate), ownId ? ne(eventEdition.id, ownId) : undefined),
    );
    if (taken === 0) return candidate;
  }
}
