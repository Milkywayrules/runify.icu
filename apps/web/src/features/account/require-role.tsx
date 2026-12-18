import { Alert, Button, Center, Loader, Stack, Text, Title } from "@mantine/core";
import type { Role } from "@runify/validation";
import Link from "next/link";
import { useRouter } from "next/router";
import type { ReactNode } from "react";
import { useMe } from "./use-me";

/** Page gate for convenience only; the API enforces roles. Omit `role` for "signed in". */
export function RequireRole({ role, children }: { role?: Role; children: ReactNode }) {
  const router = useRouter();
  const { me, error, has } = useMe();

  if (error)
    return (
      <Alert color="red" title="Could not load your account">
        {error.message}
      </Alert>
    );
  if (me === undefined)
    return (
      <Center mih={240}>
        <Loader aria-label="Loading" />
      </Center>
    );
  if (me === null)
    return (
      <Stack align="flex-start" maw={480} mx="auto" py="xl">
        <Title order={1} size="h2">
          Sign in to see this page
        </Title>
        <Text c="dimmed">Your schedule and inbox are private to your account.</Text>
        <Button component={Link} href={{ pathname: "/sign-in", query: { next: router.asPath } }}>
          Sign in
        </Button>
      </Stack>
    );
  if (role && !has(role))
    return (
      <Alert color="red" title="Your account cannot open this page">
        Ask a platform admin for access.
      </Alert>
    );
  return children;
}
