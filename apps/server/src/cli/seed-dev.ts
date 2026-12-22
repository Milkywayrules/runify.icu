import {
  account,
  categoryRow,
  type Database,
  eventEdition,
  raceNotice,
  SYSTEM_ACTOR_ID,
  scheduleEntry,
  user,
} from "@runify/db";
import {
  type CreateCategoryRow,
  type CreateEdition,
  type Phase,
  phaseFees,
  phaseWindow,
  type Role,
} from "@runify/validation";
import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";
import { addDays, todayInJakarta } from "../lib/dates";
import { createRuntime } from "../lib/runtime";
import { grantRoles } from "../modules/account/rbac";

export const DEV_PASSWORD = "runify-dev-password";

const USERS: { email: string; name: string; roles: Role[] }[] = [
  {
    email: "admin@runify.test",
    name: "Dev Admin",
    roles: ["runner", "race_admin", "platform_super_admin"],
  },
  { email: "curator@runify.test", name: "Dev Curator", roles: ["runner", "race_admin"] },
  { email: "runner@runify.test", name: "Dev Runner", roles: ["runner"] },
];

const link = (path: string) => ({
  kind: "official" as const,
  label: "Official site",
  url: `https://example.com/${path}`,
});
const signup = (path: string) => ({
  kind: "registration" as const,
  label: "Registration",
  url: `https://example.com/${path}/register`,
});

interface Sample {
  slug: string;
  edition: Partial<CreateEdition> & Pick<CreateEdition, "title" | "sport">;
  publishStatus?: "draft" | "published";
  rows: (Partial<CreateCategoryRow> & { name: string })[];
  /** Prices by category name. */
  phases?: (Pick<Phase, "name" | "opensOn" | "closesOn"> & { prices: Record<string, number> })[];
  notice?: string;
}

const inDays = (days: number) => addDays(todayInJakarta(), days);

