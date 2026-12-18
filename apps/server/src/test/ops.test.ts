import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import type { Page, PlatformSettings, UserSummary } from "@runify/validation";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

const boss = () => h.signIn("boss@example.com", ["runner", "platform_super_admin"]);

describe("access", () => {
  test("ops belongs to the super-admin alone; race admins get nothing from it", async () => {
    const editor = await h.signIn("editor@example.com", ["runner", "race_admin"]);
    const { cookie } = await boss();
    expect((await h.call("GET", "/api/ops/users")).status).toBe(401);
    for (const path of ["/api/ops/users", "/api/ops/settings"])
      expect((await h.call("GET", path, { cookie: editor.cookie })).status).toBe(403);
    expect((await h.call("GET", "/api/ops/users", { cookie })).status).toBe(200);
    expect(
      (
        await h.call("PUT", `/api/ops/users/${editor.id}/roles`, {
          cookie: editor.cookie,
          body: { roles: ["platform_super_admin"] },
        })
      ).status,
    ).toBe(403);
  });
});

describe("users and roles", () => {
  test("lists with search and role filters, roles included", async () => {
    const { cookie } = await boss();
    await h.signIn("maya.runner@example.com");
    await h.signIn("editor@example.com", ["runner", "race_admin"]);

    const all = await h.call<Page<UserSummary>>("GET", "/api/ops/users", { cookie });
    expect(all.body.total).toBe(3);
    const editors = await h.call<Page<UserSummary>>("GET", "/api/ops/users?role=race_admin", {
      cookie,
    });
    expect(editors.body.items.map((u) => u.email)).toEqual(["editor@example.com"]);
    expect(editors.body.items[0]).toMatchObject({
      roles: ["runner", "race_admin"],
      emailVerified: true,
    });
    const found = await h.call<Page<UserSummary>>("GET", "/api/ops/users?q=maya", { cookie });
    expect(found.body.items.map((u) => u.email)).toEqual(["maya.runner@example.com"]);
    expect(
      (await h.call<Page<UserSummary>>("GET", "/api/ops/users?q=%25", { cookie })).body.total,
    ).toBe(0);
  });

  test("roles are replaced, unknown users 404, and the last super-admin stays", async () => {
    const { id, cookie } = await boss();
    const target = await h.signIn("target@example.com");
    const set = (userId: string, roles: string[]) =>
      h.call<UserSummary>("PUT", `/api/ops/users/${userId}/roles`, { cookie, body: { roles } });

    const granted = await set(target.id, ["runner", "race_admin"]);
    expect(granted.body.roles).toEqual(["runner", "race_admin"]);
    expect((await set(target.id, ["runner"])).body.roles).toEqual(["runner"]);
    expect((await set("019b0000-0000-7000-8000-000000000000", ["runner"])).status).toBe(404);
    expect((await set(id, ["runner"])).status).toBe(409);
    expect((await set(target.id, ["admin"])).status).toBe(400);
  });
});

describe("settings", () => {
  test("default on, then stored switches persist", async () => {
    const { cookie } = await boss();
    const read = () => h.call<PlatformSettings>("GET", "/api/ops/settings", { cookie });
    expect((await read()).body).toEqual({ signupsEnabled: true, suggestionsEnabled: true });
    const put = await h.call<PlatformSettings>("PUT", "/api/ops/settings", {
      cookie,
      body: { signupsEnabled: false, suggestionsEnabled: true },
    });
    expect(put.body).toEqual({ signupsEnabled: false, suggestionsEnabled: true });
    expect((await read()).body.signupsEnabled).toBe(false);
    expect(
      (await h.call("PUT", "/api/ops/settings", { cookie, body: { signupsEnabled: false } }))
        .status,
    ).toBe(400);
  });
});
