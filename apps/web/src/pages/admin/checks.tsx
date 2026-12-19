import Head from "next/head";
import { RequireRole } from "@/features/account";
import { ChecksPage } from "@/features/race/trust";

export default function Page() {
  return (
    // biome-ignore lint/a11y/useValidAriaRole: a Runify role, not an ARIA role
    <RequireRole role="race_admin">
      <Head>
        <title>To check · runify.icu</title>
      </Head>
      <ChecksPage />
    </RequireRole>
  );
}
