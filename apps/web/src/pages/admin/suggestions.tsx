import Head from "next/head";
import { RequireRole } from "@/features/account";
import { SuggestionQueuePage } from "@/features/race/suggestions/admin";

export default function Page() {
  return (
    // biome-ignore lint/a11y/useValidAriaRole: a Runify role, not an ARIA role
    <RequireRole role="race_admin">
      <Head>
        <title>Review suggestions · runify.icu</title>
      </Head>
      <SuggestionQueuePage />
    </RequireRole>
  );
}
