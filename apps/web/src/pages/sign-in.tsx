import type { SignInOptions } from "@runify/validation";
import { NarrowPage } from "@/components/narrow-page";
import { GoogleButton, getSignInProps, SignInForm } from "@/features/account";

export const getServerSideProps = getSignInProps;

export default function SignInPage({ google }: SignInOptions) {
  return (
    <NarrowPage title="Sign in">
      {google && <GoogleButton />}
      <SignInForm />
    </NarrowPage>
  );
}
