import { type Database, eventEdition } from "@runify/db";
import {
  CatalogQuery,
  type EditionDetail,
  type EditionListItem,
  type Page,
} from "@runify/validation";
import dayjs from "dayjs";
import { and, asc, eq, ilike, isNotNull, or, sql } from "drizzle-orm";
import { Elysia } from "elysia";
import { z } from "zod";
import { todayInJakarta } from "../../../lib/dates";
import type { Deps } from "../../../lib/deps";
import { notFound } from "../../../lib/errors";
import { listEditions, publicDetail } from "./queries";
import { publicEdition } from "./shape";

/** A race with only an expected month counts as taking up that whole month. */
const expectedFrom = sql`(${eventEdition.expectedMonth} || '-01')::date`;
const expectedTo = sql`(${expectedFrom} + interval '1 month' - interval '1 day')::date`;
const firstDay = sql`coalesce(${eventEdition.startDate}, ${expectedFrom})`;
const lastDay = sql`coalesce(${eventEdition.endDate}, ${eventEdition.startDate}, ${expectedTo})`;
const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

export function catalogFilter(query: CatalogQuery, today = todayInJakarta()) {
  const like = query.q ? `%${escapeLike(query.q)}%` : null;
  const monthStart = (month: string) => `${month}-01`;
  return and(
    publicEdition,
    query.sport ? eq(eventEdition.sport, query.sport) : undefined,
    query.city ? sql`lower(${eventEdition.city}) = lower(${query.city})` : undefined,
    like
      ? or(
          ilike(eventEdition.title, like),
          ilike(eventEdition.city, like),
          ilike(eventEdition.organizerName, like),
        )
      : undefined,
    // Undated races stay unless the visitor asks for a date window.
    query.includePast ? undefined : or(sql`${lastDay} is null`, sql`${lastDay} >= ${today}`),
    query.from ? sql`${lastDay} >= ${monthStart(query.from)}` : undefined,
    query.to
      ? sql`${firstDay} < ${dayjs(monthStart(query.to)).add(1, "month").format("YYYY-MM-DD")}`
      : undefined,
  );
}

function browse(db: Database, query: CatalogQuery): Promise<Page<EditionListItem>> {
  const dateOrder = sql`coalesce(${eventEdition.startDate}, ${expectedTo}) asc nulls last`;
  return listEditions(db, {
    where: catalogFilter(query),
    order:
      query.sort === "title"
        ? [asc(eventEdition.title), asc(eventEdition.id)]
        : [dateOrder, asc(eventEdition.title), asc(eventEdition.id)],
    page: query.page,
    pageSize: query.pageSize,
    onlyPublicRows: true,
  });
}

export const browseApi = ({ db }: Deps) =>
  new Elysia({ prefix: "/catalog" })
    .get("/", ({ query }): Promise<Page<EditionListItem>> => browse(db, query), {
      query: CatalogQuery,
    })
    // Declared before :slug so "cities" is never read as a slug.
    .get("/cities", async (): Promise<string[]> => {
      const rows = await db
        .selectDistinct({ city: eventEdition.city })
        .from(eventEdition)
        .where(and(publicEdition, isNotNull(eventEdition.city)))
        .orderBy(asc(eventEdition.city));
      return rows.flatMap((r) => (r.city ? [r.city] : []));
    })
    .get(
      "/:slug",
      async ({ params }): Promise<EditionDetail> => {
        const [edition] = await db
          .select()
          .from(eventEdition)
          .where(and(eq(eventEdition.slug, params.slug), publicEdition));
        if (!edition) throw notFound("Race");
        return publicDetail(db, edition);
      },
      { params: z.object({ slug: z.string().max(200) }) },
    );
