import { type Executor, SYSTEM_ACTOR_ID, userRole } from "@runify/db";
import { ROLES, type Role } from "@runify/validation";
import { and, eq, inArray, sql } from "drizzle-orm";
import { AppError } from "../../../lib/errors";
import { recordAudit } from "../../history";

export async function rolesOf(db: Executor, userId: string): Promise<Role[]> {
  const rows = await db
    .select({ role: userRole.role })
    .from(userRole)
    .where(eq(userRole.userId, userId));
  const held = new Set(rows.map((r) => r.role));
  return ROLES.filter((role) => held.has(role));
}

export async function grantRoles(
  db: Executor,
  userId: string,
  roles: readonly Role[],
  actorId: string = SYSTEM_ACTOR_ID,
) {
  if (roles.length === 0) return;
  await db
    .insert(userRole)
    .values(roles.map((role) => ({ userId, role, createdBy: actorId, updatedBy: actorId })))
    .onConflictDoNothing();
}

/** Replaces a user's roles. Serialised so two admins cannot demote each other into zero super-admins. */
export async function setRoles(
  db: { transaction: <T>(fn: (tx: Executor) => Promise<T>) => Promise<T> },
  userId: string,
  roles: readonly Role[],
  actorId: string,
): Promise<Role[]> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('runify.user_role'))`);
    const current = await rolesOf(tx, userId);
    const removed = current.filter((role) => !roles.includes(role));
    if (removed.includes("platform_super_admin")) {
      const holders = await tx.$count(userRole, eq(userRole.role, "platform_super_admin"));
      if (holders <= 1)
        throw new AppError("conflict", "The last platform super-admin cannot be removed");
    }
    if (removed.length > 0)
      await tx
        .delete(userRole)
        .where(and(eq(userRole.userId, userId), inArray(userRole.role, removed)));
    await grantRoles(
      tx,
      userId,
      roles.filter((role) => !current.includes(role)),
      actorId,
    );
    const held = await rolesOf(tx, userId);
    await recordAudit(tx, {
      actorId,
      action: "updated",
      entityType: "user_role",
      entityId: userId,
      before: { roles: current },
      after: { roles: held },
    });
    return held;
  });
}
