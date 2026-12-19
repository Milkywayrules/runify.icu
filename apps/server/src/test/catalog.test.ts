import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import type { CategoryRow, EditionDetail, EditionListItem, Page } from "@runify/validation";
import { slugify } from "../modules/race/catalog/slug";
import { adminPath, changesOf, officialLink, people, publishedEdition, recorded } from "./fixtures";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

const catalog = (query = "") => h.call<Page<EditionListItem>>("GET", `/api/race/catalog${query}`);
const titles = async (query = "") => (await catalog(query)).body.items.map((i) => i.title);

describe("public visibility", () => {
  test("only published, undeleted editions and published rows are public", async () => {
    const { admin } = await people(h);
    const shown = await publishedEdition(h, admin.cookie, { title: "Shown Run" }, [
      { name: "Published row" },
      { name: "Secret row" },
    ]);
    const secret = shown.rows[1] as CategoryRow;
    await h.call("PUT", adminPath(`/rows/${secret.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "unpublished" },
    });
    const draft = await h.call<EditionDetail>("POST", adminPath("/editions"), {
      cookie: admin.cookie,
      body: { title: "Draft Run", sport: "running" },
    });

    expect(await titles()).toEqual(["Shown Run"]);
    const list = await catalog();
    expect(list.body.items[0]?.rowNames).toEqual(["Published row"]);
    const detail = await h.call<EditionDetail>("GET", "/api/race/catalog/shown-run");
    expect(detail.body.rows.map((r) => r.name)).toEqual(["Published row"]);
    expect((await h.call("GET", `/api/race/catalog/${draft.body.slug}`)).status).toBe(404);

    await h.call("PUT", adminPath(`/editions/${shown.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "unpublished" },
    });
    expect(await titles()).toEqual([]);
    expect((await h.call("GET", "/api/race/catalog/shown-run")).status).toBe(404);
  });

  test("the admin sees drafts and every row", async () => {
    const { admin } = await people(h);
    const made = await h.call<EditionDetail>("POST", adminPath("/editions"), {
      cookie: admin.cookie,
      body: { title: "Draft Run", sport: "running" },
    });
    await h.call("POST", adminPath(`/editions/${made.body.id}/rows`), {
      cookie: admin.cookie,
      body: { name: "Draft row" },
    });
    const detail = await h.call<EditionDetail>("GET", adminPath(`/editions/${made.body.id}`), {
      cookie: admin.cookie,
    });
    expect(detail.body.rows).toHaveLength(1);
    const list = await h.call<Page<EditionListItem>>(
      "GET",
      adminPath("/editions?publishStatus=draft"),
      {
        cookie: admin.cookie,
      },
    );
    expect(list.body.items.map((i) => i.title)).toEqual(["Draft Run"]);
  });
});

describe("role matrix", () => {
  test("race admin routes need race_admin, and only that", async () => {
    const { admin, runner } = await people(h);
    const boss = await h.signIn("boss@example.com", ["platform_super_admin", "runner"]);
    const path = adminPath("/editions");
    expect((await h.call("GET", path)).status).toBe(401);
    expect((await h.call("GET", path, { cookie: runner.cookie })).status).toBe(403);
    expect((await h.call("GET", path, { cookie: boss.cookie })).status).toBe(403);
    expect(
      (
        await h.call("POST", path, {
          cookie: boss.cookie,
          body: { title: "Nope Run", sport: "running" },
        })
      ).status,
    ).toBe(403);
    expect((await h.call("GET", path, { cookie: admin.cookie })).status).toBe(200);
  });
});

