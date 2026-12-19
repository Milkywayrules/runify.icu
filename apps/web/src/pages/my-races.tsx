import Head from "next/head";
import { RequireRole } from "@/features/account";
import { SeasonPage } from "@/features/race/schedule";

export default function MyRaces() {
  return (
    // biome-ignore lint/a11y/useValidAriaRole: a Runify role, not an ARIA role
    <RequireRole role="runner">
      <Head>
        <title>My season · runify.icu</title>
      </Head>
      <SeasonPage />
    </RequireRole>
  );
}
