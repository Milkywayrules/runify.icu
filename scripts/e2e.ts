/**
 * Walks the main path in a real browser against the production web build:
 *   bun run test:e2e
 *   E2E_SKIP_BUILD=1 bun run test:e2e   reuse the last build
 * On failure, screenshots of every open page land in test-results/.
 */
// biome-ignore-all lint/suspicious/noConsole: progress output of a command line script
import assert from "node:assert/strict";
import { type Browser, chromium, type Page } from "playwright-core";
import { DEV_PASSWORD } from "../apps/server/src/cli/seed-dev";
import { chromiumPath, mailLink, ORIGIN, startStack } from "./e2e/stack";

const RACE = "Ombak Pagi Triathlon 2027";
const SUGGESTION = "Senja Kampus 10K";
const RUNNER = { name: "Rani Runner", email: `rani-${Date.now()}@runify.test` };
const TIMEOUT = 8_000;

const problems: string[] = [];
let browser: Browser;

async function openPage(who: string, viewport = { width: 1280, height: 900 }): Promise<Page> {
  const context = await browser.newContext({ baseURL: ORIGIN, viewport });
  context.setDefaultTimeout(TIMEOUT);
  const page = await context.newPage();
  page.on("pageerror", (error) => problems.push(`${who} ${page.url()}: ${error.message}`));
  page.on("console", (message) => {
    // A refused request (401 when signed out, 409 at the publish gate) is logged by the browser.
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource"))
      problems.push(`${who} ${page.url()}: ${message.text()}`);
  });
  return page;
}

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const see = (page: Page, text: string | RegExp) => page.getByText(text).first().waitFor();

