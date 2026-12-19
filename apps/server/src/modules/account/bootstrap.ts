import { account, type Database, SYSTEM_ACTOR_ID, session, user, userRole } from "@runify/db";
import { ROLES } from "@runify/validation";
import { eq, sql } from "drizzle-orm";
import { recordAudit } from "../history";
import { grantRoles } from "./rbac/roles";

/**
 * Creates the first platform super-admin; a no-op once one exists. See ops-bootstrap.md.
 * An unverified account on that address may belong to a squatter, so its credentials are dropped.
 */
export async function bootstrapSuperAdmin(db: Database, rawEmail: string) {
  const email = rawEmail.trim().toLowerCase();
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('runify.user_role'))`);
    if ((await tx.$count(userRole, eq(userRole.role, "platform_super_admin"))) > 0)
      return "already-bootstrapped" as const;

    const [existing] = await tx.select().from(user).where(eq(user.email, email));
    let id = existing?.id;
    if (existing && !existing.emailVerified) {
      await tx.delete(account).where(eq(account.userId, existing.id));
      await tx.delete(session).where(eq(session.userId, existing.id));
      await tx.update(user).set({ emailVerified: true }).where(eq(user.id, existing.id));
    }
    if (!id) {
      const [created] = await tx
        .insert(user)
        .values({ email, name: email.split("@")[0] ?? "Admin", emailVerified: true })
        .returning({ id: user.id });
      id = created?.id;
    }
    if (!id) throw new Error("bootstrap user was not created");
    await grantRoles(tx, id, ROLES, SYSTEM_ACTOR_ID);
    await recordAudit(tx, {
      actorId: SYSTEM_ACTOR_ID,
      source: "system",
      action: "updated",
      entityType: "user_role",
      entityId: id,
      after: { roles: ROLES },
    });
    return "created" as const;
  });
}
