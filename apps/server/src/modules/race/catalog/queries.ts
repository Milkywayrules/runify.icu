import { categoryRow, type Executor, eventEdition } from "@runify/db";
import type { EditionDetail, EditionListItem, Page } from "@runify/validation";
import { and, asc, eq, inArray, isNull, type SQL } from "drizzle-orm";
import { notFound } from "../../../lib/errors";
import { type EditionRecord, publicRow, type RowRecord, toDetail } from "./shape";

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

export async function detailOf(db: Executor, edition: EditionRecord): Promise<EditionDetail> {
  return toDetail(edition, await liveRows(db, edition.id));
}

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
    };
  });
  return { items, page: o.page, pageSize: o.pageSize, total };
}
