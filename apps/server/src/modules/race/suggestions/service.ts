import { type Database, type Executor, eventEdition, raceSuggestion, user } from "@runify/db";
import { recordEvent } from "@runify/events/outbox";
import type {
  AcceptSuggestion,
  AdminSuggestion,
  Page,
  RejectSuggestion,
  SubmitSuggestion,
  Suggestion,
  SuggestionQueueQuery,
} from "@runify/validation";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { z } from "zod";
import { AppError, notFound } from "../../../lib/errors";
import { readSettings } from "../../../lib/settings";
import { recordAudit } from "../../history";
import { createDraftEdition } from "../catalog/public";

export const MAX_OPEN_SUGGESTIONS = 10;
const OPEN = ["submitted", "in_review"] as const;

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Joined = {
  suggestion: typeof raceSuggestion.$inferSelect;
  edition: typeof eventEdition.$inferSelect | null;
};

const withEdition = (db: Executor) =>
  db
    .select({ suggestion: raceSuggestion, edition: eventEdition })
    .from(raceSuggestion)
    .leftJoin(eventEdition, eq(eventEdition.id, raceSuggestion.editionId));

function toSuggestion({ suggestion: s, edition }: Joined): Suggestion {
  return {
    id: s.id,
    eventName: s.eventName,
    link: s.link,
    sport: s.sport,
    city: s.city,
    dateText: s.dateText,
    note: s.note,
    workflowStatus: s.workflowStatus,
    reviewNote: s.reviewNote,
    createdAt: s.createdAt.toISOString(),
    editionSlug: edition?.publishStatus === "published" && !edition.deletedAt ? edition.slug : null,
  };
}

export async function submitSuggestion(
  db: Database,
  userId: string,
  input: SubmitSuggestion,
): Promise<Suggestion> {
  if (!(await readSettings(db)).suggestionsEnabled)
    throw new AppError("forbidden", "Race suggestions are switched off right now");
  return db.transaction(async (tx) => {
    // Per-user lock so parallel submissions cannot slip past the open-suggestion cap.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`);
    const open = await tx.$count(
      raceSuggestion,
      and(eq(raceSuggestion.suggestedBy, userId), inArray(raceSuggestion.workflowStatus, OPEN)),
    );
    if (open >= MAX_OPEN_SUGGESTIONS)
      throw new AppError(
        "conflict",
        `You already have ${MAX_OPEN_SUGGESTIONS} suggestions waiting for review. Wait for some to be reviewed first.`,
      );
    const [created] = await tx
      .insert(raceSuggestion)
      .values({ ...input, suggestedBy: userId, createdBy: userId, updatedBy: userId })
      .returning();
    if (!created) throw new Error("suggestion was not created");
    return toSuggestion({ suggestion: created, edition: null });
  });
}

export async function ownSuggestions(db: Database, userId: string): Promise<Suggestion[]> {
  const rows = await withEdition(db)
    .where(eq(raceSuggestion.suggestedBy, userId))
    .orderBy(desc(raceSuggestion.createdAt), desc(raceSuggestion.id));
  return rows.map(toSuggestion);
}

const adminQuery = (db: Executor) =>
  db
    .select({
      suggestion: raceSuggestion,
      edition: eventEdition,
      owner: { id: user.id, name: user.name, email: user.email },
    })
    .from(raceSuggestion)
    .leftJoin(eventEdition, eq(eventEdition.id, raceSuggestion.editionId))
    .innerJoin(user, eq(user.id, raceSuggestion.suggestedBy));

type AdminRow = Awaited<ReturnType<typeof adminQuery>>[number];
const toAdmin = (r: AdminRow): AdminSuggestion => ({
  ...toSuggestion(r),
  editionId: r.suggestion.editionId,
  suggestedBy: r.owner,
});

async function adminView(db: Executor, id: string): Promise<AdminSuggestion> {
  const [found] = await adminQuery(db).where(eq(raceSuggestion.id, id));
  if (!found) throw notFound("Suggestion");
  return toAdmin(found);
}

