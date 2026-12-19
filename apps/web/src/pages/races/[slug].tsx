import type { LayoutPage } from "@/components/layout";
import {
  type DetailProps,
  getDetailProps,
  RacePage,
  racePageLayout,
} from "@/features/race/catalog";

export const getServerSideProps = getDetailProps;

// A new race is a new page: nothing of the one before, such as an open map, stays behind.
const Page: LayoutPage<DetailProps> = (props) => <RacePage key={props.race.id} {...props} />;
Page.layout = racePageLayout;
export default Page;
