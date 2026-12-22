import { type Database, type Executor, eventEdition } from "@runify/db";
import {
  type ImportCheck,
  type ImportCreateBody,
  type ImportDuplicate,
  type ImportRace,
  type ImportResult,
  importProblems,
  type PublishStatus,
} from "@runify/validation";
import { eq, isNull } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";
import { AppError } from "../../../lib/errors";
import { recordAudit } from "../../history";
import { insertEdition } from "./editions";
import { syncFees } from "./phases";
import { insertRow } from "./rows";

interface Known {
  id: string | null;
  fileIndex: number | null;
  title: string;
  startDate: string | null;
  publishStatus: PublishStatus | null;
  year: string | null;
  key: string;
  source: string | null;
}

const titleKey = (title: string) =>
  title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const sourceKey = (url: string) => url.trim().toLowerCase().replace(/#.*$/, "").replace(/\/+$/, "");

const known = (
  title: string,
  startDate: string | null,
  month: string | null,
  source: string | null,
  rest: Pick<Known, "id" | "fileIndex" | "publishStatus">,
): Known => ({
  ...rest,
  title,
  startDate,
  year: (startDate ?? month)?.slice(0, 4) ?? null,
  key: titleKey(title),
  source: source ? sourceKey(source) : null,
});

function duplicatesOf(race: Known, others: Known[]): ImportDuplicate[] {
  const found: ImportDuplicate[] = [];
  for (const other of others) {
    const sameYear = !race.year || !other.year || race.year === other.year;
    const reason =
      race.key === other.key && sameYear
        ? "same title"
        : race.source && race.source === other.source
          ? "same source"
          : null;
    if (reason)
      found.push({
        id: other.id,
        title: other.title,
        startDate: other.startDate,
        publishStatus: other.publishStatus,
        fileIndex: other.fileIndex,
        reason,
      });
  }
  return found;
}

interface Evaluated {
  check: ImportCheck;
  race: ImportRace | null;
}

/** Every check, repeated on each call: the server never trusts an earlier answer. */
async function evaluate(db: Executor, files: unknown[]): Promise<Evaluated[]> {
  const rows = await db
    .select({
      id: eventEdition.id,
      title: eventEdition.title,
      startDate: eventEdition.startDate,
      expectedMonth: eventEdition.expectedMonth,
      publishStatus: eventEdition.publishStatus,
      sourceUrl: eventEdition.sourceUrl,
    })
    .from(eventEdition)
    .where(isNull(eventEdition.deletedAt));
  const others = rows.map((r) =>
    known(r.title, r.startDate, r.expectedMonth, r.sourceUrl, {
      id: r.id,
      fileIndex: null,
      publishStatus: r.publishStatus,
    }),
  );

  return files.map((raw, index) => {
    const { race, problems } = importProblems(raw);
    const title =
      typeof (raw as { title?: unknown } | null)?.title === "string"
        ? (raw as { title: string }).title
        : `Race ${index + 1}`;
    const check: ImportCheck = {
      index,
      title,
      state: race ? "ready" : "wrong",
      problems,
      duplicates: [],
      categories: race?.categories?.length ?? 0,
      phases: race?.phases?.length ?? 0,
    };
    if (race) {
      const mine = known(
        race.title,
        race.startDate ?? null,
        race.expectedMonth ?? null,
        race.sourceUrl,
        {
          id: null,
          fileIndex: index,
          publishStatus: null,
        },
      );
      check.duplicates = duplicatesOf(mine, others);
      if (check.duplicates.length > 0) check.state = "duplicate";
      others.push(mine);
    }
    return { check, race };
  });
}

export async function checkImport(db: Database, races: unknown[]): Promise<ImportCheck[]> {
  return (await evaluate(db, races)).map((e) => e.check);
}

async function createRace(tx: Executor, actorId: string, race: ImportRace) {
  const { categories = [], phases = [], ...fields } = race;
  const edition = await insertEdition(
    tx,
    actorId,
    {
      ...fields,
      phases: phases.map((p) => ({
        id: uuidv7(),
        name: p.name,
        opensOn: p.opensOn,
        closesOn: p.closesOn ?? null,
        prices: [],
      })),
    },
    "import",
  );
  const rows = [];
  for (const category of categories)
    rows.push(await insertRow(tx, actorId, edition.id, category, "import", edition));
  if (phases.some((p) => p.prices?.length)) {
    const byName = new Map(rows.map((r) => [r.name.toLowerCase(), r.id]));
    const priced = edition.phases.map((phase, i) => ({
      ...phase,
      prices: (phases[i]?.prices ?? []).map((p) => ({
        categoryRowId: byName.get(p.category.toLowerCase()) as string,
        fee: p.fee ?? null,
        quota: p.quota ?? null,
      })),
    }));
    const [after] = await tx
      .update(eventEdition)
      .set({ phases: priced, updatedBy: actorId })
      .where(eq(eventEdition.id, edition.id))
      .returning();
    if (!after) throw new Error("edition vanished while importing");
    await recordAudit(tx, {
      actorId,
      source: "import",
      action: "updated",
      entityType: "event_edition",
      entityId: edition.id,
      before: edition,
      after,
    });
    await syncFees(tx, actorId, after, rows, { source: "import" });
  }
  return { id: edition.id, title: edition.title };
}

/** Drafts for exactly the chosen races, all or none. Never publishes. */
export function importRaces(
  db: Database,
  actorId: string,
  body: ImportCreateBody,
): Promise<ImportResult> {
  const chosen = [...new Set(body.chosen)].sort((a, b) => a - b);
  return db.transaction(async (tx) => {
    const all = await evaluate(tx, body.races);
    const wrong: Record<string, string> = {};
    const picked: ImportRace[] = [];
    for (const index of chosen) {
      const entry = all[index];
      if (!entry) throw new AppError("bad_request", `Race ${index + 1} is not in the file`);
      if (!entry.race)
        wrong[`races.${index}`] =
          `Race ${index + 1} is wrong: ${entry.check.problems[0]?.path} ${entry.check.problems[0]?.message}`;
      else picked.push(entry.race);
    }
    if (Object.keys(wrong).length > 0)
      throw new AppError(
        "bad_request",
        `Nothing was created: ${Object.keys(wrong).length === 1 ? "a chosen race is" : "chosen races are"} wrong. Fix the file and check it again.`,
        wrong,
      );
    const created: ImportResult["created"] = [];
    for (const race of picked) created.push(await createRace(tx, actorId, race));
    return { created };
  });
}