async function pick(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
async function pickDate(page: Page, label: string, value: string) {
  await page.getByLabel(label).fill(value);
  await page.getByLabel(label).press("Tab");
}
/** Steps of the race form, on a wide screen. */
async function openStep(page: Page, name: string) {
  await page
    .getByRole("navigation", { name: "Steps" })
    .getByRole("link", { name: new RegExp(`^${name}`) })
    .click();
  await page.getByRole("heading", { level: 2, name }).waitFor();
}
async function signIn(page: Page, email: string) {
  await page.goto("/sign-in?next=/races");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill(DEV_PASSWORD);
  await button(page, "Sign in with password").click();
  await page.waitForURL((url) => url.pathname === "/races");
}
/** Alerts travel through the outbox, so the page is reloaded until one arrives. */
async function inboxShows(page: Page, title: string, line: string) {
  for (let i = 0; i < 20; i++) {
    await page.goto("/inbox");
    await page.getByRole("heading", { name: "Inbox" }).waitFor();
    const item = page.getByRole("listitem").filter({ hasText: title }).filter({ hasText: line });
    if (
      await item
        .first()
        .waitFor({ timeout: 500 })
        .then(
          () => true,
          () => false,
        )
    )
      return;
  }
  throw new Error(`inbox never showed "${title}" with "${line}"`);
}

async function journey() {
  const guest = await openPage("guest");
  const runner = await openPage("runner", { width: 390, height: 844 });
  const curator = await openPage("curator");
  let feedUrl = "";

  const steps: [string, () => Promise<void>][] = [
    [
      "a visitor browses and reads a race without an account",
      async () => {
        const landing = await (await fetch(ORIGIN)).text();
        assert.match(landing, /Create account/);
        assert.match(landing, /Fajar Danau 10K 2027/, "the landing is server-rendered");
        const html = await (await fetch(`${ORIGIN}/races`)).text();
        assert.match(html, /Fajar Danau 10K 2027/, "the list is server-rendered");
        assert.equal((await fetch(`${ORIGIN}/races/no-such-race`)).status, 404);
        await guest.goto("/races");
        await guest.getByRole("link", { name: "Fajar Danau 10K 2027" }).click();
        await guest.getByRole("heading", { level: 1, name: "Fajar Danau 10K 2027" }).waitFor();
        await guest.getByRole("link", { name: "Add to my races" }).waitFor();
        await guest.getByRole("link", { name: "Dates", exact: true }).click();
        const layout = () =>
          guest
            .getByRole("radiogroup", { name: "Layout of the dates" })
            .getByRole("radio", { name: "Calendar" });
        await layout().press("Space");
        await guest.reload();
        await see(guest, "January 2027");
        assert.ok(await layout().isChecked(), "the layout is remembered");
      },
    ],
    [
      "the Google button leads to Google and back to this site",
      async () => {
        await guest.route("https://accounts.google.com/**", (route) => route.abort());
        await guest.goto("/sign-in?error=access_denied");
        await see(guest, "Signing in with Google was cancelled.");
        const asked = guest.waitForRequest(/^https:\/\/accounts\.google\.com\//);
        await button(guest, "Continue with Google").click();
        const { searchParams } = new URL((await asked).url());
        assert.equal(searchParams.get("redirect_uri"), `${ORIGIN}/api/auth/callback/google`);
      },
    ],
    [
      "a runner signs up and confirms by email",
      async () => {
        const since = Date.now();
        await runner.goto("/sign-up");
        await runner.getByLabel("Name").fill(RUNNER.name);
        await runner.getByLabel("Email").fill(RUNNER.email);
        await runner.getByRole("textbox", { name: "Password" }).fill(DEV_PASSWORD);
        await button(runner, "Create account").click();
        await see(runner, "Confirm your email");
        await runner.goto(await mailLink(RUNNER.email, since));
        await button(runner, RUNNER.name).waitFor();
        await see(runner, "Which race will be your first?");
        await see(runner, "0 of 4 done");
        await button(runner, "Show me around").click();
        await button(runner, "Next").click();
        await runner.getByRole("heading", { name: "Hear about changes" }).waitFor();
        await button(runner, "Back").click();
        await button(runner, "Skip").click();
        await runner.getByRole("dialog").waitFor({ state: "hidden" });
      },
    ],
    [
      "a race admin publishes a sprint triathlon, past the link gate",
      async () => {
        await signIn(curator, "curator@runify.test");
        await curator.goto("/admin/races/new");
        await curator.getByLabel("Title").fill(RACE);
        await pick(curator, "Sport", "Triathlon");
        await button(curator, "Create draft").click();
        await curator.getByRole("heading", { level: 1, name: RACE }).waitFor();

        await openStep(curator, "Date and place");
        await pickDate(curator, "Start date", "5 Jun 2027");
        await curator.getByRole("combobox", { name: "City or regency" }).fill("denpasar");
        await curator.getByRole("option", { name: /^Denpasar/ }).click();
        await see(curator, /^Saved \d\d:\d\d/);
        await curator.reload();
        await curator.getByRole("heading", { level: 2, name: "Date and place" }).waitFor();
        assert.equal(await curator.getByLabel("Start date").inputValue(), "5 Jun 2027");
        assert.equal(
          await curator.getByRole("combobox", { name: "Province" }).inputValue(),
          "Bali",
          "the city brings its province",
        );

        await openStep(curator, "Check and list");
        await button(curator, "Publish").click();
        await curator.getByRole("alert").filter({ hasText: /link/i }).waitFor();

        await openStep(curator, "Race pack");
        await pickDate(curator, "Collection starts", "3 Jun 2027");
        await pickDate(curator, "Collection ends", "4 Jun 2027");
        await curator.getByLabel("Collection venue").fill("Pantai Hall");

        await openStep(curator, "Distances");
        for (const name of ["Sprint", "Olympic"]) {
          await button(curator, "Add distance").click();
          const dialog = curator.getByRole("dialog");
          await dialog.getByRole("button", { name, exact: true }).click();
          await dialog.getByLabel("Benefits").fill("Finisher tee");
          await dialog.getByLabel("Benefits").press("Enter");
          await dialog.getByRole("button", { name: "Add distance" }).click();
          await dialog.waitFor({ state: "detached" });
        }
        await see(curator, "Swim 750 m · Bike 20 km · Run 5 km");

        await openStep(curator, "Registration");
        await button(curator, "Use phases").click();
        await curator.getByRole("combobox", { name: "Phase name" }).fill("Early bird");
        await pickDate(curator, "Opens", "1 Feb 2027");
        await pickDate(curator, "Closes", "28 Feb 2027");
        await curator.getByLabel("Sprint Price (IDR)").fill("750000");
        await curator.getByLabel("Olympic Price (IDR)").fill("950000");

        await openStep(curator, "Links");
        await button(curator, "Add a link").click();
        await curator.getByLabel("Link 1 address").fill("https://example.com/ombak");

        await openStep(curator, "Check and list");
        await button(curator, "Publish").click();
        await curator.getByRole("link", { name: "View public page" }).waitFor();

        await openStep(curator, "Distances");
        await see(curator, /IDR 750,000/);
        await button(curator, "Publish").first().click();
        await see(curator, "Everyone can see this distance");
      },
    ],
    [
      "the runner finds it, saves it and plans it",
      async () => {
        await runner.goto("/races?sport=triathlon");
        await runner.getByRole("link", { name: RACE }).click();
        for (const leg of ["Swim 750 m", "Bike 20 km", "Run 5 km"])
          await runner.getByRole("listitem").filter({ hasText: leg }).first().waitFor();
        const pack = runner.getByRole("region", { name: "Race pack" });
        await pack.getByText("3 to 4 Jun", { exact: true }).waitFor();
        await pack.getByText("Pantai Hall").waitFor();
        await runner
          .getByRole("region", { name: "Distances" })
          .getByText("Finisher tee")
          .first()
          .waitFor();
        await button(runner, "Add to my races").click();
        await see(runner, "In My races: Sprint");
        await pick(runner, "Status", "Registered");
        await pick(runner, "Priority", "A, my main race");
        await runner.getByLabel("My notes").fill("First triathlon");
        await runner.getByLabel("My notes").blur();
        await see(runner, /^Saved$/);
        await runner.reload();
        await see(runner, "First triathlon");
        assert.equal(
          await runner.getByRole("combobox", { name: "Status" }).inputValue(),
          "Registered",
        );
        assert.equal(
          await runner.getByRole("combobox", { name: "Priority" }).inputValue(),
          "A, my main race",
        );
      },
    ],
    [
      "the private calendar link carries the race",
      async () => {
        await runner.goto("/my-races");
        await button(runner, "Calendar link").click();
        await button(runner, "Create calendar link").click();
        feedUrl = await runner.getByLabel("Private calendar link").inputValue();
        const response = await fetch(feedUrl);
        assert.match(response.headers.get("content-type") ?? "", /text\/calendar/);
        const ics = await response.text();
        assert.match(ics, /Ombak Pagi Triathlon 2027/);
        assert.match(ics, /20270605/);
      },
    ],
    [
      "a date change reaches the runner's inbox",
      async () => {
        await openStep(curator, "Date and place");
        await pickDate(curator, "Start date", "12 Jun 2027");
        await button(curator, /^Save changes/).click();
        await see(curator, "Changes saved");
        await inboxShows(runner, `${RACE} changed`, "2027-06-05 → 2027-06-12");
        assert.match(await (await fetch(feedUrl)).text(), /20270612/, "the feed follows");
      },
    ],
    [
      "a cancellation is announced as one",
      async () => {
        await pick(curator, "Event status", "Cancelled");
        await button(curator, /^Save changes/).click();
        await inboxShows(runner, `${RACE} is cancelled`, "Scheduled → Cancelled");
      },
    ],
    [
      "turning the calendar link off kills it",
      async () => {
        await runner.goto("/my-races");
        await button(runner, "Calendar link").click();
        await button(runner, "Turn off").click();
        await button(runner, "Turn off link").click();
        await button(runner, "Create calendar link").waitFor();
        assert.equal((await fetch(feedUrl)).status, 404);
      },
    ],
    [
      "the runner archives and deletes the entry",
      async () => {
        await runner.goto("/my-races?year=2027");
        await see(runner, "Cancelled");
        await button(runner, RACE).click();
        await button(runner, "Archive").click();
        await button(runner, "Close").click();
        await runner.getByRole("dialog").waitFor({ state: "hidden" });
        await runner.getByRole("link", { name: "Archived races (1)" }).click();
        await button(runner, "Delete").click();
        await button(runner, "Delete for good").click();
        await see(runner, "Nothing archived");
      },
    ],
    [
      "a suggestion becomes a draft and the runner hears back",
      async () => {
        await runner.goto("/suggest");
        await runner.getByLabel("Race name").fill(SUGGESTION);
        await runner.getByLabel("Link to the race").fill("https://example.com/senja");
        await button(runner, "Send suggestion").click();
        await see(runner, SUGGESTION);

        await curator.goto("/admin/suggestions");
        const item = curator.getByRole("listitem").filter({ hasText: SUGGESTION });
        await item.getByRole("button", { name: "Accept" }).click();
        await curator.getByRole("dialog").getByLabel("Note to the runner").fill("Good find");
        await button(curator, "Accept suggestion").click();
        await curator.getByRole("link", { name: "Edit the race" }).first().click();
        await curator.getByRole("heading", { level: 1, name: SUGGESTION }).waitFor();
        await inboxShows(runner, `"${SUGGESTION}" was accepted`, "Good find");
      },
    ],
    [
      "a super admin grants race_admin, and only then do admin pages open",
      async () => {
        await runner.goto("/admin/races");
        await see(runner, "Your account cannot open this page");

        const admin = await openPage("admin");
        await signIn(admin, "admin@runify.test");
        await admin.goto("/ops");
        await admin.getByLabel(/search/i).fill(RUNNER.email);
        const user = admin.getByRole("listitem").filter({ hasText: RUNNER.email });
        await user.getByLabel("Race admin").check();
        await user.getByRole("button", { name: "Save roles" }).click();
        await admin.getByRole("dialog").getByRole("button", { name: "Save roles" }).click();
        await see(admin, `Roles saved for ${RUNNER.name}`);

        await runner.reload();
        await runner.getByRole("heading", { level: 1 }).waitFor();
        await see(runner, RACE);
      },
    ],
    [
      "no page scrolls sideways on a phone",
      async () => {
        for (const path of [
          "/",
          "/races",
          "/races/fajar-danau-10k-2027",
          "/my-races",
          "/suggest",
          "/inbox",
          "/admin/races",
          "/admin/races/new",
          "/admin/suggestions",
        ]) {
          await runner.goto(path, { waitUntil: "networkidle" });
          const extra = await runner.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          );
          assert.ok(extra <= 0, `${path} is ${extra}px too wide`);
        }
      },
    ],
  ];

  for (const [name, step] of steps) {
    const started = performance.now();
    try {
      await step();
    } catch (error) {
      console.error(`✗ ${name}`);
      throw error;
    }
    console.log(`✓ ${name} (${Math.round(performance.now() - started)} ms)`);
  }
  assert.deepEqual(problems, [], "browser errors");
}

const stack = await startStack();
let exitCode = 0;
try {
  browser = await chromium.launch({ executablePath: await chromiumPath() });
  try {
    await journey();
  } catch (error) {
    exitCode = 1;
    console.error(error);
    for (const line of problems) console.error("browser:", line);
    const pages = browser.contexts().flatMap((context) => context.pages());
    for (const [i, page] of pages.entries())
      await page.screenshot({ path: `test-results/page-${i}.png`, fullPage: true });
  }
  await browser.close();
} finally {
  await stack.stop();
}
process.exit(exitCode);
