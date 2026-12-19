---
title: runify.icu: what comes after v1
type: roadmap
status: proposal, v2 not agreed
updated: 2026-12-19
---

# What comes after v1

Ranked proposal. The PO decides the cut for v2. "Before" is the rank in the previous proposal.

## Features

| Now | Before | Feature | What it means | Why here |
| --- | --- | --- | --- | --- |
| 1 | new | Audit trail, recording only | Who changed what on a race, old and new value, append-only; the screen comes later | History cannot be rebuilt, and an AI agent will soon edit many races |
| 2 | 1 | Fill the catalog fast | An AI agent or a file makes draft races with a source link; the PO reviews and publishes | An empty catalog helps nobody |
| 3 | 2 | Easier race form | Steps you can jump between, saved as you type, draft any time; country list, city suggestions, map link, checklist for a race pack helper | The PO fills this form most |
| 4 | new | New design with a home page | Personal home, list, grid or photo view, calendar on or off, no tab bar on a race page | Everything below needs its place |
| 5 | new | Race banner and photos | One banner and a small gallery per race, with the source noted | The chosen look depends on it; only photos we may use |
| 6 | 3 | Registration phases | Early bird, community, general sale: name, dates, price and quota per phase, per distance | Alerts need the right dates first |
| 7 | 4 | Calendar and expected month | All races, My season and each race; race day, race pack per distance and registration as separate bars; "around August" for undated races | Shows clashes, race pack days included |
| 8 | 5 | Registration alerts | The day before opening, opening day, before closing, per phase | Common in the apps studied |
| 9 | 6 | Last checked, and report a mistake | "Still correct" button, usable any time, sets the checked time runners see; a "needs checking" list for admins; runners can flag a wrong detail | Trust |
| 10 | 7 | Notices | Short dated note on a race, sent to everyone who saved it | Important news in one place |
| 11 | 8 | Days to train, and number of saves | Days left on every race, saved or not; a plain count | Small work, useful when choosing |
| 12 | 9 | My race admin | Paid, cost, bib, hotel, transport, gear, who collects the pack; private and optional | Replaces notes and Sheets |
| 13 | new | My files | Private files per race: invoice, registration email, forms; ID card last, with automatic deletion | Strong value, but personal documents need careful storage first |
| 14 | 10 | Results and PBs | Finish time, note, link to Strava or Garmin; a stamp per finished race | Reason to come back |
| 15 | 11 | Proper international races | Country filter, country shown, reminders in the race's own time zone | Stored already, not used everywhere |
| 16 | 12 | Race rules card | Cut-offs, required gear; every field optional | Useful, more data to enter |
| 17 | 13 | Race week checklist | One list for the last seven days | Partly covered by reminders |
| 18 | 14 | Alerts by email | Same alerts outside the app | PO: not needed soon |
| 19 | 15 | Organizer accounts | An organizer edits only their own races | Needs users first |

Merged: public change history (was 8) becomes part of the audit trail below. Out: bib resale, organizer trust badges.

## Platform work

| When | Part | Who sees it |
| --- | --- | --- |
| Before real users | Backups with one restore tested, error alerts, uptime alerts | PO |
| With v2, screen later | Audit trail: who changed what, old and new value, append-only | Super admin: all. Race admin: race changes only |
| After launch | Activity log: what people did (signed in, saved a race), kept for a limited time | Super admin |
| After launch | Numbers page: sign-ups, saves, active runners, races published | Super admin |

## Waiting on the PO

- Which design direction: see `design-explorations/2026-12-19-five-refined.html`.
- Which rows make up v2.