const SAMPLES: Sample[] = [
  {
    slug: "lintang-kota-marathon-2027",
    edition: {
      title: "Lintang Kota Marathon 2027",
      sport: "running",
      startDate: "2027-10-24",
      city: "Jakarta",
      province: "DKI Jakarta",
      venue: "Lapangan Contoh",
      organizerName: "Contoh Event Organizer",
      registrationOpensOn: "2027-03-01",
      registrationClosesOn: "2027-09-30",
      racePackStartsOn: "2027-10-21",
      racePackEndsOn: "2027-10-23",
      racePackVenue: "Hall A, Lapangan Contoh",
      racePackProxy: "allowed",
      racePackInfo:
        "Open 10:00 to 20:00 each day.\nBring your ID and the registration email. A helper also needs a signed letter and a copy of your ID.",
      links: [link("lintang-kota"), signup("lintang-kota")],
    },
    rows: [
      {
        name: "Full Marathon",
        distanceMeters: 42_195,
        feeMin: 650_000,
        feeMax: 850_000,
        startTime: "04:30",
        cutoffMinutes: 420,
        benefits: ["Race jersey", "Finisher medal", "Bib number", "Timing chip", "E-certificate"],
      },
      {
        name: "Half Marathon",
        distanceMeters: 21_097,
        feeMin: 450_000,
        startTime: "05:30",
        cutoffMinutes: 210,
      },
      {
        name: "10K",
        distanceMeters: 10_000,
        feeMin: 350_000,
        startTime: "06:00",
        benefits: ["Race jersey", "Finisher medal", "Bib number"],
      },
      { name: "5K Fun Run", distanceMeters: 5_000, feeMin: 200_000, startTime: "06:30" },
    ],
  },
  {
    slug: "karang-biru-triathlon-2027",
    edition: {
      title: "Karang Biru Triathlon 2027",
      sport: "triathlon",
      startDate: "2027-06-06",
      city: "Denpasar",
      province: "Bali",
      venue: "Pantai Contoh",
      registrationClosesOn: "2027-05-20",
      racePackStartsOn: "2027-06-04",
      racePackEndsOn: "2027-06-05",
      racePackVenue: "Pantai Contoh registration tent",
      racePackProxy: "not_allowed",
      racePackInfo: "Briefing at 16:00 on 5 June.\nBring your bike for check-in.",
      links: [link("karang-biru")],
    },
    rows: [
      {
        name: "Sprint",
        legs: [
          { discipline: "swim", distanceMeters: 750 },
          { discipline: "bike", distanceMeters: 20_000 },
          { discipline: "run", distanceMeters: 5_000 },
        ],
        feeMin: 900_000,
        startTime: "06:00",
        benefits: ["Finisher tee", "Finisher medal", "Timing chip", "Refreshments"],
      },
      {
        name: "Olympic",
        legs: [
          { discipline: "swim", distanceMeters: 1_500 },
          { discipline: "bike", distanceMeters: 40_000 },
          { discipline: "run", distanceMeters: 10_000 },
        ],
        feeMin: 1_400_000,
        startTime: "06:30",
      },
    ],
  },
  {
    slug: "kabut-pagi-duathlon-2027",
    edition: {
      title: "Kabut Pagi Duathlon 2027",
      sport: "duathlon",
      startDate: "2027-08-08",
      city: "Malang",
      province: "Jawa Timur",
      links: [link("kabut-pagi")],
    },
    rows: [
      {
        name: "Standard",
        legs: [
          { discipline: "run", distanceMeters: 5_000 },
          { discipline: "bike", distanceMeters: 20_000 },
          { discipline: "run", distanceMeters: 2_500 },
        ],
        feeMin: 500_000,
      },
    ],
  },
  {
    slug: "senja-lereng-trail-2027",
    edition: {
      title: "Senja Lereng Trail 2027",
      sport: "trail_running",
      startDate: "2027-08-15",
      endDate: "2027-08-16",
      city: "Yogyakarta",
      province: "DI Yogyakarta",
      registrationClosesOn: "2027-07-25",
      racePackStartsOn: "2027-08-13",
      racePackEndsOn: "2027-08-14",
      racePackVenue: "Balai Desa Contoh",
      links: [link("senja-lereng")],
    },
    rows: [
      {
        name: "21K",
        distanceMeters: 21_000,
        raceDate: "2027-08-16",
        feeMin: 600_000,
        benefits: ["Race jersey", "Finisher medal", "Insurance", "Photo"],
      },
      { name: "10K", distanceMeters: 10_000, raceDate: "2027-08-15", feeMin: 400_000 },
    ],
  },
  {
    slug: "fajar-danau-10k-2027",
    edition: {
      title: "Fajar Danau 10K 2027",
      sport: "running",
      startDate: "2027-04-18",
      city: "Medan",
      province: "Sumatera Utara",
      registrationOpensOn: "2027-01-15",
      registrationClosesOn: "2027-04-01",
      links: [link("fajar-danau")],
    },
    rows: [{ name: "10K", distanceMeters: 10_000, feeMin: 300_000, startTime: "05:45" }],
  },
  {
    slug: "pelabuhan-biru-night-run",
    edition: {
      title: "Pelabuhan Biru Night Run",
      sport: "running",
      city: "Surabaya",
      province: "Jawa Timur",
      links: [link("pelabuhan-biru")],
    },
    rows: [{ name: "7K", distanceMeters: 7_000, feeMin: 250_000 }],
  },
  {
    slug: "bukit-teh-ultra-2027",
    publishStatus: "draft",
    edition: {
      title: "Bukit Teh Ultra 2027",
      sport: "trail_running",
      startDate: "2027-11-06",
      city: "Bogor",
      province: "Jawa Barat",
    },
    rows: [{ name: "50K", distanceMeters: 50_000, feeMin: 1_100_000 }],
  },
  {
    slug: "gerhana-kota-half-marathon-2027",
    edition: {
      title: "Gerhana Kota Half Marathon 2027",
      sport: "running",
      startDate: "2027-02-21",
      city: "Semarang",
      province: "Jawa Tengah",
      eventStatus: "cancelled",
      links: [link("gerhana-kota")],
    },
    rows: [{ name: "Half Marathon", distanceMeters: 21_097, feeMin: 400_000 }],
  },
  // From here on dates count from the day of seeding, so something is always near.
  {
    slug: "angin-kota-marathon",
    edition: {
      title: "Angin Kota Marathon",
      sport: "running",
      startDate: inDays(62),
      city: "Bandung",
      province: "Jawa Barat",
      venue: "Alun-alun Contoh",
      organizerName: "Contoh Event Organizer",
      description:
        "A flat loop through the old town that starts before sunrise.\n\nWater every 2.5 km, and the last 5 km are closed to traffic.",
      racePackStartsOn: inDays(57),
      racePackEndsOn: inDays(61),
      racePackVenue: "Gedung Contoh, hall 2",
      racePackProxy: "allowed",
      racePackInfo: "Bring your ID. A friend also needs a signed letter and a copy of your ID.",
      links: [link("angin-kota"), signup("angin-kota")],
    },
    rows: [
      { name: "Marathon", distanceMeters: 42_195, startTime: "04:00", cutoffMinutes: 420 },
      {
        name: "Half Marathon",
        distanceMeters: 21_097,
        startTime: "05:00",
        cutoffMinutes: 210,
        racePackStartsOn: inDays(59),
        racePackEndsOn: inDays(61),
        benefits: ["Race jersey", "Finisher medal", "Timing chip"],
      },
      {
        name: "10K",
        distanceMeters: 10_000,
        startTime: "06:00",
        racePackStartsOn: inDays(60),
        racePackEndsOn: inDays(60),
      },
    ],
    phases: [
      {
        name: "Early bird",
        opensOn: inDays(-20),
        closesOn: inDays(3),
        prices: { Marathon: 600_000, "Half Marathon": 425_000, "10K": 275_000 },
      },
      {
        name: "Regular",
        opensOn: inDays(4),
        closesOn: inDays(40),
        prices: { Marathon: 750_000, "Half Marathon": 525_000, "10K": 350_000 },
      },
    ],
    notice: "The half marathon now starts at 05:00 instead of 05:30.",
  },
  {
    slug: "pasir-putih-half",
    edition: {
      title: "Pasir Putih Half",
      sport: "running",
      startDate: inDays(-1),
      city: "Makassar",
      province: "Sulawesi Selatan",
      links: [link("pasir-putih")],
    },
    rows: [{ name: "Half Marathon", distanceMeters: 21_097, feeMin: 375_000 }],
  },
  {
    slug: "lembah-hijau-10k",
    edition: {
      title: "Lembah Hijau 10K",
      sport: "running",
      startDate: inDays(-75),
      city: "Bogor",
      province: "Jawa Barat",
      links: [link("lembah-hijau")],
    },
    rows: [{ name: "10K", distanceMeters: 10_000, feeMin: 250_000 }],
  },
  {
    slug: "seribu-candi-marathon",
    edition: {
      title: "Seribu Candi Marathon",
      sport: "running",
      startDate: inDays(-430),
      city: "Magelang",
      province: "Jawa Tengah",
      links: [link("seribu-candi")],
    },
    rows: [{ name: "Marathon", distanceMeters: 42_195, feeMin: 700_000 }],
  },
  {
    slug: "puncak-awan-ultra",
    edition: {
      title: "Puncak Awan Ultra",
      sport: "trail_running",
      expectedMonth: inDays(560).slice(0, 7),
      city: "Batu",
      province: "Jawa Timur",
      links: [link("puncak-awan")],
    },
    rows: [{ name: "60K", distanceMeters: 60_000 }],
  },
];

