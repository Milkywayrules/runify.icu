import {
  account,
  categoryRow,
  type Database,
  eventEdition,
  SYSTEM_ACTOR_ID,
  scheduleEntry,
  user,
} from "@runify/db";
import type { CreateCategoryRow, CreateEdition, Role } from "@runify/validation";
import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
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
}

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
        feeMin: 600_000,
        benefits: ["Race jersey", "Finisher medal", "Insurance", "Photo"],
      },
      { name: "10K", distanceMeters: 10_000, feeMin: 400_000 },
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
];

/** Which rows the dev runner has saved: [edition slug, row name]. They sit a week apart on purpose. */
const RUNNER_ENTRIES = [
  ["kabut-pagi-duathlon-2027", "Standard"],
  ["senja-lereng-trail-2027", "10K"],
] as const;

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
    await db.insert(categoryRow).values(
      sample.rows.map((row) => ({
        ...row,
        editionId: edition.id,
        distanceMeters: row.legs
          ? row.legs.reduce((sum, leg) => sum + leg.distanceMeters, 0)
          : row.distanceMeters,
        publishStatus: status,
        ...audit,
      })),
    );
  }
}

async function seedSchedule(db: Database, runnerId: string) {
  for (const [slug, rowName] of RUNNER_ENTRIES) {
    const [row] = await db
      .select({ id: categoryRow.id })
      .from(categoryRow)
      .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId))
      .where(and(eq(eventEdition.slug, slug), eq(categoryRow.name, rowName)));
    if (!row) continue;
    await db
      .insert(scheduleEntry)
      .values({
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
