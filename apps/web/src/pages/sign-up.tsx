import { NarrowPage } from "@/components/narrow-page";
import { SignUpForm } from "@/features/account";

export default function SignUpPage() {
  return (
    <NarrowPage title="Create an account">
      <SignUpForm />
    </NarrowPage>
  );
}
