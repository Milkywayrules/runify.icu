import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export * from "./schema";
export { schema };

export function createDb(url: string, options: { max?: number } = {}) {
  const client = postgres(url, { max: options.max ?? 10, onnotice: () => {} });
  return Object.assign(drizzle(client, { schema }), { close: () => client.end({ timeout: 5 }) });
}
export type Database = ReturnType<typeof createDb>;
/** Either the pool or an open transaction. */
export type Executor =
  Omit<Database, "close" | "$client"> | Parameters<Parameters<Database["transaction"]>[0]>[0];
