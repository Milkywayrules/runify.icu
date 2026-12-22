import type { EditionListItem } from "@runify/validation";
import type { GetServerSideProps } from "next";
import { serverApi, unwrap } from "@/lib/api";

export interface HomeProps {
  /** The next races in the catalog, for visitors and for runners without races. */
  races: EditionListItem[];
  signedIn: boolean;
}

export const getHomeProps: GetServerSideProps<HomeProps> = async (context) => {
  const api = serverApi(context);
  const [list, me] = await Promise.allSettled([
    unwrap(
      api.race.catalog.get({ query: { page: 1, pageSize: 12, includePast: false, sort: "date" } }),
    ),
    unwrap(api.account.me.get()),
  ]);
  const races = list.status === "fulfilled" ? list.value.items : [];
  return {
    props: {
      races: races.filter((race) => race.eventStatus === "scheduled").slice(0, 6),
      signedIn: me.status === "fulfilled",
    },
  };
};
