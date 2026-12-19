import { type Executor, eventOutbox } from "@runify/db";
import { v7 as uuidv7 } from "uuid";
import { DomainEvent, type NewDomainEvent } from "./index";

/**
 * Records an event in the caller's transaction (AD-11). Pass the same `tx` as the domain write.
 * Does nothing when nobody is affected: an event without recipients must never exist.
 */
export async function recordEvent(tx: Executor, event: NewDomainEvent): Promise<void> {
  if (event.affectedUserIds.length === 0) return;
  const full = DomainEvent.parse({
    ...event,
    affectedUserIds: [...new Set(event.affectedUserIds)],
    eventId: uuidv7(),
    version: 1,
    occurredAt: new Date().toISOString(),
  });
  await tx.insert(eventOutbox).values({ id: full.eventId, type: full.type, envelope: full });
}
