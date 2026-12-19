import Head from "next/head";
import { RequireRole } from "@/features/account";
import { EditionEditPage } from "@/features/race/admin";
import { NoticeManager, StillCorrectButton } from "@/features/race/trust";

export default function Page() {
  return (
    // biome-ignore lint/a11y/useValidAriaRole: a Runify role, not an ARIA role
    <RequireRole role="race_admin">
      <Head>
        <title>Edit race · runify.icu</title>
      </Head>
      <EditionEditPage
        upkeep={(edition) => (
          <>
            {edition.publishStatus === "published" && <StillCorrectButton edition={edition} />}
            <NoticeManager edition={edition} />
          </>
        )}
      />
    </RequireRole>
  );
}
