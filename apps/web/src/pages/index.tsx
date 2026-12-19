import Head from "next/head";
import { getHomeProps, HomePage, type HomeProps } from "@/features/race/schedule";

export const getServerSideProps = getHomeProps;

export default function Home(props: HomeProps) {
  return (
    <>
      <Head>
        <title>runify.icu: all your races in one place</title>
        <meta
          name="description"
          content="Find running and triathlon races, save yours, and hear when a date changes or registration is about to close."
        />
      </Head>
      <HomePage {...props} />
    </>
  );
}
