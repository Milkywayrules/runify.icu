import { afterAll, beforeEach, expect, test } from "bun:test";
import { eventEdition, scheduleEntry, user } from "@runify/db";
import type { EditionListItem, Page } from "@runify/validation";
import { DEV_PASSWORD, seedDev } from "../cli/seed-dev";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

test("seeding twice changes nothing the second time, and the seeded password signs in", async () => {
  await seedDev(h.db);
  const counts = async () => [
    await h.db.$count(user),
    await h.db.$count(eventEdition),
    await h.db.$count(scheduleEntry),
  ];
  const first = await counts();
  await seedDev(h.db);
  expect(await counts()).toEqual(first);
  expect(first).toEqual([3, 13, 7]);

  const login = await h.call("POST", "/api/auth/sign-in/email", {
    body: { email: "curator@runify.test", password: DEV_PASSWORD },
  });
  expect(login.status).toBe(200);
  const me = await h.call<{ roles: string[] }>("GET", "/api/account/me", { cookie: login.cookie });
  expect(me.body.roles).toEqual(["runner", "race_admin"]);

  const catalog = await h.call<Page<EditionListItem>>(
    "GET",
    "/api/race/catalog?includePast=true&pageSize=50",
  );
  expect(catalog.body.items.map((i) => i.title)).not.toContain("Bukit Teh Ultra 2027");
  expect(catalog.body.total).toBe(12);
});
