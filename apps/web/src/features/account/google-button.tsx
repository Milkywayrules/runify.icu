import { Alert, Button, Divider } from "@mantine/core";
import { useRouter } from "next/router";
import { useState } from "react";
import { authClient, safeNext } from "./auth-client";

const PROBLEMS: Record<string, string> = {
  SIGNUPS_PAUSED: "New sign-ups are paused for now.",
  access_denied: "Signing in with Google was cancelled.",
  account_not_linked:
    "This address already has an account that was never confirmed. Use the email link below once; after that Google works too.",
};

/** Signs in or makes an account, whichever fits. Comes back to this page when it fails. */
export function GoogleButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const code = router.query.error;
  const problem =
    failed || typeof code === "string"
      ? (PROBLEMS[String(code)] ?? "Google could not sign you in. Try again, or use your email.")
      : null;

  async function start() {
    setPending(true);
    setFailed(false);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: safeNext(router.query.next),
      errorCallbackURL: "/sign-in",
    });
    if (!error) return; // The browser is on its way to Google.
    setPending(false);
    setFailed(true);
  }

  return (
    <>
      {problem && (
        <Alert color="red" role="alert">
          {problem}
        </Alert>
      )}
      <Button variant="default" leftSection={<GoogleMark />} onClick={start} loading={pending}>
        Continue with Google
      </Button>
      <Divider label="or use your email" />
    </>
  );
}

const GoogleMark = () => (
  <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);
