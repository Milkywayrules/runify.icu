import { BrowsePage, type BrowseProps, getBrowseProps } from "@/features/race/catalog";

export const getServerSideProps = getBrowseProps;

export default function Races(props: BrowseProps) {
  return <BrowsePage {...props} />;
}
