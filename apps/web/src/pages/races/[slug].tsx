import { type DetailProps, getDetailProps, RaceDetail } from "@/features/race/catalog";

export const getServerSideProps = getDetailProps;

export default function RacePage(props: DetailProps) {
  return <RaceDetail {...props} />;
}