describe("slugs", () => {
  test("derive from the title, stay unique, and freeze once published", async () => {
    const { admin } = await people(h);
    const create = (title: string) =>
      h.call<EditionDetail>("POST", adminPath("/editions"), {
        cookie: admin.cookie,
        body: { title, sport: "running", links: [officialLink] },
      });
    const first = (await create("Pagi Hari 10K")).body;
    const second = (await create("Pagi Hari 10K")).body;
    expect([first.slug, second.slug]).toEqual(["pagi-hari-10k", "pagi-hari-10k-2"]);

    const renamed = await h.call<EditionDetail>("PATCH", adminPath(`/editions/${first.id}`), {
      cookie: admin.cookie,
      body: { title: "Sore Hari 10K" },
    });
    expect(renamed.body.slug).toBe("sore-hari-10k");

    await h.call("PUT", adminPath(`/editions/${first.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "published" },
    });
    const later = await h.call<EditionDetail>("PATCH", adminPath(`/editions/${first.id}`), {
      cookie: admin.cookie,
      body: { title: "Malam Hari 10K" },
    });
    expect(later.body.slug).toBe("sore-hari-10k");
    expect(slugify("Ünïcode & Çafé!")).toBe("unicode-cafe");
  });
});

describe("publish gate", () => {
  test("needs a link on the edition or on a row, and cannot lose the last one", async () => {
    const { admin } = await people(h);
    const made = (
      await h.call<EditionDetail>("POST", adminPath("/editions"), {
        cookie: admin.cookie,
        body: { title: "Linkless Run", sport: "running" },
      })
    ).body;
    const publish = (id = made.id) =>
      h.call("PUT", adminPath(`/editions/${id}/publish-status`), {
        cookie: admin.cookie,
        body: { publishStatus: "published" },
      });
    expect((await publish()).status).toBe(400);

    const withRow = await h.call<EditionDetail>("POST", adminPath(`/editions/${made.id}/rows`), {
      cookie: admin.cookie,
      body: { name: "5K", links: [officialLink] },
    });
    const row = withRow.body.rows[0] as CategoryRow;
    expect((await publish()).status).toBe(200);

    const stripped = await h.call("PATCH", adminPath(`/rows/${row.id}`), {
      cookie: admin.cookie,
      body: { links: [] },
    });
    expect(stripped.status).toBe(400);
    const after = await h.call<EditionDetail>("GET", adminPath(`/editions/${made.id}`), {
      cookie: admin.cookie,
    });
    expect(after.body.rows[0]?.links).toHaveLength(1);
  });

  test("a row needs a link of its own or from its edition", async () => {
    const { admin } = await people(h);
    const made = (
      await h.call<EditionDetail>("POST", adminPath("/editions"), {
        cookie: admin.cookie,
        body: { title: "Bare Run", sport: "running" },
      })
    ).body;
    const row = (
      await h.call<EditionDetail>("POST", adminPath(`/editions/${made.id}/rows`), {
        cookie: admin.cookie,
        body: { name: "5K" },
      })
    ).body.rows[0] as CategoryRow;
    const publishRow = () =>
      h.call("PUT", adminPath(`/rows/${row.id}/publish-status`), {
        cookie: admin.cookie,
        body: { publishStatus: "published" },
      });
    expect((await publishRow()).status).toBe(400);
    await h.call("PATCH", adminPath(`/editions/${made.id}`), {
      cookie: admin.cookie,
      body: { links: [officialLink] },
    });
    expect((await publishRow()).status).toBe(200);
  });

  test("a draft cannot be unpublished", async () => {
    const { admin } = await people(h);
    const made = (
      await h.call<EditionDetail>("POST", adminPath("/editions"), {
        cookie: admin.cookie,
        body: { title: "Never Listed", sport: "running" },
      })
    ).body;
    const res = await h.call("PUT", adminPath(`/editions/${made.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "unpublished" },
    });
    expect(res.status).toBe(409);
  });
});

describe("partial updates", () => {
  test("only the keys sent are touched; empty text clears; rules run on the merged record", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(h, admin.cookie, {
      title: "Patchy Run",
      venue: "Stadium",
      description: "Long text",
      startDate: "2099-06-10",
    });
    const patch = (body: unknown) =>
      h.call<EditionDetail>("PATCH", adminPath(`/editions/${made.id}`), {
        cookie: admin.cookie,
        body,
      });

    const city = await patch({ city: "Bandung" });
    expect(city.body).toMatchObject({
      city: "Bandung",
      venue: "Stadium",
      description: "Long text",
    });

    const cleared = await patch({ venue: "" });
    expect(cleared.body).toMatchObject({ venue: null, description: "Long text" });

    // endDate alone is checked against the stored startDate.
    const early = await patch({ endDate: "2099-06-01" });
    expect(early.status).toBe(400);
    expect(early.body).toMatchObject({ error: { fields: { endDate: expect.any(String) } } });
    expect((await patch({ endDate: "2099-06-11" })).body.endDate).toBe("2099-06-11");
  });

  test("legs decide the distance, and fee order is checked against the stored fee", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(h, admin.cookie, {}, [{ name: "Sprint", feeMin: 300_000 }]);
    const row = made.rows[0] as CategoryRow;
    const patch = (body: unknown) =>
      h.call<EditionDetail>("PATCH", adminPath(`/rows/${row.id}`), { cookie: admin.cookie, body });

    const legs = [
      { discipline: "swim", distanceMeters: 750 },
      { discipline: "bike", distanceMeters: 20_000 },
      { discipline: "run", distanceMeters: 5_000 },
    ];
    const res = await patch({ legs, distanceMeters: 1 });
    expect(res.body.rows[0]).toMatchObject({ distanceMeters: 25_750, feeMin: 300_000 });
    expect((await patch({ feeMax: 100_000 })).status).toBe(400);
  });
});

