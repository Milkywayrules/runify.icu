import { categoryRow, type Executor, eventEdition, raceNotice } from "@runify/db";
import type { EditionDetail, EditionListItem, Page } from "@runify/validation";
import { and, asc, desc, eq, inArray, isNull, type SQL } from "drizzle-orm";
import { notFound } from "../../../lib/errors";
import { photosOf, pictureOf } from "../files/public";
import { saveCounts } from "../schedule/public";
import { type EditionRecord, publicRow, type RowRecord, toCategoryRow, toEdition } from "./shape";

const rowOrder = [asc(categoryRow.createdAt), asc(categoryRow.id)];

/** Rows of one edition that have not been soft-deleted; `onlyPublic` is what visitors may see. */
export function liveRows(
  db: Executor,
  editionId: string,
  onlyPublic = false,
): Promise<RowRecord[]> {
  return db
    .select()
    .from(categoryRow)
    .where(
      and(
        eq(categoryRow.editionId, editionId),
        isNull(categoryRow.deletedAt),
        onlyPublic ? publicRow : undefined,
      ),
    )
    .orderBy(...rowOrder);
}

async function loadDetail(
  db: Executor,
  edition: EditionRecord,
  forAdmin: boolean,
): Promise<EditionDetail> {
  const { id } = edition;
  // One after the other: `db` is often an open transaction, which is a single connection.
  const rows = await liveRows(db, id, !forAdmin);
  const photos = await photosOf(db, [id]);
  const saves = await saveCounts(db, [id]);
  const notices = await db
    .select()
    .from(raceNotice)
    .where(and(eq(raceNotice.editionId, id), isNull(raceNotice.deletedAt)))
    .orderBy(desc(raceNotice.createdAt), desc(raceNotice.id))
    .limit(50);
  const shownRows = new Set(rows.map((r) => r.id));
  return {
    ...toEdition(edition, forAdmin),
    // A hidden category must not show through its price.
    phases: edition.phases.map((p) => ({
      ...p,
      prices: p.prices.filter((price) => shownRows.has(price.categoryRowId)),
    })),
    rows: rows.map(toCategoryRow),
    photos: photos.get(id) ?? [],
    saves: saves.get(id) ?? 0,
    notices: notices.map((n) => ({
      id: n.id,
      text: n.text,
      postedAt: n.createdAt.toISOString(),
    })),
  };
}

/** What a race admin sees: every live row and the source link. */
export const detailOf = (db: Executor, edition: EditionRecord) => loadDetail(db, edition, true);
export const publicDetail = (db: Executor, edition: EditionRecord) =>
  loadDetail(db, edition, false);

export async function adminDetail(db: Executor, id: string): Promise<EditionDetail> {
  const [edition] = await db
    .select()
    .from(eventEdition)
    .where(and(eq(eventEdition.id, id), isNull(eventEdition.deletedAt)));
  if (!edition) throw notFound("Edition");
  return detailOf(db, edition);
}

interface ListOptions {
  where: SQL | undefined;
  order: SQL[];
  page: number;
  pageSize: number;
  onlyPublicRows: boolean;
}

export async function listEditions(db: Executor, o: ListOptions): Promise<Page<EditionListItem>> {
  const [editions, total] = await Promise.all([
    db
      .select()
      .from(eventEdition)
      .where(o.where)
      .orderBy(...o.order)
      .limit(o.pageSize)
      .offset((o.page - 1) * o.pageSize),
    db.$count(eventEdition, o.where),
  ]);
  const rows =
    editions.length === 0
      ? []
      : await db
          .select()
          .from(categoryRow)
          .where(
            and(
              inArray(
                categoryRow.editionId,
                editions.map((e) => e.id),
              ),
              isNull(categoryRow.deletedAt),
              o.onlyPublicRows ? publicRow : undefined,
            ),
          )
          .orderBy(...rowOrder);

  const ids = editions.map((e) => e.id);
  const [photos, saves] = await Promise.all([photosOf(db, ids), saveCounts(db, ids)]);

  const items = editions.map((e): EditionListItem => {
    const own = rows.filter((r) => r.editionId === e.id);
    const priced = own
      .map((r) => ({ price: r.feeMin ?? r.feeMax, currency: r.currency }))
      .filter((r): r is { price: number; currency: string } => r.price !== null)
      .sort((a, b) => a.price - b.price)[0];
    return {
      id: e.id,
      slug: e.slug,
      title: e.title,
      sport: e.sport,
      startDate: e.startDate,
      endDate: e.endDate,
      expectedMonth: e.expectedMonth,
      banner: e.banner,
      racePackStartsOn: e.racePackStartsOn,
      racePackEndsOn: e.racePackEndsOn,
      city: e.city,
      province: e.province,
      country: e.country,
      registrationOpensOn: e.registrationOpensOn,
      registrationClosesOn: e.registrationClosesOn,
      eventStatus: e.eventStatus,
      publishStatus: e.publishStatus,
      rowNames: own.map((r) => r.name),
      feeFrom: priced?.price ?? null,
      currency: priced?.currency ?? null,
      phases: e.phases.map(({ id, name, opensOn, closesOn }) => ({ id, name, opensOn, closesOn })),
      picture: pictureOf(photos.get(e.id)),
      saves: saves.get(e.id) ?? 0,
    };
  });
  return { items, page: o.page, pageSize: o.pageSize, total };
}
