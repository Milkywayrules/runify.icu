import {
  Button,
  Container,
  Menu,
  SegmentedControl,
  Text,
  useMantineColorScheme,
} from "@mantine/core";
import { useHeadroom } from "@mantine/hooks";
import type { Role } from "@runify/validation";
import {
  type Icon,
  IconArrowLeft,
  IconCalendarEvent,
  IconChevronDown,
  IconHelpCircle,
  IconHome,
  IconInbox,
  IconListCheck,
  IconLogin2,
  IconLogout,
  IconPencil,
  IconSearch,
  IconSend,
  IconSettings,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import type { NextPage } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import { type ReactNode, useEffect } from "react";
import { authClient, useMe } from "@/features/account";
import { useUnread } from "@/features/inbox";
import classes from "./layout.module.css";

export interface LayoutOptions {
  /** No tab bar on the phone. */
  hideTabs?: boolean;
  /** The header leaves on scroll down and returns on scroll up. */
  hidingHeader?: boolean;
  /** On the phone, a back button and a title in place of the brand and the account menu. */
  bar?: { title: string; backHref: string; aside?: ReactNode };
}
/** A page picks its options from its own props, so the server renders them too. */
// biome-ignore lint/suspicious/noExplicitAny: _app knows nothing about the props of a page
export type LayoutPage<P = any> = NextPage<P> & { layout?: (props: P) => LayoutOptions };

interface Item {
  href: string;
  label: string;
  icon: Icon;
  role?: Role;
}
const MEMBER_LINKS: Item[] = [
  { href: "/", label: "Home", icon: IconHome },
  { href: "/races", label: "Races", icon: IconSearch },
  { href: "/my-races", label: "My races", icon: IconCalendarEvent, role: "runner" },
  { href: "/inbox", label: "Inbox", icon: IconInbox },
];
const VISITOR_LINKS: Item[] = [
  { href: "/races", label: "Races", icon: IconSearch },
  { href: "/guide", label: "Guide", icon: IconHelpCircle },
  { href: "/sign-in", label: "Sign in", icon: IconLogin2 },
];
const ACCOUNT_LINKS: Item[] = [
  { href: "/suggest", label: "Suggest a race", icon: IconSend, role: "runner" },
  { href: "/admin/races", label: "Manage races", icon: IconPencil, role: "race_admin" },
  {
    href: "/admin/suggestions",
    label: "Review suggestions",
    icon: IconListCheck,
    role: "race_admin",
  },
  { href: "/admin/checks", label: "To check", icon: IconShieldCheck, role: "race_admin" },
  { href: "/ops", label: "Platform", icon: IconSettings, role: "platform_super_admin" },
  { href: "/guide", label: "How runify works", icon: IconHelpCircle },
];

export function Layout({
  children,
  hideTabs,
  hidingHeader,
  bar,
}: LayoutOptions & { children: ReactNode }) {
  const { me, error, has } = useMe();
  const { asPath } = useRouter();
  const path = asPath.split(/[?#]/)[0] ?? "/";
  // The sign-in page already knows where to go next.
  const signIn = path === "/sign-in" ? asPath : { pathname: "/sign-in", query: { next: asPath } };
  const unread = useUnread(Boolean(me));
  const links = me
    ? MEMBER_LINKS.filter((item) => !item.role || has(item.role))
    : me === null || error
      ? VISITOR_LINKS
      : [];
  const isCurrent = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  const navLink = ({ href, label, icon: Icon }: Item, variant: "tab" | "link") => (
    <Link
      key={href}
      href={href === "/sign-in" ? signIn : href}
      className={classes[variant]}
      aria-current={isCurrent(href) ? "page" : undefined}
      aria-label={href === "/inbox" && unread > 0 ? `Inbox, ${unread} unread` : undefined}
    >
      {variant === "tab" && <Icon size={24} aria-hidden />}
      {label}
      {href === "/inbox" && unread > 0 && (
        <span className={classes.unread}>{unread > 99 ? "99+" : unread}</span>
      )}
    </Link>
  );

  return (
    <div className={classes.root} data-tabs={!hideTabs || undefined}>
      <header className={classes.header} data-hiding-header={hidingHeader || undefined}>
        {hidingHeader && <HidingHeader />}
        <Container size="lg" className={classes.row} data-bar={bar ? true : undefined}>
          <Link href={me ? "/" : "/races"} className={classes.brand}>
            runify<span>.icu</span>
          </Link>
          <nav className={classes.links} aria-label="Main">
            {links.filter((item) => item.href !== "/sign-in").map((item) => navLink(item, "link"))}
          </nav>
          <div className={classes.account}>
            {me && <AccountMenu name={me.name} email={me.email} has={has} />}
            {(me === null || (error && !me)) && (
              <Button component={Link} href={signIn}>
                Sign in
              </Button>
            )}
          </div>
          {bar && (
            <div className={classes.bar}>
              <BackLink href={bar.backHref} />
              <span className={classes.barTitle}>{bar.title}</span>
              {bar.aside}
            </div>
          )}
        </Container>
      </header>
      <main className={classes.main}>
        <Container size="lg" py={{ base: "md", md: "xl" }}>
          {children}
        </Container>
      </main>
      {!hideTabs && (
        <nav className={classes.tabs} aria-label="Tabs">
          {links.map((item) => navLink(item, "tab"))}
        </nav>
      )}
    </div>
  );
}

/** Follows the scroll position on its own, so the page does not render again with every pixel. */
function HidingHeader() {
  const { pinned } = useHeadroom({ fixedAt: 60, scrollDistance: 24 });
  useEffect(() => {
    document.documentElement.toggleAttribute("data-header-hidden", !pinned);
    return () => document.documentElement.removeAttribute("data-header-hidden");
  }, [pinned]);
  return null;
}

function BackLink({ href }: { href: string }) {
  return (
    <Link href={href} className={classes.back} aria-label="Back">
      <IconArrowLeft size={22} aria-hidden />
    </Link>
  );
}

function AccountMenu({
  name,
  email,
  has,
}: {
  name: string;
  email: string;
  has: (role: Role) => boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colorScheme, setColorScheme } = useMantineColorScheme();

  async function signOut() {
    await authClient.signOut();
    queryClient.clear();
    await router.push("/races");
  }

  return (
    <Menu position="bottom-end" width={260}>
      <Menu.Target>
        <Button variant="subtle" color="gray" px="xs" rightSection={<IconChevronDown size={16} />}>
          <Text span inherit maw={130} truncate>
            {name}
          </Text>
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{email}</Menu.Label>
        {ACCOUNT_LINKS.filter((item) => !item.role || has(item.role)).map((item) => (
          <Menu.Item
            key={item.href}
            component={Link}
            href={item.href}
            leftSection={<item.icon size={20} aria-hidden />}
          >
            {item.label}
          </Menu.Item>
        ))}
        <Menu.Divider />
        <SegmentedControl
          fullWidth
          aria-label="Light or dark"
          value={colorScheme}
          onChange={setColorScheme}
          data={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
            { value: "auto", label: "Auto" },
          ]}
        />
        <Menu.Divider />
        <Menu.Item onClick={signOut} leftSection={<IconLogout size={20} aria-hidden />}>
          Sign out
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