describe("deleting", () => {
  test("only unlisted items nobody saved can go", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie, { title: "Doomed Run" });
    const row = made.rows[0] as CategoryRow;
    const del = (path: string) => h.call("DELETE", adminPath(path), { cookie: admin.cookie });
    const unpublish = (path: string) =>
      h.call("PUT", adminPath(`${path}/publish-status`), {
        cookie: admin.cookie,
        body: { publishStatus: "unpublished" },
      });

    expect((await del(`/editions/${made.id}`)).status).toBe(409);
    await h.call("POST", "/api/race/schedule", {
      cookie: runner.cookie,
      body: { categoryRowId: row.id },
    });
    await unpublish(`/editions/${made.id}`);
    await unpublish(`/rows/${row.id}`);
    expect((await del(`/editions/${made.id}`)).status).toBe(409);
    expect((await del(`/rows/${row.id}`)).status).toBe(409);

    const loose = await publishedEdition(h, admin.cookie, { title: "Loose Run" });
    await unpublish(`/editions/${loose.id}`);
    expect((await del(`/editions/${loose.id}`)).body).toEqual({ ok: true });
    const gone = await h.call("GET", adminPath(`/editions/${loose.id}`), { cookie: admin.cookie });
    expect(gone.status).toBe(404);
  });
});

describe("catalog search", () => {
  test("filters, date window, wildcard escaping and ordering", async () => {
    const { admin } = await people(h);
    const make = (title: string, extra: Record<string, unknown>) =>
      publishedEdition(h, admin.cookie, { title, ...extra }, [
        { name: "Open", feeMin: 200_000, currency: "IDR" },
      ]);
    await make("Late Run", { startDate: "2099-09-01", city: "Bandung" });
    await make("Early Run", {
      startDate: "2099-03-01",
      endDate: "2099-03-02",
      city: "Jakarta",
      sport: "trail_running",
    });
    await make("Old Run", { startDate: "2020-01-01" });
    await make("Undated Run", { startDate: null, city: "Bandung", organizerName: "100% Club" });

    expect(await titles()).toEqual(["Early Run", "Late Run", "Undated Run"]);
    expect(await titles("?includePast=true")).toEqual([
      "Old Run",
      "Early Run",
      "Late Run",
      "Undated Run",
    ]);
    expect(await titles("?sort=title")).toEqual(["Early Run", "Late Run", "Undated Run"]);
    expect(await titles("?city=bandung")).toEqual(["Late Run", "Undated Run"]);
    expect(await titles("?sport=trail_running")).toEqual(["Early Run"]);
    expect(await titles("?from=2099-03&to=2099-03")).toEqual(["Early Run"]);
    expect(await titles("?from=2099-04")).toEqual(["Late Run"]);
    expect(await titles("?q=%25")).toEqual(["Undated Run"]);
    expect(await titles("?q=_")).toEqual([]);

    const page = await catalog("?pageSize=1&page=2");
    expect(page.body).toMatchObject({ total: 3, page: 2, pageSize: 1 });
    expect(page.body.items[0]).toMatchObject({
      rowNames: ["Open"],
      feeFrom: 200_000,
      currency: "IDR",
    });

    const cities = await h.call<string[]>("GET", "/api/race/catalog/cities");
    expect(cities.body).toEqual(["Bandung", "Jakarta"]);
  });
});

