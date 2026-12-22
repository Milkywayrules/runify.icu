/**
 * Runs the whole suite, or the paths given, on throwaway databases:
 *   bun run test
 *   bun run test apps/server/src/test/account.test.ts
 * Files are spread over a few workers; each worker has a database of its own.
 */
import { SQL } from "bun";
import { migrateNotifications } from "../apps/notifications/src/migrate";
import { migrateDomain } from "../packages/db/src/migrate";

const admin = process.env.TEST_PG_URL ?? "postgres://runify:runify@127.0.0.1:54329/runify";
const flags = process.argv.slice(2).filter((arg) => arg.startsWith("-"));
const given = process.argv.slice(2).filter((arg) => !arg.startsWith("-"));
const files =
  given.length > 0
    ? given
    : [...new Bun.Glob("{apps,packages}/*/src/**/*.test.ts").scanSync(".")].sort();
const workers = Math.min(files.length, Number(process.env.TEST_WORKERS ?? 4));

const sql = new SQL(admin, { max: 1 });
const databases = Array.from({ length: workers }, (_, i) => `runify_test_${process.pid}_${i}`);
const urlOf = (name: string) => Object.assign(new URL(admin), { pathname: `/${name}` }).toString();

const waiting = [...files];
let failed = false;
async function work(name: string) {
  const url = urlOf(name);
  await migrateDomain(url);
  await migrateNotifications(url);
  for (let file = waiting.shift(); file; file = waiting.shift()) {
    const run = Bun.spawn(["bun", "test", "--timeout", "15000", ...flags, `./${file}`], {
      env: { ...process.env, NODE_ENV: "test", TEST_DATABASE_URL: url },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const [out, err, code] = await Promise.all([
      new Response(run.stdout).text(),
      new Response(run.stderr).text(),
      run.exited,
    ]);
    if (code !== 0) failed = true;
    process.stdout.write(out + err);
  }
}

try {
  // One at a time: two databases cannot be copied from the same template at once.
  for (const name of databases) await sql.unsafe(`create database ${name}`);
  await Promise.all(databases.map(work));
} finally {
  for (const name of databases) await sql.unsafe(`drop database if exists ${name} with (force)`);
  await sql.close();
}
process.stdout.write(failed ? "\nSome tests failed.\n" : "\nAll tests passed.\n");
process.exit(failed ? 1 : 0);
