import { afterAll, afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { account, platformSetting, SYSTEM_ACTOR_ID, user } from "@runify/db";
import { createApp } from "../app";
import { loadEnv } from "../env";
import { createHarness } from "./harness";

const h = createHarness();
const ORIGIN = "http://localhost:3100";
const EMAIL = "maya@example.com";
const google = createApp({
  ...h,
  env: { ...h.env, GOOGLE_CLIENT_ID: "client", GOOGLE_CLIENT_SECRET: "secret" },
});
let network: ReturnType<typeof spyOn<typeof globalThis, "fetch">> | undefined;

beforeEach(h.reset);
afterEach(() => network?.mockRestore());
afterAll(h.close);

const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
const ask = (path: string, cookie = "", body?: object) =>
  google.handle(
    new Request(`${ORIGIN}${path}`, {
      method: body ? "POST" : "GET",
      headers: { origin: ORIGIN, cookie, "content-type": "application/json" },
      body: body && JSON.stringify(body),
    }),
  );

/** The whole round trip, with Google's answer played by the test. */
async function signInAs(profile: { email: string; email_verified: boolean }) {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const claims = { sub: "google-1", name: "Maya Putri", ...profile };
  network = spyOn(globalThis, "fetch").mockImplementation((async () =>
    Response.json({
      access_token: "access",
      refresh_token: "refresh",
      id_token: `${part({ alg: "RS256" })}.${part(claims)}.x`,
      token_type: "Bearer",
      expires_in: 3600,
    })) as unknown as typeof fetch);
  const start = await ask("/api/auth/sign-in/social", "", {
    provider: "google",
    callbackURL: "/my-races",
    errorCallbackURL: "/sign-in",
  });
  const { url } = (await start.json()) as { url: string };
  const there = new URL(url);
  expect(there.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/api/auth/callback/google`);
  const back = await ask(
    `/api/auth/callback/google?code=code&state=${there.searchParams.get("state")}`,
    cookiesOf(start),
  );
  return { location: back.headers.get("location") ?? "", cookie: cookiesOf(back) };
}
const rolesWith = async (cookie: string) => {
  const me = await ask("/api/account/me", cookie);
  return me.ok ? ((await me.json()) as { roles: string[] }).roles : null;
};

test("is offered only when it is set up", async () => {
  const off = await h.call("GET", "/api/account/sign-in-options");
  expect(off.body).toEqual({ google: false });
  expect(await (await ask("/api/account/sign-in-options")).json()).toEqual({ google: true });
  const half: Record<string, string | undefined> = {
    ...process.env,
    ...h.env,
    SERVER_PORT: "1",
    GOOGLE_CLIENT_ID: "client",
  };
  delete half.GOOGLE_CLIENT_SECRET;
  expect(() => loadEnv(half as unknown as Record<string, string>)).toThrow("GOOGLE_CLIENT_SECRET");
});

test("a new runner gets an account, and no key of Google is kept", async () => {
  const { location, cookie } = await signInAs({ email: EMAIL, email_verified: true });
  expect(location).toEndWith("/my-races");
  expect(await rolesWith(cookie)).toEqual(["runner"]);
  const [saved] = await h.db.select().from(account);
  expect(saved).toMatchObject({ accessToken: null, refreshToken: null, idToken: null });
  // Signing in again updates the same row.
  network?.mockRestore();
  expect(await rolesWith((await signInAs({ email: EMAIL, email_verified: true })).cookie)).toEqual([
    "runner",
  ]);
  const again = await h.db.select().from(account);
  expect(again).toHaveLength(1);
  expect(again[0]?.accessToken).toBeNull();
});

test("joins the account a runner already has", async () => {
  const before = await h.signIn(EMAIL);
  const { cookie } = await signInAs({ email: EMAIL, email_verified: true });
  expect(await rolesWith(cookie)).toEqual(["runner"]);
  const people = await h.db.select().from(user);
  expect(people.map((p) => p.id)).toEqual([before.id]);
});

test("joins nothing when either side has not confirmed the address", async () => {
  await h.call("POST", "/api/auth/sign-up/email", {
    body: { email: EMAIL, password: "a-long-password", name: "Squatter" },
  });
  const squatted = await signInAs({ email: EMAIL, email_verified: true });
  expect(squatted.location).toContain("/sign-in?error=account_not_linked");
  expect(await rolesWith(squatted.cookie)).toBeNull();

  network?.mockRestore();
  await h.signIn(EMAIL);
  const unproven = await signInAs({ email: EMAIL, email_verified: false });
  expect(unproven.location).toContain("/sign-in?error=");
  expect(await rolesWith(unproven.cookie)).toBeNull();
});

test("makes no account while sign-ups are paused", async () => {
  await h.db.insert(platformSetting).values({
    key: "signupsEnabled",
    value: false,
    createdBy: SYSTEM_ACTOR_ID,
    updatedBy: SYSTEM_ACTOR_ID,
  });
  const { location, cookie } = await signInAs({ email: EMAIL, email_verified: true });
  expect(location).toContain("/sign-in?error=SIGNUPS_PAUSED");
  expect(await rolesWith(cookie)).toBeNull();
  expect(await h.db.select().from(user)).toHaveLength(0);
});
