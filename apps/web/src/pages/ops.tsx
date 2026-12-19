import Head from "next/head";
import { RequireRole } from "@/features/account";
import { OpsPage } from "@/features/ops";

export default function Page() {
  return (
    // biome-ignore lint/a11y/useValidAriaRole: a Runify role, not an ARIA role
    <RequireRole role="platform_super_admin">
      <Head>
        <title>Platform · runify.icu</title>
      </Head>
      <OpsPage />
    </RequireRole>
  );
}
