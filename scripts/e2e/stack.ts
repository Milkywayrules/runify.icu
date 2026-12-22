import { cp, readdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { SQL, type Subprocess } from "bun";
import { migrateNotifications } from "../../apps/notifications/src/migrate";
import { migrateDomain } from "../../packages/db/src/migrate";

const ROOT = resolve(import.meta.dir, "../..");
const WEB = join(ROOT, "apps/web");
const PORTS = { web: 3200, server: 3201, notifications: 3202 };
export const ORIGIN = `http://localhost:${PORTS.web}`;

async function ready(url: string, process: Subprocess) {
  for (let i = 0; i < 100; i++) {
    if (process.exitCode !== null) throw new Error(`${url}: process exited`);
    const ok = await fetch(url).then(
      (r) => r.ok,
      () => false,
    );
    if (ok) return;
    await Bun.sleep(150);
  }
  throw new Error(`${url} never became ready`);
}

async function run(cmd: string[], env: Record<string, string | undefined>, cwd = ROOT) {
  const code = await Bun.spawn(cmd, { cwd, env, stdio: ["ignore", "inherit", "inherit"] }).exited;
  if (code !== 0) throw new Error(`${cmd.join(" ")} failed`);
}

/** The production web build and both services, on their own ports and a throwaway seeded database. */
export async function startStack() {
  const admin = process.env.TEST_PG_URL ?? "postgres://runify:runify@127.0.0.1:54329/runify";
  const name = `runify_e2e_${process.pid}`;
  const DATABASE_URL = Object.assign(new URL(admin), { pathname: `/${name}` }).toString();
  const env = {
    ...process.env,
    NODE_ENV: "development",
    LOG_LEVEL: "warn",
    PUBLIC_URL: ORIGIN,
    DATABASE_URL,
    SERVER_PORT: String(PORTS.server),
    SERVER_INTERNAL_URL: `http://127.0.0.1:${PORTS.server}`,
    NOTIFICATIONS_PORT: String(PORTS.notifications),
    NOTIFICATIONS_INTERNAL_URL: `http://127.0.0.1:${PORTS.notifications}`,
    BETTER_AUTH_SECRET: "dev-only-secret-for-the-e2e-stack-only",
    INTERNAL_EVENTS_SECRET: "dev-only-events-secret-for-e2e-only",
    SMTP_URL: "",
    GOOGLE_CLIENT_ID: "e2e",
    GOOGLE_CLIENT_SECRET: "e2e",
  };
  if (!process.env.E2E_SKIP_BUILD)
    await run(["bun", "run", "build"], { ...env, NODE_ENV: "production" }, WEB);
  const standalone = join(WEB, ".next/standalone/apps/web");
  await cp(join(WEB, ".next/static"), join(standalone, ".next/static"), { recursive: true });
  await cp(join(WEB, "public"), join(standalone, "public"), { recursive: true });

  const sql = new SQL(admin);
  const processes: Subprocess[] = [];
  const stop = async () => {
    for (const child of processes) child.kill();
    await Promise.all(processes.map((child) => child.exited));
    await sql.unsafe(`drop database if exists ${name} with (force)`);
    await sql.close();
  };
  const start = (cmd: string[], extra = {}) => {
    const child = Bun.spawn(cmd, {
      cwd: ROOT,
      env: { ...env, ...extra },
      stdio: ["ignore", "inherit", "inherit"],
    });
    processes.push(child);
    return child;
  };
  try {
    await sql.unsafe(`create database ${name}`);
    await migrateDomain(DATABASE_URL);
    await migrateNotifications(DATABASE_URL);
    await run(["bun", "apps/server/src/cli/seed-dev.ts"], env);
    await Promise.all([
      ready(`${env.SERVER_INTERNAL_URL}/api/health`, start(["bun", "apps/server/src/index.ts"])),
      ready(
        `${env.NOTIFICATIONS_INTERNAL_URL}/health`,
        start(["bun", "apps/notifications/src/index.ts"]),
      ),
      ready(
        `${ORIGIN}/api/health`,
        start(["node", join(standalone, "server.js")], {
          NODE_ENV: "production",
          PORT: String(PORTS.web),
          HOSTNAME: "127.0.0.1",
        }),
      ),
    ]);
    return { stop };
  } catch (error) {
    await stop();
    throw error;
  }
}

/** Newest mail of this run for one recipient, from the development mailbox. */
export async function mailLink(to: string, since: number): Promise<string> {
  const dir = join(ROOT, ".data/mail");
  for (let i = 0; i < 50; i++) {
    const files = (await readdir(dir).catch(() => [])).sort().reverse();
    for (const file of files) {
      if (Number(file.split("-")[0]) < since) break;
      const mail = await Bun.file(join(dir, file)).json();
      if (mail.to === to) return mail.action.url;
    }
    await Bun.sleep(100);
  }
  throw new Error(`no mail for ${to}`);
}

/** E2E_CHROMIUM, else the newest headless shell Playwright has cached, else Playwright's default. */
export async function chromiumPath(): Promise<string | undefined> {
  if (process.env.E2E_CHROMIUM) return process.env.E2E_CHROMIUM;
  const cache = join(homedir(), ".cache/ms-playwright");
  const shells = (await readdir(cache).catch(() => []))
    .filter((entry) => entry.startsWith("chromium_headless_shell-"))
    .sort()
    .reverse();
  for (const shell of shells) {
    const path = join(cache, shell, "chrome-headless-shell-linux64/chrome-headless-shell");
    if (await Bun.file(path).exists()) return path;
  }
}
