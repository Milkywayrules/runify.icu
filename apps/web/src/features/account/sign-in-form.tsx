import {
  Alert,
  Anchor,
  Button,
  Divider,
  PasswordInput,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { authClient, safeNext } from "./auth-client";
import { meKey } from "./use-me";

export function SignInForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const next = safeNext(router.query.next);
  const form = useForm({ initialValues: { email: "", password: "" } });
  const [pending, setPending] = useState<"link" | "password" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function sendLink() {
    const email = form.values.email.trim();
    if (!/^\S+@\S+$/.test(email)) return form.setFieldError("email", "Enter your email address");
    setPending("link");
    setProblem(null);
    const { error } = await authClient.signIn.magicLink({ email, callbackURL: next });
    setPending(null);
    if (error) setProblem(error.message ?? "Could not send the link. Try again.");
    else setSentTo(email);
  }

  async function withPassword(values: typeof form.values) {
    setPending("password");
    setProblem(null);
    const { error } = await authClient.signIn.email({
      ...values,
      email: values.email.trim(),
      callbackURL: next,
    });
    if (error) {
      setPending(null);
      setProblem(
        error.status === 403
          ? "Confirm your email first. We just sent you a new link."
          : (error.message ?? "Could not sign in. Try again."),
      );
      return;
    }
    await queryClient.invalidateQueries({ queryKey: meKey });
    await router.push(next);
  }

  if (sentTo)
    return (
      <Alert title="Check your email">
        If {sentTo} can sign in, a link is on its way. It works once, for 10 minutes.
      </Alert>
    );

  return (
    <form onSubmit={form.onSubmit(withPassword)} noValidate>
      <Stack>
        {problem && (
          <Alert color="red" role="alert">
            {problem}
          </Alert>
        )}
        <TextInput
          label="Email"
          type="email"
          autoComplete="email"
          required
          {...form.getInputProps("email")}
        />
        <Button onClick={sendLink} loading={pending === "link"}>
          Email me a sign-in link
        </Button>
        <Divider label="or use your password" />
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          {...form.getInputProps("password")}
        />
        <Button type="submit" variant="default" loading={pending === "password"}>
          Sign in with password
        </Button>
        <Text size="sm">
          <Anchor component={Link} href="/forgot-password">
            Forgot password
          </Anchor>
          {" · "}
          <Anchor component={Link} href={{ pathname: "/sign-up", query: { next } }}>
            Create an account
          </Anchor>
        </Text>
      </Stack>
    </form>
  );
}
