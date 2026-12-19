import { NarrowPage } from "@/components/narrow-page";
import { SignInForm } from "@/features/account";

export default function SignInPage() {
  return (
    <NarrowPage title="Sign in">
      <SignInForm />
    </NarrowPage>
  );
}
