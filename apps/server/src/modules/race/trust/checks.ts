import { type Database, eventEdition, raceReport } from "@runify/db";
import type { CheckItem, Page, PageQuery } from "@runify/validation";
import { and, asc, ne, sql } from "drizzle-orm";
import type { z } from "zod";
import { todayInJakarta } from "../../../lib/dates";
import { expectedTo, lastDay, publicEdition } from "../catalog/public";

const openReports = sql<number>`(
  select count(*)::int from ${raceReport}
  where ${raceReport.editionId} = ${sql.raw('"event_edition"."id"')} and ${raceReport.status} = 'open')`;

/** Listed races still ahead, the longest unchecked first. */
export async function checkList(
  db: Database,
  query: z.output<typeof PageQuery>,
): Promise<Page<CheckItem>> {
  const where = and(
    publicEdition,
    ne(eventEdition.eventStatus, "cancelled"),
    sql`(${lastDay} is null or ${lastDay} >= ${todayInJakarta()})`,
  );
  const [rows, total] = await Promise.all([
    db
      .select({
        id: eventEdition.id,
        slug: eventEdition.slug,
        title: eventEdition.title,
        startDate: eventEdition.startDate,
        expectedMonth: eventEdition.expectedMonth,
        checkedAt: eventEdition.checkedAt,
        openReports,
      })
      .from(eventEdition)
      .where(where)
      .orderBy(
        sql`${eventEdition.checkedAt} asc nulls first`,
        sql`coalesce(${eventEdition.startDate}, ${expectedTo}) asc nulls last`,
        asc(eventEdition.id),
      )
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.$count(eventEdition, where),
  ]);
  return {
    items: rows.map((r) => ({ ...r, checkedAt: r.checkedAt?.toISOString() ?? null })),
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}
