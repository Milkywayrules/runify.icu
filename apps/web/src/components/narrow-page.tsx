import { Stack, Title } from "@mantine/core";
import Head from "next/head";
import type { ReactNode } from "react";

/** Single-column page for sign-in and other short forms. */
export function NarrowPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack maw={400} mx="auto" py="xl" gap="lg">
      <Head>
        <title>{`${title} · runify.icu`}</title>
      </Head>
      <Title order={1} size="h2">
        {title}
      </Title>
      {children}
    </Stack>
  );
}
