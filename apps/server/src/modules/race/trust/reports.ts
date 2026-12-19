import { type Database, eventEdition, raceReport } from "@runify/db";
import { recordEvent } from "@runify/events/outbox";
import type { CloseReport, Page, RaceReport, ReportMistake, ReportQuery } from "@runify/validation";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { z } from "zod";
import { AppError, notFound } from "../../../lib/errors";
import { recordAudit } from "../../history";
import { publicEdition } from "../catalog/public";

export const MAX_OPEN_REPORTS = 5;

export function reportMistake(
  db: Database,
  userId: string,
  editionId: string,
  input: z.output<typeof ReportMistake>,
): Promise<{ ok: true }> {
  return db.transaction(async (tx) => {
    const [edition] = await tx
      .select({ id: eventEdition.id })
      .from(eventEdition)
      .where(and(eq(eventEdition.id, editionId), publicEdition));
    if (!edition) throw notFound("Race");
    // Per-user lock so parallel reports cannot slip past the limits.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 1))`);
    const mine = and(eq(raceReport.reportedBy, userId), eq(raceReport.status, "open"));
    if ((await tx.$count(raceReport, and(mine, eq(raceReport.editionId, editionId)))) > 0)
      throw new AppError("conflict", "You already reported this race. We are still looking at it.");
    if ((await tx.$count(raceReport, mine)) >= MAX_OPEN_REPORTS)
      throw new AppError(
        "conflict",
        `You already have ${MAX_OPEN_REPORTS} reports waiting. Wait for some to be reviewed first.`,
      );
    await tx.insert(raceReport).values({
      editionId,
      reportedBy: userId,
      text: input.text,
      createdBy: userId,
      updatedBy: userId,
    });
    return { ok: true };
  });
}

export async function reportQueue(
  db: Database,
  query: z.output<typeof ReportQuery>,
): Promise<Page<RaceReport>> {
  const where = eq(raceReport.status, query.status);
  const order =
    query.status === "open"
      ? [asc(raceReport.createdAt), asc(raceReport.id)]
      : [desc(raceReport.createdAt), desc(raceReport.id)];
  const [rows, total] = await Promise.all([
    db
      .select({ report: raceReport, title: eventEdition.title })
      .from(raceReport)
      .innerJoin(eventEdition, eq(eventEdition.id, raceReport.editionId))
      .where(where)
      .orderBy(...order)
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.$count(raceReport, where),
  ]);
  return {
    items: rows.map(({ report: r, title }) => ({
      id: r.id,
      editionId: r.editionId,
      editionTitle: title,
      text: r.text,
      status: r.status,
      note: r.note,
      createdAt: r.createdAt.toISOString(),
    })),
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}

export function closeReport(
  db: Database,
  actorId: string,
  id: string,
  input: z.output<typeof CloseReport>,
): Promise<{ ok: true }> {
  return db.transaction(async (tx) => {
    const [found] = await tx.select().from(raceReport).where(eq(raceReport.id, id)).for("update");
    if (!found) throw notFound("Report");
    if (found.status !== "open") throw new AppError("conflict", "This report is already closed");
    const [edition] = await tx
      .select()
      .from(eventEdition)
      .where(eq(eventEdition.id, found.editionId));
    if (!edition) throw new Error("report without a race");
    const closed = { status: input.outcome, note: input.note ?? null };
    await tx
      .update(raceReport)
      .set({ ...closed, updatedBy: actorId })
      .where(eq(raceReport.id, id));
    await recordAudit(tx, {
      actorId,
      action: "reviewed",
      entityType: "race_report",
      entityId: id,
      parentId: found.editionId,
      before: found,
      after: { ...found, ...closed },
    });
    await recordEvent(tx, {
      type: "race.report.closed",
      actorUserId: actorId,
      affectedUserIds: [found.reportedBy],
      payload: {
        reportId: id,
        editionTitle: edition.title,
        editionSlug:
          edition.publishStatus === "published" && !edition.deletedAt ? edition.slug : null,
        outcome: input.outcome,
        note: closed.note,
      },
    });
    return { ok: true };
  });
}
