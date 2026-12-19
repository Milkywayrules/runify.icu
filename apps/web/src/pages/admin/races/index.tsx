import Head from "next/head";
import { RequireRole } from "@/features/account";
import { EditionListPage } from "@/features/race/admin";

export default function Page() {
  return (
    // biome-ignore lint/a11y/useValidAriaRole: a Runify role, not an ARIA role
    <RequireRole role="race_admin">
      <Head>
        <title>Manage races · runify.icu</title>
      </Head>
      <EditionListPage />
    </RequireRole>
  );
}
