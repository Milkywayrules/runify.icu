import type { GetServerSideProps } from "next";
import { RequestError, serverApi, unwrap } from "@/lib/api";
import type { BrowseProps } from "./browse-page";
import type { DetailProps } from "./race-page/race-page";
import { parseCatalogQuery } from "./search";

/** The first paint comes with data; if the API is down the page still renders and the client retries. */
export const getBrowseProps: GetServerSideProps<BrowseProps> = async (context) => {
  const initialQuery = parseCatalogQuery(context.query);
  const api = serverApi();
  const [list, cities] = await Promise.allSettled([
    unwrap(api.race.catalog.get({ query: initialQuery })),
    unwrap(api.race.catalog.cities.get()),
  ]);
  return {
    props: {
      initialQuery,
      initial: list.status === "fulfilled" ? list.value : null,
      initialCities: cities.status === "fulfilled" ? cities.value : null,
    },
  };
};

export const getDetailProps: GetServerSideProps<DetailProps, { slug: string }> = async (
  context,
) => {
  const slug = context.params?.slug;
  if (!slug) return { notFound: true };
  try {
    const race = await unwrap(serverApi().race.catalog({ slug }).get());
    const host = context.req.headers.host ?? "localhost:3100";
    const origin = process.env.PUBLIC_URL ?? `https://${host}`;
    return { props: { race, canonical: `${origin.replace(/\/$/, "")}/races/${race.slug}` } };
  } catch (error) {
    if (error instanceof RequestError && error.code === "not_found") return { notFound: true };
    throw error;
  }
};