export async function suggestionQueue(
  db: Database,
  query: z.output<typeof SuggestionQueueQuery>,
): Promise<Page<AdminSuggestion>> {
  const where = query.status ? eq(raceSuggestion.workflowStatus, query.status) : undefined;
  const [rows, total] = await Promise.all([
    adminQuery(db)
      .where(where)
      .orderBy(asc(raceSuggestion.createdAt), asc(raceSuggestion.id))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.$count(raceSuggestion, where),
  ]);
  return { items: rows.map(toAdmin), page: query.page, pageSize: query.pageSize, total };
}

/** Locks the suggestion so two admins cannot review it at once; `from` lists the states that may move on. */
async function lockForReview(tx: Tx, id: string, from: readonly Suggestion["workflowStatus"][]) {
  const [found] = await tx
    .select()
    .from(raceSuggestion)
    .where(eq(raceSuggestion.id, id))
    .for("update");
  if (!found) throw notFound("Suggestion");
  if (!from.includes(found.workflowStatus))
    throw new AppError(
      "conflict",
      `This suggestion is already ${found.workflowStatus.replace("_", " ")}`,
    );
  return found;
}

/** Moves a locked suggestion on and records who did it. */
async function move(
  tx: Tx,
  actorId: string,
  found: typeof raceSuggestion.$inferSelect,
  change: Partial<
    Pick<typeof raceSuggestion.$inferSelect, "workflowStatus" | "reviewNote" | "editionId">
  >,
) {
  await tx
    .update(raceSuggestion)
    .set({ ...change, updatedBy: actorId })
    .where(eq(raceSuggestion.id, found.id));
  await recordAudit(tx, {
    actorId,
    action: "reviewed",
    entityType: "race_suggestion",
    entityId: found.id,
    before: found,
    after: { ...found, ...change },
  });
}

export function startReview(db: Database, actorId: string, id: string) {
  return db.transaction(async (tx) => {
    const found = await lockForReview(tx, id, ["submitted"]);
    await move(tx, actorId, found, { workflowStatus: "in_review" });
    return adminView(tx, id);
  });
}

export function acceptSuggestion(
  db: Database,
  actorId: string,
  id: string,
  input: z.output<typeof AcceptSuggestion>,
) {
  return db.transaction(async (tx) => {
    const found = await lockForReview(tx, id, OPEN);
    let editionId = input.editionId;
    if (editionId) {
      if (
        (await tx.$count(
          eventEdition,
          and(eq(eventEdition.id, editionId), isNull(eventEdition.deletedAt)),
        )) === 0
      )
        throw notFound("Edition");
    } else {
      editionId = (
        await createDraftEdition(tx, actorId, {
          title: found.eventName,
          sport: found.sport ?? "running",
          city: found.city,
          url: found.link,
        })
      ).id;
    }
    await move(tx, actorId, found, {
      workflowStatus: "accepted",
      reviewNote: input.reviewNote,
      editionId,
    });
    return announce(tx, actorId, id, "accepted");
  });
}

export function rejectSuggestion(
  db: Database,
  actorId: string,
  id: string,
  input: z.output<typeof RejectSuggestion>,
) {
  return db.transaction(async (tx) => {
    const found = await lockForReview(tx, id, OPEN);
    await move(tx, actorId, found, { workflowStatus: "rejected", reviewNote: input.reviewNote });
    return announce(tx, actorId, id, "rejected");
  });
}

/** Tells the suggester the outcome, in the review's own transaction. */
async function announce(
  tx: Tx,
  actorId: string,
  id: string,
  outcome: "accepted" | "rejected",
): Promise<AdminSuggestion> {
  const view = await adminView(tx, id);
  await recordEvent(tx, {
    type: "race.suggestion.reviewed",
    actorUserId: actorId,
    affectedUserIds: [view.suggestedBy.id],
    payload: {
      suggestionId: id,
      eventName: view.eventName,
      outcome,
      reviewNote: view.reviewNote,
      editionSlug: view.editionSlug,
    },
  });
  return view;
}
