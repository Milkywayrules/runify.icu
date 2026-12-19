import Head from "next/head";
import { RequireRole } from "@/features/account";
import { MedalWall } from "@/features/race/schedule";

export default function Medals() {
  return (
    // biome-ignore lint/a11y/useValidAriaRole: a Runify role, not an ARIA role
    <RequireRole role="runner">
      <Head>
        <title>Medal wall · runify.icu</title>
      </Head>
      <MedalWall />
    </RequireRole>
  );
}
