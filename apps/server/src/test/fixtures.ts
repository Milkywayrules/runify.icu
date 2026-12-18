import { eventOutbox } from "@runify/db";
import type { DomainEvent } from "@runify/events";
import type { EditionDetail } from "@runify/validation";
import { asc } from "drizzle-orm";
import type { Harness } from "./harness";

export const officialLink = {
  kind: "official",
  label: "Official site",
  url: "https://example.com/race",
} as const;

export async function people(h: Harness) {
  return {
    admin: await h.signIn("admin@example.com", ["race_admin", "runner"]),
    runner: await h.signIn("runner@example.com"),
  };
}

const admin = (path: string) => `/api/race/admin${path}`;

/** Creates an edition with rows through the real admin API and publishes everything. */
export async function publishedEdition(
  h: Harness,
  cookie: string,
  edition: Record<string, unknown> = {},
  rows: Record<string, unknown>[] = [{ name: "10K", distanceMeters: 10_000 }],
): Promise<EditionDetail> {
  const created = await h.call<EditionDetail>("POST", admin("/editions"), {
    cookie,
    body: {
      title: "Test Fun Run",
      sport: "running",
      startDate: "2099-05-02",
      links: [officialLink],
      ...edition,
    },
  });
  if (created.status !== 200) throw new Error(`create edition: ${JSON.stringify(created.body)}`);
  const id = created.body.id;
  let detail = created.body;
  for (const row of rows) {
    const made = await h.call<EditionDetail>("POST", admin(`/editions/${id}/rows`), {
      cookie,
      body: row,
    });
    detail = made.body;
  }
  const publish = { body: { publishStatus: "published" }, cookie };
  for (const row of detail.rows)
    await h.call("PUT", admin(`/rows/${row.id}/publish-status`), publish);
  return (await h.call<EditionDetail>("PUT", admin(`/editions/${id}/publish-status`), publish))
    .body;
}

export const adminPath = admin;

/** Everything recorded in the outbox so far, oldest first. */
export async function recorded(h: Harness): Promise<DomainEvent[]> {
  const rows = await h.db.select().from(eventOutbox).orderBy(asc(eventOutbox.id));
  return rows.map((r) => r.envelope as DomainEvent);
}

export const changesOf = (event: DomainEvent | undefined) =>
  event && "changes" in event.payload ? event.payload.changes : [];