/** What the dev runner has saved. The first two sit a week apart on purpose. */
const RUNNER_ENTRIES: {
  slug: string;
  row: string;
  set?: Partial<typeof scheduleEntry.$inferInsert>;
}[] = [
  { slug: "kabut-pagi-duathlon-2027", row: "Standard" },
  { slug: "senja-lereng-trail-2027", row: "10K" },
  { slug: "angin-kota-marathon", row: "Half Marathon", set: { priority: "A" } },
  { slug: "puncak-awan-ultra", row: "60K" },
  { slug: "pasir-putih-half", row: "Half Marathon", set: { runnerStatus: "registered" } },
  {
    slug: "lembah-hijau-10k",
    row: "10K",
    set: {
      runnerStatus: "completed",
      finishSeconds: 3_312,
      story: "Rain from the start, and still my fastest 10K.",
    },
  },
  {
    slug: "seribu-candi-marathon",
    row: "Marathon",
    set: { runnerStatus: "completed", finishSeconds: 16_265 },
  },
];

async function seedUsers(db: Database, passwordHash: string) {
  const ids = new Map<string, string>();
  for (const { email, name, roles } of USERS) {
    const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
    let id = existing?.id;
    if (!id) {
      const [created] = await db
        .insert(user)
        .values({ email, name, emailVerified: true })
        .returning({ id: user.id });
      id = created?.id as string;
      await db
        .insert(account)
        .values({ userId: id, accountId: id, providerId: "credential", password: passwordHash });
    }
    await grantRoles(db, id, roles, SYSTEM_ACTOR_ID);
    ids.set(email, id);
  }
  return ids;
}