describe("change events", () => {
  test("a row edit reaches only active savers, with readable changes", async () => {
    const { admin, runner } = await people(h);
    const archived = await h.signIn("archived@example.com");
    await h.signIn("bystander@example.com");
    const made = await publishedEdition(h, admin.cookie, { title: "Watched Run" }, [
      { name: "Half", feeMin: 450_000, links: [officialLink] },
    ]);
    const row = made.rows[0] as CategoryRow;
    for (const who of [runner, archived]) {
      const saved = await h.call<{ id: string }>("POST", "/api/race/schedule", {
        cookie: who.cookie,
        body: { categoryRowId: row.id },
      });
      if (who === archived)
        await h.call("PATCH", `/api/race/schedule/${saved.body.id}`, {
          cookie: who.cookie,
          body: { hubVisibility: "archived" },
        });
    }

    await h.call("PATCH", adminPath(`/rows/${row.id}`), {
      cookie: admin.cookie,
      body: {
        feeMin: 500_000,
        description: "A very long description that is not quoted back",
        legs: [{ discipline: "run", distanceMeters: 21_097 }],
      },
    });
    const events = await recorded(h);
    expect(events).toHaveLength(1);
    const event = events[0];
    expect(event?.type).toBe("catalog.category_row.updated");
    expect(event?.affectedUserIds).toEqual([runner.id]);
    expect(event?.actorUserId).toBe(admin.id);
    expect(event?.payload).toMatchObject({ rowName: "Half", editionSlug: "watched-run" });
    const changes = changesOf(event);
    expect(changes).toEqual(
      expect.arrayContaining([
        { field: "Fee", before: "IDR 450,000", after: "IDR 500,000" },
        { field: "Description", before: null, after: "updated" },
        { field: "Legs", before: null, after: "Run 21.097 km" },
      ]),
    );
  });

  test("a save that changes nothing records nothing and does not touch the row", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie, { title: "Steady Run" });
    const row = made.rows[0] as CategoryRow;
    await h.call("POST", "/api/race/schedule", {
      cookie: runner.cookie,
      body: { categoryRowId: row.id },
    });

    const same = await h.call<EditionDetail>("PATCH", adminPath(`/editions/${made.id}`), {
      cookie: admin.cookie,
      body: { title: "Steady Run", city: "" },
    });
    await h.call("PATCH", adminPath(`/rows/${row.id}`), {
      cookie: admin.cookie,
      body: { name: row.name },
    });
    expect(same.body.updatedAt).toBe(made.updatedAt);
    expect(await recorded(h)).toEqual([]);
  });

  test("an edition change notifies each saver once, however many rows they saved", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie, { title: "Moving Run" }, [
      { name: "5K" },
      { name: "10K" },
    ]);
    for (const row of made.rows)
      await h.call("POST", "/api/race/schedule", {
        cookie: runner.cookie,
        body: { categoryRowId: row.id },
      });

    await h.call("PATCH", adminPath(`/editions/${made.id}`), {
      cookie: admin.cookie,
      body: { startDate: "2099-07-07", eventStatus: "postponed" },
    });
    const [event, ...rest] = await recorded(h);
    expect(rest).toEqual([]);
    expect(event?.type).toBe("catalog.event_edition.updated");
    expect(event?.affectedUserIds).toEqual([runner.id]);
    expect(changesOf(event)).toEqual([
      { field: "Start date", before: "2099-05-02", after: "2099-07-07" },
      { field: "Event status", before: "Scheduled", after: "Postponed" },
    ]);
  });

  test("unlisting a saved row is announced as a listing change", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie, { title: "Hidden Run" });
    const row = made.rows[0] as CategoryRow;
    await h.call("POST", "/api/race/schedule", {
      cookie: runner.cookie,
      body: { categoryRowId: row.id },
    });
    await h.call("PUT", adminPath(`/rows/${row.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "unpublished" },
    });
    const [event] = await recorded(h);
    expect(changesOf(event)).toEqual([
      { field: "Listing", before: "Published", after: "Unpublished" },
    ]);
  });
});

describe("race pack and benefits", () => {
  test("they are written by the admin and read publicly", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(
      h,
      admin.cookie,
      {
        title: "Pack Run",
        racePackStartsOn: "2099-04-30",
        racePackEndsOn: "2099-05-01",
        racePackVenue: "  Hall A ",
        racePackProxy: "allowed",
        racePackInfo: "Open 10:00 to 18:00\nBring your ID",
      },
      [{ name: "10K", benefits: ["Race jersey", " Finisher medal "] }],
    );
    const detail = await h.call<EditionDetail>("GET", `/api/race/catalog/${made.slug}`);
    expect(detail.body).toMatchObject({
      racePackStartsOn: "2099-04-30",
      racePackEndsOn: "2099-05-01",
      racePackVenue: "Hall A",
      racePackProxy: "allowed",
      racePackInfo: "Open 10:00 to 18:00\nBring your ID",
    });
    expect(detail.body.rows[0]?.benefits).toEqual(["Race jersey", "Finisher medal"]);

    const bare = await publishedEdition(h, admin.cookie, { title: "Bare Run" });
    expect(bare.racePackStartsOn).toBeNull();
    expect(bare.racePackProxy).toBeNull();
    expect(bare.rows[0]?.benefits).toEqual([]);
  });

  test("collection dates are checked against each other and the race", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(h, admin.cookie, {
      title: "Rules Run",
      startDate: "2099-05-02",
    });
    const patch = (body: unknown) =>
      h.call<EditionDetail>("PATCH", adminPath(`/editions/${made.id}`), {
        cookie: admin.cookie,
        body,
      });

    const orphan = await patch({ racePackEndsOn: "2099-05-01" });
    expect(orphan.status).toBe(400);
    expect(orphan.body).toMatchObject({
      error: { fields: { racePackStartsOn: expect.any(String) } },
    });
    const backwards = await patch({ racePackStartsOn: "2099-05-01", racePackEndsOn: "2099-04-30" });
    expect(backwards.body).toMatchObject({
      error: { fields: { racePackEndsOn: expect.any(String) } },
    });
    const late = await patch({ racePackStartsOn: "2099-05-03" });
    expect(late.status).toBe(400);
    expect((await patch({ racePackStartsOn: "2099-05-02" })).status).toBe(200);
    // The last day is the end date once there is one.
    expect((await patch({ endDate: "2099-05-04", racePackStartsOn: "2099-05-03" })).status).toBe(
      200,
    );
  });

  test("benefits must be trimmed, short, unique ignoring case, and at most 20", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(h, admin.cookie, {}, [{ name: "10K" }]);
    const row = made.rows[0] as CategoryRow;
    const patch = (benefits: unknown) =>
      h.call<EditionDetail>("PATCH", adminPath(`/rows/${row.id}`), {
        cookie: admin.cookie,
        body: { benefits },
      });
    expect((await patch(["Medal", "medal"])).status).toBe(400);
    expect((await patch([""])).status).toBe(400);
    expect((await patch(["x".repeat(61)])).status).toBe(400);
    expect((await patch(Array.from({ length: 21 }, (_, i) => `Item ${i}`))).status).toBe(400);
    expect((await patch(["Medal"])).body.rows[0]?.benefits).toEqual(["Medal"]);
  });

  test("savers are told about race pack and benefit changes", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie, { title: "Notify Run" });
    await h.call("POST", "/api/race/schedule", {
      cookie: runner.cookie,
      body: { categoryRowId: made.rows[0]?.id },
    });
    await h.call("PATCH", adminPath(`/editions/${made.id}`), {
      cookie: admin.cookie,
      body: {
        racePackStartsOn: "2099-04-30",
        racePackEndsOn: "2099-05-01",
        racePackVenue: "Hall A",
        racePackProxy: "not_allowed",
        racePackInfo: "Bring ID",
      },
    });
    await h.call("PATCH", adminPath(`/rows/${made.rows[0]?.id}`), {
      cookie: admin.cookie,
      body: { benefits: ["Race jersey", "Finisher medal"] },
    });
    const [edition, row] = await recorded(h);
    expect(edition?.affectedUserIds).toEqual([runner.id]);
    expect(changesOf(edition)).toEqual([
      { field: "Race pack collection from", before: null, after: "2099-04-30" },
      { field: "Race pack collection until", before: null, after: "2099-05-01" },
      { field: "Race pack venue", before: null, after: "Hall A" },
      { field: "Someone else can collect the race pack", before: null, after: "No" },
      { field: "Race pack details", before: null, after: "updated" },
    ]);
    expect(changesOf(row)).toEqual([
      { field: "Benefits", before: null, after: "Race jersey, Finisher medal" },
    ]);
  });
});
