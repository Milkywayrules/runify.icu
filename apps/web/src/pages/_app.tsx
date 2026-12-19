import "@fontsource-variable/figtree";
import "@fontsource-variable/outfit";
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/notifications/styles.css";
import "@/styles/globals.css";
import { MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { QueryClientProvider } from "@tanstack/react-query";
import type { AppProps } from "next/app";
import Head from "next/head";
import { useState } from "react";
import { Layout, type LayoutPage } from "@/components/layout";
import { createQueryClient } from "@/lib/query-client";
import { theme } from "@/lib/theme";

export default function App({ Component, pageProps }: AppProps & { Component: LayoutPage }) {
  const [queryClient] = useState(createQueryClient);
  return (
    <>
      <Head>
        <title>runify.icu</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>
      <MantineProvider theme={theme} defaultColorScheme="auto">
        <QueryClientProvider client={queryClient}>
          <ModalsProvider>
            <Notifications position="top-right" />
            <Layout {...Component.layout?.(pageProps)}>
              <Component {...pageProps} />
            </Layout>
          </ModalsProvider>
        </QueryClientProvider>
      </MantineProvider>
    </>
  );
}
