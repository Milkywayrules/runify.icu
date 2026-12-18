import type { GetServerSideProps } from "next";
import { NarrowPage } from "@/components/narrow-page";
import { ResetPasswordForm } from "@/features/account";

export const getServerSideProps: GetServerSideProps<{ token: string | null }> = async ({
  query,
}) => ({
  props: { token: typeof query.token === "string" && !query.error ? query.token : null },
});
export default function ResetPasswordPage({ token }: { token: string | null }) {
  return (
    <NarrowPage title="Choose a new password">
      <ResetPasswordForm token={token} />
    </NarrowPage>
  );
}
