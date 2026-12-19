import { type Database, platformSetting } from "@runify/db";
import type { PlatformSettings } from "@runify/validation";
import { readSettings } from "../../../lib/settings";
import { recordAudit } from "../../history";

export async function writeSettings(
  db: Database,
  actorId: string,
  next: PlatformSettings,
): Promise<PlatformSettings> {
  await db.transaction(async (tx) => {
    const before = await readSettings(tx);
    for (const [key, value] of Object.entries(next) as [keyof PlatformSettings, boolean][]) {
      await recordAudit(tx, {
        actorId,
        action: "updated",
        entityType: "platform_setting",
        entityId: key,
        before: { value: before[key] },
        after: { value },
      });
      await tx
        .insert(platformSetting)
        .values({ key, value, createdBy: actorId, updatedBy: actorId })
        .onConflictDoUpdate({
          target: platformSetting.key,
          set: { value, updatedBy: actorId, updatedAt: new Date() },
        });
    }
  });
  return readSettings(db);
}
