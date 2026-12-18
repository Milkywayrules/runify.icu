import Head from "next/head";
import { RequireRole } from "@/features/account";
import { InboxPage } from "@/features/inbox";

export default function Inbox() {
  return (
    <RequireRole>
      <Head>
        <title>Inbox · runify.icu</title>
      </Head>
      <InboxPage />
    </RequireRole>
  );
}
