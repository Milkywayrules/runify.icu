import Head from "next/head";
import { RequireRole } from "@/features/account";
import { SuggestPage } from "@/features/race/suggestions";

export default function Suggest() {
  return (
    // biome-ignore lint/a11y/useValidAriaRole: a Runify role, not an ARIA role
    <RequireRole role="runner">
      <Head>
        <title>Suggest a race · runify.icu</title>
      </Head>
      <SuggestPage />
    </RequireRole>
  );
}
