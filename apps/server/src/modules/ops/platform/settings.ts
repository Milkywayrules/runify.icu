import { type Database, platformSetting } from "@runify/db";
import type { PlatformSettings } from "@runify/validation";
import { readSettings } from "../../../lib/settings";

export async function writeSettings(
  db: Database,
  actorId: string,
  next: PlatformSettings,
): Promise<PlatformSettings> {
  await db.transaction(async (tx) => {
    for (const [key, value] of Object.entries(next) as [keyof PlatformSettings, boolean][])
      await tx
        .insert(platformSetting)
        .values({ key, value, createdBy: actorId, updatedBy: actorId })
        .onConflictDoUpdate({
          target: platformSetting.key,
          set: { value, updatedBy: actorId, updatedAt: new Date() },
        });
  });
  return readSettings(db);
}
