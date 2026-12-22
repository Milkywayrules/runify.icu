import type { SignInOptions } from "@runify/validation";
import type { GetServerSideProps } from "next";
import { serverApi, unwrap } from "@/lib/api";

/** Email always works, so a server that does not answer only hides the rest. */
export const getSignInProps: GetServerSideProps<SignInOptions> = async () => ({
  props: await unwrap(serverApi().account["sign-in-options"].get()).catch(() => ({
    google: false,
  })),
});
