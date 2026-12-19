import type { SignInOptions } from "@runify/validation";
import { NarrowPage } from "@/components/narrow-page";
import { GoogleButton, getSignInProps, SignUpForm } from "@/features/account";

export const getServerSideProps = getSignInProps;

export default function SignUpPage({ google }: SignInOptions) {
  return (
    <NarrowPage title="Create an account">
      {google && <GoogleButton />}
      <SignUpForm />
    </NarrowPage>
  );
}
