import { timingSafeEqual } from "node:crypto";
import { DomainEvent, INGEST_PATH } from "@runify/events";
import { type ApiError, type InboxItem, InboxQuery, type Page } from "@runify/validation";
import { and, count, desc, eq, isNull, sql } from "drizzle-orm";
import { Elysia } from "elysia";
import type { Logger } from "pino";
import type { Database } from "./db";
import type { Env } from "./env";
import { AppError, type SessionResolver, sessionUnavailable } from "./lib";
import { inboxItem } from "./schema";
import { render, topicOf } from "./templates";

export interface Deps {
  env: Env;
  db: Database;
  logger: Logger;
  resolveSession: SessionResolver;
}

function secretMatches(header: string | null, secret: string) {
  const given = Buffer.from(header?.startsWith("Bearer ") ? header.slice(7) : "");
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function createApp(deps: Deps) {
  const { db } = deps;

  const toItem = (row: typeof inboxItem.$inferSelect): InboxItem => ({
    id: row.id,
    topic: topicOf(row.type, row.title),
    title: row.title,
    lines: row.lines,
    href: row.href,
    createdAt: row.createdAt.toISOString(),
    readAt: row.readAt?.toISOString() ?? null,
  });

  const routes = new Elysia()
    .get("/health", async () => {
      await db.execute(sql`select 1`);
      return { ok: true };
    })
    .post(INGEST_PATH, async ({ request }) => {
      if (!secretMatches(request.headers.get("authorization"), deps.env.INTERNAL_EVENTS_SECRET))
        throw new AppError("unauthenticated", "Invalid secret");
      const parsed = DomainEvent.safeParse(await request.json().catch(() => null));
      if (!parsed.success) throw new AppError("bad_request", "Invalid event");
      const event = parsed.data;
      const { title, lines, href } = render(event);
      await db
        .insert(inboxItem)
        .values(
          event.affectedUserIds.map((userId) => ({
            eventId: event.eventId,
            userId,
            type: event.type,
            title,
            lines,
            href,
            createdAt: new Date(event.occurredAt),
            createdBy: event.actorUserId,
            updatedBy: event.actorUserId,
          })),
        )
        .onConflictDoNothing({ target: [inboxItem.eventId, inboxItem.userId] });
      return { ok: true as const };
    })
    // Only /notify/api is proxied to the public origin.
    .group("/notify/api", (api) =>
      api
        .resolve({ as: "scoped" }, async ({ request }) => {
          const cookie = request.headers.get("cookie");
          if (!cookie) throw new AppError("unauthenticated", "Sign in first");
          const session = await deps.resolveSession(cookie).catch((error) => {
            throw error instanceof AppError ? error : sessionUnavailable();
          });
          if (!session) throw new AppError("unauthenticated", "Sign in first");
          return { userId: session.userId };
        })
        .get(
          "/inbox",
          async ({ userId, query }): Promise<Page<InboxItem>> => {
            const { page, pageSize, unreadOnly } = query;
            const where = and(
              eq(inboxItem.userId, userId),
              unreadOnly ? isNull(inboxItem.readAt) : undefined,
            );
            const [rows, [total]] = await Promise.all([
              db
                .select()
                .from(inboxItem)
                .where(where)
                .orderBy(desc(inboxItem.createdAt), desc(inboxItem.id))
                .limit(pageSize)
                .offset((page - 1) * pageSize),
              db.select({ n: count() }).from(inboxItem).where(where),
            ]);
            return { items: rows.map(toItem), page, pageSize, total: total?.n ?? 0 };
          },
          { query: InboxQuery },
        )
        .get("/inbox/unread-count", async ({ userId }) => {
          const [row] = await db
            .select({ n: count() })
            .from(inboxItem)
            .where(and(eq(inboxItem.userId, userId), isNull(inboxItem.readAt)));
          return { count: row?.n ?? 0 };
        })
        .post("/inbox/read-all", async ({ userId }) => {
          await db
            .update(inboxItem)
            .set({ readAt: new Date(), updatedBy: userId })
            .where(and(eq(inboxItem.userId, userId), isNull(inboxItem.readAt)));
          return { ok: true as const };
        })
        .post("/inbox/:id/read", async ({ userId, params }) => {
          const valid = /^[0-9a-f-]{36}$/i.test(params.id);
          const [row] = valid
            ? await db
                .update(inboxItem)
                .set({ readAt: sql`coalesce(${inboxItem.readAt}, now())`, updatedBy: userId })
                .where(and(eq(inboxItem.id, params.id), eq(inboxItem.userId, userId)))
                .returning()
            : [];
          if (!row) throw new AppError("not_found", "Notification not found");
          return toItem(row);
        }),
    );
  return new Elysia()
    .onError({ as: "global" }, ({ code, error, set, request }): ApiError => {
      if (error instanceof AppError) {
        set.status = error.status;
        return error.body();
      }
      if (code === "VALIDATION" || code === "PARSE") {
        set.status = 400;
        return { error: { code: "bad_request", message: "Invalid request" } };
      }
      if (code === "NOT_FOUND") {
        set.status = 404;
        return { error: { code: "not_found", message: "No such endpoint" } };
      }
      deps.logger.error({ err: error, path: new URL(request.url).pathname }, "unhandled error");
      set.status = 500;
      return { error: { code: "internal", message: "Something went wrong" } };
    })
    .use(routes);
}
export type App = ReturnType<typeof createApp>;
