import { type Executor, eventEdition } from "@runify/db";
import type { Sport } from "@runify/validation";
import { recordAudit } from "../../history";
import { uniqueSlug } from "./slug";

/** A draft edition carrying one official link, as made from an accepted suggestion. */
export async function createDraftEdition(
  tx: Executor,
  actorId: string,
  input: { title: string; sport: Sport; city: string | null; url: string },
): Promise<{ id: string; slug: string }> {
  const [created] = await tx
    .insert(eventEdition)
    .values({
      title: input.title,
      sport: input.sport,
      city: input.city,
      links: [{ kind: "official", label: "Official site", url: input.url }],
      slug: await uniqueSlug(tx, input.title),
      createdBy: actorId,
      updatedBy: actorId,
    })
    .returning();
  if (!created) throw new Error("draft edition was not created");
  await recordAudit(tx, {
    actorId,
    action: "created",
    entityType: "event_edition",
    entityId: created.id,
    after: created,
  });
  return { id: created.id, slug: created.slug };
}
