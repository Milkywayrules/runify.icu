# Changelog

What changed for people who use or run runify. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow the rules in [docs/release.md](docs/release.md).

## [Unreleased]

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
