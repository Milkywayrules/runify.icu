import { Alert, Anchor, Button, PasswordInput, Stack, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";
import Link from "next/link";
import { useState } from "react";
import { authClient } from "./auth-client";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const form = useForm({
    initialValues: { email: "" },
    validate: { email: (v) => (/^\S+@\S+$/.test(v.trim()) ? null : "Enter your email address") },
  });
  if (sent)
    return (
      <Alert title="Check your email">
        If that address has an account, a reset link is on its way.
      </Alert>
    );
  return (
    <form
      noValidate
      onSubmit={form.onSubmit(async ({ email }) => {
        const { error } = await authClient.requestPasswordReset({
          email: email.trim(),
          redirectTo: "/reset-password",
        });
        if (error) setProblem(error.message ?? "Could not send the link. Try again.");
        else setSent(true);
      })}
    >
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
        <Button type="submit" loading={form.submitting}>
          Email me a reset link
        </Button>
      </Stack>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string | null }) {
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const form = useForm({
    initialValues: { password: "" },
    validate: { password: (v) => (v.length >= 10 ? null : "Use at least 10 characters") },
  });
  if (!token)
    return (
      <Alert color="red" title="This link no longer works">
        <Anchor component={Link} href="/forgot-password">
          Ask for a new one
        </Anchor>
      </Alert>
    );
  if (done)
    return (
      <Alert title="Password changed">
        <Anchor component={Link} href="/sign-in">
          Sign in
        </Anchor>
      </Alert>
    );
  return (
    <form
      noValidate
      onSubmit={form.onSubmit(async ({ password }) => {
        const { error } = await authClient.resetPassword({ newPassword: password, token });
        if (error)
          setProblem(error.message ?? "Could not change the password. Ask for a new link.");
        else setDone(true);
      })}
    >
      <Stack>
        {problem && (
          <Alert color="red" role="alert">
            {problem}
          </Alert>
        )}
        <PasswordInput
          label="New password"
          description="At least 10 characters"
          autoComplete="new-password"
          required
          {...form.getInputProps("password")}
        />
        <Button type="submit" loading={form.submitting}>
          Change password
        </Button>
      </Stack>
    </form>
  );
}