async function seedCatalog(db: Database) {
  const audit = { createdBy: SYSTEM_ACTOR_ID, updatedBy: SYSTEM_ACTOR_ID };
  for (const sample of SAMPLES) {
    const status = sample.publishStatus ?? "published";
    const [edition] = await db
      .insert(eventEdition)
      .values({ ...sample.edition, slug: sample.slug, publishStatus: status, ...audit })
      .onConflictDoNothing()
      .returning({ id: eventEdition.id });
    if (!edition) continue;
    const rows = await db
      .insert(categoryRow)
      .values(
        sample.rows.map((row) => ({
          ...row,
          editionId: edition.id,
          distanceMeters: row.legs
            ? row.legs.reduce((sum, leg) => sum + leg.distanceMeters, 0)
            : row.distanceMeters,
          publishStatus: status,
          ...audit,
        })),
      )
      .returning();
    if (sample.notice)
      await db.insert(raceNotice).values({ editionId: edition.id, text: sample.notice, ...audit });
    if (sample.phases) await seedPhases(db, edition.id, sample.phases, rows);
  }
}

async function seedPhases(
  db: Database,
  editionId: string,
  named: NonNullable<Sample["phases"]>,
  rows: (typeof categoryRow.$inferSelect)[],
) {
  const phases = named.map(
    (phase): Phase => ({
      ...phase,
      id: uuidv7(),
      prices: rows.flatMap((row) => {
        const fee = phase.prices[row.name];
        return fee === undefined ? [] : [{ categoryRowId: row.id, fee, quota: null }];
      }),
    }),
  );
  await db
    .update(eventEdition)
    .set({ phases, ...phaseWindow(phases) })
    .where(eq(eventEdition.id, editionId));
  for (const row of rows)
    await db
      .update(categoryRow)
      .set(phaseFees(phases, row.id) ?? {})
      .where(eq(categoryRow.id, row.id));
}

async function seedSchedule(db: Database, runnerId: string) {
  for (const { slug, row: rowName, set } of RUNNER_ENTRIES) {
    const [row] = await db
      .select({ id: categoryRow.id })
      .from(categoryRow)
      .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId))
      .where(and(eq(eventEdition.slug, slug), eq(categoryRow.name, rowName)));
    if (!row) continue;
    await db
      .insert(scheduleEntry)
      .values({
        ...set,
        userId: runnerId,
        categoryRowId: row.id,
        createdBy: runnerId,
        updatedBy: runnerId,
      })
      .onConflictDoNothing();
  }
}

/** Safe to run repeatedly: existing users and sample races are left as they are. */
export async function seedDev(db: Database) {
  const ids = await seedUsers(db, await hashPassword(DEV_PASSWORD));
  await seedCatalog(db);
  await seedSchedule(db, ids.get("runner@runify.test") as string);
}

if (import.meta.main) {
  if (process.env.NODE_ENV === "production") {
    process.stderr.write("seed-dev refuses to run with NODE_ENV=production\n");
    process.exit(1);
  }
  const { db, logger } = createRuntime();
  await seedDev(db);
  logger.info(`seeded dev data; sign in as admin@runify.test / ${DEV_PASSWORD}`);
  await db.close();
}
