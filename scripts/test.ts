/**
 * Runs the whole suite, or the paths given, against a throwaway database:
 *   bun run test
 *   bun run test apps/server/src/test/account.test.ts
 */
import { SQL } from "bun";
import { migrateDomain } from "../packages/db/src/migrate";

const admin = process.env.TEST_PG_URL ?? "postgres://runify:runify@127.0.0.1:54329/runify";
const name = `runify_test_${process.pid}`;
const url = Object.assign(new URL(admin), { pathname: `/${name}` }).toString();

const sql = new SQL(admin);
await sql.unsafe(`create database ${name}`);
let exitCode = 1;
try {
  await migrateDomain(url);
  const notifications = await import("../apps/notifications/src/migrate").catch(() => null);
  await notifications?.migrateNotifications(url);
  const run = Bun.spawn(["bun", "test", "--timeout", "15000", ...process.argv.slice(2)], {
    env: { ...process.env, NODE_ENV: "test", TEST_DATABASE_URL: url },
    stdio: ["inherit", "inherit", "inherit"],
  });
  exitCode = await run.exited;
} finally {
  await sql.unsafe(`drop database if exists ${name} with (force)`);
  await sql.close();
}
process.exit(exitCode);
