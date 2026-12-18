import { Alert, Button, PasswordInput, Stack, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useRouter } from "next/router";
import { useState } from "react";
import { authClient, safeNext } from "./auth-client";

export function SignUpForm() {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm({
    initialValues: { name: "", email: "", password: "" },
    validate: {
      name: (v) => (v.trim() ? null : "Enter your name"),
      email: (v) => (/^\S+@\S+$/.test(v.trim()) ? null : "Enter your email address"),
      password: (v) => (v.length >= 10 ? null : "Use at least 10 characters"),
    },
  });

  async function submit(values: typeof form.values) {
    setProblem(null);
    const email = values.email.trim();
    const { error } = await authClient.signUp.email({
      ...values,
      email,
      callbackURL: safeNext(router.query.next),
    });
    if (error) setProblem(error.message ?? "Could not create the account. Try again.");
    else setSentTo(email);
  }

  if (sentTo)
    return (
      <Alert title="Confirm your email">
        We sent a link to {sentTo}. Open it to finish. Already have an account? Sign in instead.
      </Alert>
    );

  return (
    <form onSubmit={form.onSubmit(submit)} noValidate>
      <Stack>
        {problem && (
          <Alert color="red" role="alert">
            {problem}
          </Alert>
        )}
        <TextInput label="Name" autoComplete="name" required {...form.getInputProps("name")} />
        <TextInput
          label="Email"
          type="email"
          autoComplete="email"
          required
          {...form.getInputProps("email")}
        />
        <PasswordInput
          label="Password"
          description="At least 10 characters"
          autoComplete="new-password"
          required
          {...form.getInputProps("password")}
        />
        <Button type="submit" loading={form.submitting}>
          Create account
        </Button>
      </Stack>
    </form>
  );
}
