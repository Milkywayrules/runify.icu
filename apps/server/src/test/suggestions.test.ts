import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { eventEdition, platformSetting } from "@runify/db";
import type { AdminSuggestion, EditionDetail, Page, Suggestion } from "@runify/validation";
import { adminPath, people, publishedEdition, recorded } from "./fixtures";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

const form = (n: number) => ({
  eventName: `Imaginary Run ${n}`,
  link: "https://example.com/imaginary",
});
const submit = (cookie: string, body: unknown = form(1)) =>
  h.call<Suggestion>("POST", "/api/race/suggestions", { cookie, body });
const review = (cookie: string, id: string, action: string, body?: unknown) =>
  h.call<AdminSuggestion>("POST", adminPath(`/suggestions/${id}/${action}`), {
    cookie,
    body: body ?? {},
  });

describe("submitting", () => {
  test("lands as submitted and shows in the runner's own list, newest first", async () => {
    const { runner } = await people(h);
    const other = await h.signIn("other@example.com");
    await submit(runner.cookie, form(1));
    await submit(runner.cookie, { ...form(2), sport: "triathlon", city: "Bali" });
    await submit(other.cookie, form(3));

    const own = await h.call<Suggestion[]>("GET", "/api/race/suggestions", {
      cookie: runner.cookie,
    });
    expect(own.body.map((s) => s.eventName)).toEqual(["Imaginary Run 2", "Imaginary Run 1"]);
    expect(own.body[0]).toMatchObject({
      workflowStatus: "submitted",
      sport: "triathlon",
      editionSlug: null,
    });
    expect((await h.call("GET", "/api/race/suggestions")).status).toBe(401);
  });

  test("an invalid link is rejected before anything is stored", async () => {
    const { runner } = await people(h);
    const res = await submit(runner.cookie, {
      eventName: "Imaginary Run",
      link: "ftp://example.com",
    });
    expect(res.status).toBe(400);
  });

  test("the platform switch turns suggestions off", async () => {
    const { runner } = await people(h);
    await h.db.insert(platformSetting).values({
      key: "suggestionsEnabled",
      value: false,
      createdBy: runner.id,
      updatedBy: runner.id,
    });
    const res = await submit(runner.cookie);
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      error: { code: "forbidden", message: expect.stringContaining("off") },
    });
  });

  test("ten open suggestions is the limit, and parallel submits cannot exceed it", async () => {
    const { runner } = await people(h);
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) => submit(runner.cookie, form(i))),
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(10);
    expect(results.filter((r) => r.status === 409)).toHaveLength(2);
  });
});

describe("reviewing", () => {
  test("only race admins see the queue, oldest first, and may filter by status", async () => {
    const { admin, runner } = await people(h);
    const first = (await submit(runner.cookie, form(1))).body;
    await submit(runner.cookie, form(2));
    await review(admin.cookie, first.id, "start-review");

    expect((await h.call("GET", adminPath("/suggestions"), { cookie: runner.cookie })).status).toBe(
      403,
    );
    const queue = await h.call<Page<AdminSuggestion>>("GET", adminPath("/suggestions"), {
      cookie: admin.cookie,
    });
    expect(queue.body.items.map((s) => s.eventName)).toEqual([
      "Imaginary Run 1",
      "Imaginary Run 2",
    ]);
    expect(queue.body.items[0]?.suggestedBy).toMatchObject({
      id: runner.id,
      email: "runner@example.com",
    });
    const inReview = await h.call<Page<AdminSuggestion>>(
      "GET",
      adminPath("/suggestions?status=in_review"),
      { cookie: admin.cookie },
    );
    expect(inReview.body.total).toBe(1);
  });

  test("accepting without an edition creates a draft with the official link and tells the runner", async () => {
    const { admin, runner } = await people(h);
    const sent = (await submit(runner.cookie, { ...form(1), city: "Bali", sport: "duathlon" }))
      .body;
    await review(admin.cookie, sent.id, "start-review");
    const accepted = await review(admin.cookie, sent.id, "accept", {
      reviewNote: "Verified with the organizer",
    });
    expect(accepted.body).toMatchObject({
      workflowStatus: "accepted",
      reviewNote: "Verified with the organizer",
    });

    const edition = await h.call<EditionDetail>(
      "GET",
      adminPath(`/editions/${accepted.body.editionId}`),
      { cookie: admin.cookie },
    );
    expect(edition.body).toMatchObject({
      title: "Imaginary Run 1",
      sport: "duathlon",
      city: "Bali",
      publishStatus: "draft",
      links: [{ kind: "official", url: "https://example.com/imaginary" }],
    });
    const [event] = await recorded(h);
    expect(event).toMatchObject({
      type: "race.suggestion.reviewed",
      affectedUserIds: [runner.id],
      payload: {
        outcome: "accepted",
        reviewNote: "Verified with the organizer",
        editionSlug: null,
      },
    });
  });

  test("accepting into an existing edition adds nothing and reveals its slug once public", async () => {
    const { admin, runner } = await people(h);
    const existing = await publishedEdition(h, admin.cookie, { title: "Existing Run" });
    const sent = (await submit(runner.cookie)).body;
    await review(admin.cookie, sent.id, "accept", { editionId: existing.id });

    expect(await h.db.$count(eventEdition)).toBe(1);
    const own = await h.call<Suggestion[]>("GET", "/api/race/suggestions", {
      cookie: runner.cookie,
    });
    expect(own.body[0]).toMatchObject({ workflowStatus: "accepted", editionSlug: "existing-run" });
    const missing = await review(
      admin.cookie,
      (await submit(runner.cookie, form(2))).body.id,
      "accept",
      {
        editionId: "019b0000-0000-7000-8000-000000000000",
      },
    );
    expect(missing.status).toBe(404);
  });

  test("rejecting needs a reason", async () => {
    const { admin, runner } = await people(h);
    const sent = (await submit(runner.cookie)).body;
    expect((await review(admin.cookie, sent.id, "reject", {})).status).toBe(400);
    const rejected = await review(admin.cookie, sent.id, "reject", {
      reviewNote: "Already listed elsewhere",
    });
    expect(rejected.body.workflowStatus).toBe("rejected");
    expect((await recorded(h))[0]?.payload).toMatchObject({
      outcome: "rejected",
      reviewNote: "Already listed elsewhere",
    });
  });

  test("states only move forward", async () => {
    const { admin, runner } = await people(h);
    const sent = (await submit(runner.cookie)).body;
    expect((await review(admin.cookie, sent.id, "start-review")).status).toBe(200);
    expect((await review(admin.cookie, sent.id, "start-review")).status).toBe(409);
    await review(admin.cookie, sent.id, "reject", { reviewNote: "Not a real race" });
    for (const action of ["start-review", "accept", "reject"])
      expect(
        (await review(admin.cookie, sent.id, action, { reviewNote: "again please" })).status,
      ).toBe(409);
  });

  test("two admins deciding at once produce one decision and one draft", async () => {
    const { admin, runner } = await people(h);
    const second = await h.signIn("second@example.com", ["race_admin"]);
    const sent = (await submit(runner.cookie)).body;
    const results = await Promise.all([
      review(admin.cookie, sent.id, "accept"),
      review(second.cookie, sent.id, "accept"),
      review(second.cookie, sent.id, "reject", { reviewNote: "Nope, sorry" }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect(await recorded(h)).toHaveLength(1);
    expect(await h.db.$count(eventEdition)).toBeLessThanOrEqual(1);
  });
});
