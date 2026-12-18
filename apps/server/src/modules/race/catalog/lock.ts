import { type Database, eventEdition } from "@runify/db";
import { and, eq, isNull } from "drizzle-orm";
import { notFound } from "../../../lib/errors";
import type { EditionRecord } from "./shape";

export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export async function lockEdition(tx: Tx, id: string): Promise<EditionRecord> {
  const [edition] = await tx
    .select()
    .from(eventEdition)
    .where(and(eq(eventEdition.id, id), isNull(eventEdition.deletedAt)))
    .for("update");
  if (!edition) throw notFound("Edition");
  return edition;
}
