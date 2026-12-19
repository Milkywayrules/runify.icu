import { NarrowPage } from "@/components/narrow-page";
import { ForgotPasswordForm } from "@/features/account";

export default function ForgotPasswordPage() {
  return (
    <NarrowPage title="Reset your password">
      <ForgotPasswordForm />
    </NarrowPage>
  );
}
