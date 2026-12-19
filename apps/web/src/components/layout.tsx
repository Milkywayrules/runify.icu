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
import {
  type Icon,
  IconBulb,
  IconCalendarEvent,
  IconChevronDown,
  IconFlag,
} from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/router";
import { type ReactNode, useEffect } from "react";
import { authClient, useMe } from "@/features/account";
import { InboxBell } from "@/features/inbox";
import classes from "./layout.module.css";

/** Items with an icon are the phone's bottom tabs; the rest sit in the menu there. */
const NAV: { href: string; label: string; role?: Role; icon?: Icon }[] = [
  { href: "/races", label: "Races", icon: IconFlag },
  { href: "/my-races", label: "My season", role: "runner", icon: IconCalendarEvent },
  { href: "/suggest", label: "Suggest a race", role: "runner", icon: IconBulb },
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

  const isCurrent = (href: string) => router.asPath.split("?")[0]?.startsWith(href) ?? false;
  const navLink = (item: (typeof NAV)[number], className: string | undefined) => (
    <Link
      key={item.href}
      href={item.href}
      className={className}
      aria-current={isCurrent(item.href) ? "page" : undefined}
    >
      {item.label}
    </Link>
  );
  const tabs = links.filter((item) => item.icon);
  const extra = links.filter((item) => !item.icon);
  const showTabs = tabs.length > 1;

  return (
    <AppShell header={{ height: 64 }} padding={0}>
      <AppShell.Header className={classes.header}>
        <Container size="lg" h="100%">
          <Group h="100%" justify="space-between" wrap="nowrap">
            <Group gap="lg" wrap="nowrap">
              {extra.length > 0 && (
                <Burger
                  opened={open}
                  onClick={drawer.toggle}
                  hiddenFrom="md"
                  size="sm"
                  aria-label="Menu"
                />
              )}
              <Anchor component={Link} href="/races" underline="never" className={classes.brand}>
                runify<span>.icu</span>
              </Anchor>
              <Group component="nav" aria-label="Main" gap="lg" visibleFrom="md">
                {links.map((item) => navLink(item, classes.link))}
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
                      px="xs"
                      rightSection={<IconChevronDown size={16} />}
                    >
                      <Text span inherit maw={110} truncate>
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
        <Stack component="nav" aria-label="More" gap={0}>
          {extra.map((item) => navLink(item, classes.menuLink))}
        </Stack>
      </Drawer>
      <AppShell.Main className={classes.main} data-tabs={showTabs || undefined}>
        <Container size="lg" py={{ base: "lg", sm: "xl" }}>
          {children}
        </Container>
      </AppShell.Main>
      {showTabs && (
        <nav className={classes.tabs} aria-label="Tabs">
          {tabs.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={classes.tab}
              aria-current={isCurrent(href) ? "page" : undefined}
            >
              {Icon && <Icon size={24} aria-hidden />}
              {label}
            </Link>
          ))}
        </nav>
      )}
    </AppShell>
  );
}
