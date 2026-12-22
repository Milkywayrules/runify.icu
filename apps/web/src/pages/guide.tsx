import Head from "next/head";
import { GuidePage } from "@/features/guide";

export default function Guide() {
  return (
    <>
      <Head>
        <title>How runify works · runify.icu</title>
        <meta
          name="description"
          content="Find a race, hear about changes, keep your race papers and remember your finish."
        />
      </Head>
      <GuidePage />
    </>
  );
}
