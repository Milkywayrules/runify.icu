# Changelog

What changed for people who use or run runify. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow the rules in [docs/release.md](docs/release.md).

## [Unreleased]

## [2.0.0-rc.4] - 2026-12-22

Each distance can have its own race day.

### Runners

- A race over several days can say which day each distance is run. Countdowns, reminders, the calendar and the questions after the race follow that day.
- All your files together can take up to 200 MB.

### Race admins

- Pick the race day of each distance when a race takes more days.

## [2.0.0-rc.3] - 2026-12-22

A friendlier start, a new inbox and several distances of one race.

### Runners

- Running two distances of the same race is fine: runify no longer calls it a clash, names the distance when it asks how it was, and lists the race pack days of each.
- A new inbox: grouped by day, with an icon for what each message is about.
- New here? Home has a short start list, and "How runify works" in the menu has a tour and a guide. Skip it, or take it again any time.
- Icons on the race page, Home and the menu make things easier to find.

### Race admins

- "Next" stays in reach on every step of the race form, and on a phone so does "Add race".

## [2.0.0-rc.2] - 2026-12-22

Fixes from the review of the first candidate.

### Runners

- All your files together can take up to 500 MB.

### Race admins

- A price taken out of every registration phase no longer stays on the race page.

## [2.0.0-rc.1] - 2026-12-21

Version 2: a new look, race memories, registration alerts and quick catalog work.

### Runners

- A new look in light and dark, made for the phone, with a personal Home: next races, what needs doing, and the latest news.
- "My season" is now "My races": one year at a time, as a list, cards or a calendar.
- Every race has a picture: a banner drawn from its name, or a photo.
- The race page shows dates as a timeline, cards or a calendar, with registration phases and race pack days per distance.
- A race without a date can say "around July 2028" and is sorted into that month.
- Inbox messages the day before registration opens, on the day, and 3 days before it closes.
- Add your finish time and get a big stamp across the race.
- Keep race papers with a race, first on the list until it is over. The day after the race runify asks what to do with them. Without an answer they are deleted 30 days after the race, and two messages name the date first.
- Keep memories for good: certificate, medal, photos, a story, and links to results and albums. A medal wall shows every medal.
- Sign in with Google, where the server is set up for it.
- Read news about a race on its page, see when its details were last checked, and report a mistake.

### Race admins

- Add many races at once from a file; an AI agent can prepare it ([guide](docs/import/README.md)). They arrive as drafts.
- The race form is split in steps, and drafts save themselves. Countries have flags; Indonesian provinces and cities come from a list.
- Registration phases with a price and quota per distance.
- Design the banner, add photos, and paste a Google map.
- Post a notice to everyone who saved a race, mark details as still correct, and answer mistake reports.

### Platform

- Every change to races, roles and switches is recorded for good. There is no screen for it yet.
- Uploaded files go to a disk volume, or to Cloudflare R2 when its settings are filled in ([deploy guide](docs/deploy.md#files)).
- Google sign-in: set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` ([deploy guide](docs/deploy.md#google-sign-in)).

### Upgrading from 1.0

- Migrations only add; nothing to do by hand. Include the new `files` volume in the backups.

## [1.0.0-rc.1] - 2026-12-19

First complete version, waiting for its first deploy.

### Runners

- Browse published races without an account; filter by sport, city and month.
- Sign up with email and password or a sign-in link.
- Save a race category to a private season with status, priority and notes; archive, restore and delete it.
- See the next race, clashes and races less than 14 days apart.
- Subscribe to a private calendar link.
- Get an inbox message when a saved race changes, and reminders 30, 14, 7 and 3 days before race day.
- See race pack dates, venue, whether someone else can collect it, and what the entry fee includes.
- Suggest a missing race and hear the decision.

### Race admins

- Create, edit, publish and hide races with several categories, running and multisport.
- Mark a race postponed or cancelled.
- Review suggestions and turn them into draft races.

### Platform

- Super admins give roles and switch sign-ups and suggestions on or off.
- Docker Compose setup for Coolify with migrations and first-admin bootstrap.

### Known limits

- Not yet used on a real phone or a public server.
- Alerts are in the app only; email covers sign-in.
- Reminders and countdowns use Jakarta time for every race.
