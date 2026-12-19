---
title: runify.icu: what comes after v1
type: roadmap
status: v2.0 agreed and in progress
updated: 2026-12-19
---

# What comes after v1

"Before" is the rank in the previous proposal.

| Release | Rows |
| --- | --- |
| **v2.0** (agreed, in progress) | 1 to 8 without photo uploads, 11 days to train, and the finish time from 14 |
| **v2.1** | Photo uploads, 13 My files, 15 race memories |
| **v2.2** | 9 last checked and report a mistake, 10 notices |

## Features

| Now | Before | Feature | What it means | Why here |
| --- | --- | --- | --- | --- |
| 1 | 1 | Audit trail, recording only | Who changed what on a race, old and new value, append-only; the screen comes later | History cannot be rebuilt, and an AI agent will soon edit many races |
| 2 | 2 | Fill the catalog fast | An AI agent or a file makes draft races with a source link; the PO reviews and publishes | An empty catalog helps nobody |
| 3 | 3 | Easier race form | Steps you can jump between, saved as you type, draft any time; country list, city suggestions, map link, checklist for a race pack helper | The PO fills this form most |
| 4 | 4 | New design with a home page | Home with personal highlights; My races is the one page for saved races; race page with sticky shortcuts, a header that returns on scroll up, and a layout choice on sections that need it | Everything below needs its place |
| 5 | 5 | Race banner and photos | A banner generated from the race name when there is no picture; an admin can pick scene and colours or upload one; small gallery with the source noted | The chosen look depends on it; generated banners need no photo rights |
| 6 | 6 | Registration phases | Early bird, community, general sale: name, dates, price and quota per phase, per distance; race pack dates per distance, shown as sub-points on the timeline | Alerts need the right dates first |
| 7 | 7 | Calendar and expected month | All races, My races and each race; race day, race pack per distance and registration as separate bars; "around August" for undated races | Shows clashes, race pack days included |
| 8 | 8 | Registration alerts | The day before opening, opening day, before closing, per phase | Common in the apps studied |
| 9 | 9 | Last checked, and report a mistake | "Still correct" button, usable any time, sets the checked time runners see; a "needs checking" list for admins; runners can flag a wrong detail | Trust |
| 10 | 10 | Notices | Short dated note on a race, sent to everyone who saved it | Important news in one place |
| 11 | 11 | Days to train, and number of saves | Days left on every race, saved or not; a plain count | Small work, useful when choosing |
| 12 | 12 | My race admin | Paid, cost, bib, hotel, transport, gear, who collects the pack; private and optional | Replaces notes and Sheets |
| 13 | 13 | My files | Private files per race: invoice, registration email, forms. Two days after the race runify asks: delete or keep; it reminds on day 7 and deletes on day 30 without an answer. Both messages state the delete date. No ID cards | Strong value; private files still need careful storage |
| 14 | 14 | Results and PBs | Finish time, note, link to Strava or Garmin; a large stamp with the time across the race picture | Reason to come back |
| 15 | new | Race memories | Kept for good on a finished race: certificate, medal, up to 10 photos, a short story, links to the official results and photo album; then a medal wall | Reason to stay for years; shares private storage with My files |
| 16 | 15 | Proper international races | Country filter, country shown, reminders in the race's own time zone | Stored already, not used everywhere |
| 17 | 16 | Race rules card | Cut-offs, required gear; every field optional | Useful, more data to enter |
| 18 | 17 | Race week checklist | One list for the last seven days | Partly covered by reminders |
| 19 | 18 | Alerts by email | Same alerts outside the app | PO: not needed soon |
| 20 | 19 | Organizer accounts | An organizer edits only their own races | Needs users first |

Only row 15 is new in this round; the rows below it moved down one. Private notes per saved race are already in v1.

Merged: public change history (was 8) becomes part of the audit trail below. Out: bib resale, organizer trust badges.

## Platform work

| When | Part | Who sees it |
| --- | --- | --- |
| Before real users | Backups with one restore tested, error alerts, uptime alerts | PO |
| With v2, screen later | Audit trail: who changed what, old and new value, append-only | Super admin: all. Race admin: race changes only |
| After launch | Activity log: what people did (signed in, saved a race), kept 12 months; totals without names are kept for good | Super admin |
| After launch | Numbers page: sign-ups, saves, active runners, races published | Super admin |

Audit trail and activity log are one submodule, `history`, with one public entry. Other modules only call that entry; nobody else writes or reads its tables. They stay two tables, because the audit trail is kept and the activity log expires.

Venue map: the admin pastes the "Embed a map" code from Google Maps. We keep only the Google address inside it and load the map when a runner taps it. No API key.

Later, agreed as good ideas: the same race across years, one year ago today, year in review (not before there is a year of data).

Files and photos live in a private Cloudflare R2 bucket; runners reach them only through our server. Checked 2026-12-19: 10 GB stored is free each month, sending files out is free, and extra storage costs $0.0185 per GB each month (new price, $0.015 for subscriptions started before 2027 until 15 March 2027). Photos are shrunk before they are stored.

Same race across years: an edition gets an optional link to a race series. The admin picks "same race as"; runify only suggests by name and never links alone.

## Waiting on the PO

- Nothing until `v2.0.0-rc.1`.
