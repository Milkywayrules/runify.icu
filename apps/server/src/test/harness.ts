import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDb, user } from "@runify/db";
import { memoryMailer } from "@runify/mailer";
import { diskStorage } from "@runify/storage";
import type { Role } from "@runify/validation";
import { eq, sql } from "drizzle-orm";
import pino from "pino";
import { createApp } from "../app";
import { loadEnv } from "../env";
import { setRoles } from "../modules/account/rbac";

const ORIGIN = "http://localhost:3100";

// better-auth keeps module-level state that outlives one harness, so every test file in a run
// shares one pool; it closes when the process exits.
let shared: ReturnType<typeof createDb> | undefined;

/** Real app on the test database. `scripts/test.ts` creates, migrates and drops that database. */
export function createHarness() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("Run through `bun run test` so TEST_DATABASE_URL is set");
  shared ??= createDb(url, { max: 5 });
  const db = shared;
  const mailer = memoryMailer();
  const files = join(tmpdir(), `runify-test-files-${randomUUID()}`);
  const env = loadEnv({
    NODE_ENV: "test",
    PUBLIC_URL: ORIGIN,
    DATABASE_URL: url,
    NOTIFICATIONS_INTERNAL_URL: "http://127.0.0.1:1",
    BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret",
    INTERNAL_EVENTS_SECRET: "test-events-secret-test-events-secret",
  });
  const deps = { env, db, mailer, storage: diskStorage(files), logger: pino({ level: "silent" }) };
  const app = createApp(deps);

  async function call<T = unknown>(
    method: string,
    path: string,
    options: { body?: unknown; cookie?: string } = {},
  ) {
    const { body } = options;
    const isForm = body instanceof FormData;
    const response = await app.handle(
      new Request(`${ORIGIN}${path}`, {
        method,
        redirect: "manual",
        headers: {
          origin: ORIGIN,
          ...(options.cookie ? { cookie: options.cookie } : {}),
          ...(body === undefined || isForm ? {} : { "content-type": "application/json" }),
        },
        body: body === undefined || isForm ? body : JSON.stringify(body),
      }),
    );
    const text = await response.text();
    const isJson = response.headers.get("content-type")?.includes("json");
    return {
      status: response.status,
      headers: response.headers,
      body: (isJson && text ? JSON.parse(text) : text) as T,
      cookie: response.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; "),
    };
  }

  /** Signs in through a real magic link and grants exactly `roles`. */
  async function signIn(email: string, roles: Role[] = ["runner"]) {
    await call("POST", "/api/auth/sign-in/magic-link", { body: { email, callbackURL: "/" } });
    const link = mailer.sent.findLast((m) => m.to === email)?.action.url;
    if (!link) throw new Error("no magic link was sent");
    const { pathname, search } = new URL(link);
    const { cookie } = await call("GET", pathname + search);
    const [found] = await db.select().from(user).where(eq(user.email, email));
    if (!found) throw new Error("user was not created");
    await setRoles(db, found.id, roles, found.id);
    return { id: found.id, cookie };
  }

  /**
   * Empties every domain table except the append-only audit trail. Call in beforeEach.
   * Deletes instead of truncating: a truncate rewrites every table file, about a second per test.
   */
  async function reset() {
    mailer.sent.length = 0;
    await db.transaction(async (tx) => {
      await tx.execute(sql`set local session_replication_role = replica`);
      await tx.execute(sql`set local synchronous_commit = off`);
      const tables = await tx.execute<{ name: string }>(sql`
        select quote_ident(tablename) as name from pg_tables
        where schemaname = 'public' and tablename <> 'audit_trail'`);
      await tx.execute(sql.raw(tables.map((t) => `delete from ${t.name}`).join("; ")));
    });
  }

  return {
    ...deps,
    app,
    call,
    signIn,
    reset,
    close: () => rm(files, { recursive: true, force: true }),
  };
}
export type Harness = ReturnType<typeof createHarness>;
