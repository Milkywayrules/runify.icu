import { type Executor, platformSetting } from "@runify/db";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "@runify/validation";

/** Platform switches set in ops and honoured by every namespace. */
export async function readSettings(db: Executor): Promise<PlatformSettings> {
  const rows = await db
    .select({ key: platformSetting.key, value: platformSetting.value })
    .from(platformSetting);
  return PlatformSettings.parse({
    ...DEFAULT_PLATFORM_SETTINGS,
    ...Object.fromEntries(rows.map((r) => [r.key, r.value])),
  });
}
