import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { user } from "@runify/db";
import { eq } from "drizzle-orm";
import { bootstrapSuperAdmin } from "../modules/account/bootstrap";
import { rolesOf, setRoles } from "../modules/account/rbac";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

const credentials = { email: "runner@example.com", password: "a-long-password" };
const signUp = () =>
  h.call("POST", "/api/auth/sign-up/email", { body: { ...credentials, name: "Runner" } });
const signIn = () => h.call("POST", "/api/auth/sign-in/email", { body: credentials });

describe("sign-in", () => {
  test("a password account gets no session until its email is verified", async () => {
    expect((await signUp()).cookie).toBe("");
    expect((await signIn()).status).toBe(403);

    const link = new URL(h.mailer.sent[0]?.action.url ?? "");
    await h.call("GET", link.pathname + link.search);
    const ok = await signIn();
    expect(ok.status).toBe(200);
    const me = await h.call<{ roles: string[] }>("GET", "/api/account/me", { cookie: ok.cookie });
    expect(me.body.roles).toEqual(["runner"]);
  });

  test("a magic link works once and names the new account", async () => {
    const { cookie } = await h.signIn("maya@example.com");
    const me = await h.call<{ name: string }>("GET", "/api/account/me", { cookie });
    expect(me.body.name).toBe("maya");

    const link = new URL(h.mailer.sent[0]?.action.url ?? "");
    expect((await h.call("GET", link.pathname + link.search)).cookie).not.toContain(
      "session_token",
    );
  });

  test("a squatter's password stops working once the owner signs in by magic link", async () => {
    await signUp();
    await h.signIn(credentials.email);
    expect((await signIn()).status).not.toBe(200);
  });

  test("password reset is mailed and replaces the password", async () => {
    await h.signIn(credentials.email);
    await h.call("POST", "/api/auth/request-password-reset", {
      body: { email: credentials.email, redirectTo: "/reset-password" },
    });
    const url = new URL(h.mailer.sent.at(-1)?.action.url ?? "");
    const token = url.pathname.split("/").at(-1);
    const reset = await h.call("POST", "/api/auth/reset-password", {
      body: { token, newPassword: credentials.password },
    });
    expect(reset.status).toBe(200);
    expect((await signIn()).status).toBe(200);
  });

  test("anonymous callers get a typed 401", async () => {
    const me = await h.call("GET", "/api/account/me");
    expect(me.status).toBe(401);
    expect(me.body).toMatchObject({ error: { code: "unauthenticated" } });
  });
});

describe("super-admin", () => {
  test("bootstrap creates one verified holder and then does nothing", async () => {
    expect(await bootstrapSuperAdmin(h.db, "Boss@Example.com")).toBe("created");
    expect(await bootstrapSuperAdmin(h.db, "other@example.com")).toBe("already-bootstrapped");
    const [boss] = await h.db.select().from(user).where(eq(user.email, "boss@example.com"));
    expect(boss?.emailVerified).toBe(true);
    expect(await rolesOf(h.db, boss?.id ?? "")).toContain("platform_super_admin");
  });

  test("bootstrap strips credentials an unverified squatter left on the address", async () => {
    await signUp();
    await bootstrapSuperAdmin(h.db, credentials.email);
    expect((await signIn()).status).toBe(401);
  });

  test("the last holder cannot be demoted, not even by two requests at once", async () => {
    const a = await h.signIn("a@example.com", ["platform_super_admin"]);
    const b = await h.signIn("b@example.com", ["platform_super_admin"]);
    const results = await Promise.allSettled([
      setRoles(h.db, a.id, [], b.id),
      setRoles(h.db, b.id, [], a.id),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  });
});
