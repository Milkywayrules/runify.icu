import {
  Anchor,
  AppShell,
  Burger,
  Button,
  Container,
  Drawer,
  Group,
  Menu,
  Stack,
  Text,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import type { Role } from "@runify/validation";
import { IconChevronDown } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/router";
import { type ReactNode, useEffect } from "react";
import { authClient, useMe } from "@/features/account";
import { InboxBell } from "@/features/inbox";

const NAV: { href: string; label: string; role?: Role }[] = [
  { href: "/races", label: "Races" },
  { href: "/my-races", label: "My season", role: "runner" },
  { href: "/suggest", label: "Suggest a race", role: "runner" },
  { href: "/admin/races", label: "Manage races", role: "race_admin" },
  { href: "/admin/suggestions", label: "Review suggestions", role: "race_admin" },
  { href: "/ops", label: "Platform", role: "platform_super_admin" },
];

export function Layout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { me, has } = useMe();
  const [open, drawer] = useDisclosure(false);
  const links = NAV.filter((item) => !item.role || has(item.role));

  // biome-ignore lint/correctness/useExhaustiveDependencies: close whenever the route changes
  useEffect(() => drawer.close(), [router.asPath]);

  async function signOut() {
    await authClient.signOut();
    queryClient.clear();
    await router.push("/races");
  }

  const navLink = (item: (typeof NAV)[number]) => {
    const current = router.asPath.split("?")[0]?.startsWith(item.href);
    return (
      <Anchor
        key={item.href}
        component={Link}
        href={item.href}
        c={current ? undefined : "var(--mantine-color-text)"}
        fw={current ? 700 : 500}
        size="sm"
        aria-current={current ? "page" : undefined}
      >
        {item.label}
      </Anchor>
    );
  };

  return (
    <AppShell header={{ height: 60 }} padding={0}>
      <AppShell.Header>
        <Container size="lg" h="100%">
          <Group h="100%" justify="space-between" wrap="nowrap">
            <Group gap="lg" wrap="nowrap">
              <Burger
                opened={open}
                onClick={drawer.toggle}
                hiddenFrom="md"
                size="sm"
                aria-label="Menu"
              />
              <Anchor
                component={Link}
                href="/races"
                underline="never"
                c="var(--mantine-color-text)"
              >
                <Text fw={800} fz="lg" style={{ fontStretch: "120%" }}>
                  runify
                  <Text span inherit c="pine">
                    .icu
                  </Text>
                </Text>
              </Anchor>
              <Group component="nav" aria-label="Main" gap="lg" visibleFrom="md">
                {links.map(navLink)}
              </Group>
            </Group>
            {me ? (
              <Group gap="xs" wrap="nowrap">
                <InboxBell />
                <Menu position="bottom-end">
                  <Menu.Target>
                    <Button
                      variant="subtle"
                      color="gray"
                      rightSection={<IconChevronDown size={16} />}
                    >
                      <Text span inherit maw={120} truncate>
                        {me.name}
                      </Text>
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Label>{me.email}</Menu.Label>
                    <Menu.Item onClick={signOut}>Sign out</Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </Group>
            ) : me === null ? (
              <Button
                component={Link}
                href={{ pathname: "/sign-in", query: { next: router.asPath } }}
              >
                Sign in
              </Button>
            ) : null}
          </Group>
        </Container>
      </AppShell.Header>
      <Drawer opened={open} onClose={drawer.close} title="Menu" size="xs" hiddenFrom="md">
        <Stack component="nav" aria-label="Main">
          {links.map(navLink)}
        </Stack>
      </Drawer>
      <AppShell.Main>
        <Container size="lg" py="xl">
          {children}
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
