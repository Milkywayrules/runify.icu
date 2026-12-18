import { type Database, type Executor, user, userRole } from "@runify/db";
import { type Page, ROLES, type UserListQuery, type UserSummary } from "@runify/validation";
import { and, desc, eq, ilike, inArray, or } from "drizzle-orm";
import type { z } from "zod";
import { notFound } from "../../../lib/errors";

async function summaries(
  db: Executor,
  users: (typeof user.$inferSelect)[],
): Promise<UserSummary[]> {
  const roles =
    users.length === 0
      ? []
      : await db
          .select()
          .from(userRole)
          .where(
            inArray(
              userRole.userId,
              users.map((u) => u.id),
            ),
          );
  return users.map((u) => {
    const held = new Set(roles.filter((r) => r.userId === u.id).map((r) => r.role));
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      roles: ROLES.filter((role) => held.has(role)),
      emailVerified: u.emailVerified,
      createdAt: u.createdAt.toISOString(),
    };
  });
}

export async function listUsers(
  db: Database,
  query: z.output<typeof UserListQuery>,
): Promise<Page<UserSummary>> {
  const like = query.q ? `%${query.q.replace(/[\\%_]/g, "\\$&")}%` : null;
  const where = and(
    like ? or(ilike(user.name, like), ilike(user.email, like)) : undefined,
    query.role
      ? inArray(
          user.id,
          db.select({ id: userRole.userId }).from(userRole).where(eq(userRole.role, query.role)),
        )
      : undefined,
  );
  const [found, total] = await Promise.all([
    db
      .select()
      .from(user)
      .where(where)
      .orderBy(desc(user.createdAt), desc(user.id))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.$count(user, where),
  ]);
  return { items: await summaries(db, found), page: query.page, pageSize: query.pageSize, total };
}

export async function userSummary(db: Executor, id: string): Promise<UserSummary> {
  const [found] = await db.select().from(user).where(eq(user.id, id));
  if (!found) throw notFound("User");
  const [summary] = await summaries(db, [found]);
  return summary as UserSummary;
}
