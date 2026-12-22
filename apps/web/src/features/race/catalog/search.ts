import { CatalogQuery } from "@runify/validation";

export const PAGE_SIZE = 20;
export const catalogKey = ["catalog"] as const;

type RawQuery = Record<string, string | string[] | undefined>;

/** Reads filters from a URL query. Invalid values fall back to their defaults instead of failing the page. */
export function parseCatalogQuery(raw: RawQuery): CatalogQuery {
  const given = Object.fromEntries(
    Object.entries(raw).flatMap(([key, value]) => {
      const text = Array.isArray(value) ? value[0] : value;
      return text ? [[key, text]] : [];
    }),
  );
  const parsed = CatalogQuery.safeParse({ ...given, pageSize: PAGE_SIZE });
  if (parsed.success) return parsed.data;
  const invalid = new Set(parsed.error.issues.map((issue) => String(issue.path[0])));
  return CatalogQuery.parse({
    ...Object.fromEntries(Object.entries(given).filter(([key]) => !invalid.has(key))),
    pageSize: PAGE_SIZE,
  });
}

/** Only values that differ from the defaults, so URLs stay short and shareable. */
export function toUrlQuery(query: CatalogQuery): Record<string, string> {
  const out: Record<string, string> = {};
  if (query.q) out.q = query.q;
  if (query.sport) out.sport = query.sport;
  if (query.city) out.city = query.city;
  if (query.from) out.from = query.from;
  if (query.to) out.to = query.to;
  if (query.includePast) out.includePast = "true";
  if (query.sort !== "date") out.sort = query.sort;
  if (query.page > 1) out.page = String(query.page);
  return out;
}

/** Everything except the search text. */
export const NO_FILTERS = {
  sport: undefined,
  city: undefined,
  from: undefined,
  to: undefined,
  includePast: false,
  sort: "date",
} as const satisfies Partial<CatalogQuery>;

/** How many filters are on; the search text has its own field. */
export const countFilters = ({ q, page, ...filters }: CatalogQuery) =>
  Object.keys(toUrlQuery({ ...filters, page: 1 })).length;
