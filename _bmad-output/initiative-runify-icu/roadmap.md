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
| 1 | 1 | Fill the catalog fast | An AI agent or a file makes draft races with a source link; the PO reviews and publishes | An empty catalog helps nobody |
| 2 | new | Easier race form | Steps you can jump between, saved as you type, draft any time; country list, city suggestions, map link, checklist for a race pack helper | The PO fills this form most |
| 3 | new | Registration phases | Early bird, community, general sale: name, dates, price and quota per phase, per distance | Alerts need the right dates first |
| 4 | 2 | Calendar and expected month | All races and My season; race day, race pack, registration; "around August" for undated races | Shows clashes, race pack days included |
| 5 | 3 | Registration alerts | The day before opening, opening day, before closing, per phase | Common in the apps studied |
| 6 | 4 | Last checked, and report a mistake | "Checked" apart from "Changed"; runners can flag a wrong detail | Trust |
| 7 | new | Notices | Short dated note on a race, sent to everyone who saved it | Important news in one place |
| 8 | new | Days to train, and number of saves | Days left on every race, saved or not; a plain count | Small work, useful when choosing |
| 9 | 6 | My race admin | Paid, cost, bib, hotel, transport, gear, who collects the pack; private and optional | Replaces notes and Sheets |
| 10 | 7 | Results and PBs | Finish time, note, link to Strava or Garmin; a stamp per finished race | Reason to come back |
| 11 | new | Proper international races | Country filter, country shown, reminders in the race's own time zone | Stored already, not used everywhere |
| 12 | 9 | Race rules card | Cut-offs, required gear; every field optional | Useful, more data to enter |
| 13 | 10 | Race week checklist | One list for the last seven days | Partly covered by reminders |
| 14 | 5 | Alerts by email | Same alerts outside the app | PO: not needed soon |
| 15 | 11 | Organizer accounts | An organizer edits only their own races | Needs users first |

Merged: public change history (was 8) becomes part of the audit trail below. Out: bib resale, organizer trust badges.

## Platform work

| When | Part | Who sees it |
| --- | --- | --- |
| Before real users | Backups with one restore tested, error alerts, uptime alerts | PO |
| Before a second race admin | Audit trail: who changed what, old and new value, append-only | Super admin: all. Race admin: race changes only |
| After launch | Activity log: what people did (signed in, saved a race), kept for a limited time | Super admin |
| After launch | Numbers page: sign-ups, saves, active runners, races published | Super admin |

## Waiting on the PO

- Which design direction: see `design-explorations/2026-12-19-ten-simple.html`.
- Which rows make up v2.
