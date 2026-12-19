---
title: runify.icu: what comes after v1
type: roadmap
status: v2.0 built; the rest is a proposal for the PO
updated: 2026-12-20
---

# What comes after v1

| Release | What it is for | Rows |
| --- | --- | --- |
| **v2.0** | Built, in `v2.0.0-rc.1` | Race catalog, new look, alerts, papers, memories, Google sign-in (see [CHANGELOG](../../CHANGELOG.md)) |
| **v2.1** proposed | Ready for real people | 1 to 3 |
| **v2.2** proposed | Race week | 4 to 7 |
| **v3.0** proposed | Race books | 8 to 12 |
| Later | Good ideas without a date | 13 to 20 |

## Features after v2.0

"Before" is the rank in the list of 2026-12-19, where rows 1 to 11, 13 and 15 have since been built.

| Now | Before | Feature | What it means | Why here |
| --- | --- | --- | --- | --- |
| 1 | new | Privacy policy and terms | Two public pages, linked from Home, sign-in and sign-up | Google wants them before it shows our name; Indonesian law asks for them |
| 2 | new | My account | Download everything, delete the account with all files, change the name | A right under UU PDP, and what people expect before they upload private papers |
| 3 | new | Backups, error and uptime alerts | One restore tested | Papers and photos of real people will live here |
| 4 | 18 | Race week card on Home | One large card takes over Home when a saved race is near. It changes by the clock: race pack days, the day before, race morning, after the finish. Papers, place, hours and start time in reach | The PO's idea; needs only facts we already hold. Contains the earlier race week checklist |
| 5 | new | Show at the desk | Full-screen papers that open without signal and keep the screen on. Saved on the phone only when asked, wiped at sign-out | Halls have poor signal; race pack day is when papers matter |
| 6 | new | Who may collect my pack | Per race: nobody else, or a friend with a letter; a ready surat kuasa to fill in | Rules differ per race, and a missing paper means no bib |
| 7 | new | Choose your Home cards | Show, hide and order the small cards. The top card stays ours | The PO's idea. Few people change a default, so the race week card comes first |
| 8 | new | Race book | runify drafts a short book from what is kept: cover, medal and time, certificate, photos, story. Page styles to pick, photos to swap. Opens, turns and closes like a book | The PO's idea and the strongest reason to come back |
| 9 | new | The shelf | All books side by side by year; the medal wall becomes part of it | Grows with every race |
| 10 | new | Share a page | A picture for Stories or a post, made on the phone itself, so private files stay private | Brings new runners. Needs a decision: share cards were ruled out for v1 |
| 11 | new | Free page | Drag, turn and resize pictures, add text and stickers | Fun, the most work; after templates prove themselves |
| 12 | new | Book as a video, or printed | A short film of the pages turning; a PDF ready for a print shop | After sharing pictures proves useful |
| 13 | 12 | My race admin | Cost, bib number, hotel, transport, gear | Replaces notes and Sheets |
| 14 | 14 | Personal bests | Best time per distance, and the same race over the years | The finish time exists now |
| 15 | new | Year book | One book made from a whole year | Needs books and a year of data |
| 16 | 16 | Proper international races | Country filter, reminders in the race's own time zone | Stored already, not used everywhere |
| 17 | 17 | Race rules card | Cut-offs, required gear | More data to enter |
| 18 | 19 | Alerts by email or phone | The same alerts outside the app | PO: not needed soon |
| 19 | 20 | Organizer accounts | An organizer edits only their own races | Needs users first |
| 20 | new | Weather for race day | Forecast from BMKG, three days ahead | Nice on the race week card |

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

## What the research said (2026-12-20)

Numbers and quotes below were read by research agents; links lead to the source.

**Home cards.** Nobody gives a free layout on Home. [Garmin](https://www.notebookcheck.net/Garmin-Connect-app-home-screen-refresh-now-available-for-all-users.830682.0.html) keeps a few large cards and a capped set of small ones. In an older study of Word, [fewer than 5 % of people](https://archive.uie.com/brainsparks/2011/09/14/do-users-change-their-settings/) changed any setting. [United](https://united.mediaroom.com/2019-01-24-The-No-1-Airline-App-Just-Got-Better-United-Airlines-Introduces-Upgraded-App) changes its Home by the clock from 48 hours before a flight.

**Race pack rules.** They differ: [Maybank Marathon](https://sbn.maybank.co.id/en/maybank-marathon/tnc) allows nobody else to collect; the [Jakarta International Marathon](https://investortrust.id/lifestyle/30914/ditutup-besok-ini-syarat-pengambilan-race-pack-jakim-2024) of 2024 took a signed letter.

**Books.** People praise speed and complain about paywalls and lost work. The large photo book apps start with an automatic draft. No measured proof was found that drafts make more people finish. Apps for race keepsakes are new and have no ratings yet.

**Book technique.** The known page flip library, [StPageFlip](https://github.com/Nodlik/StPageFlip), had its last release in 2021, so the page turn is our own CSS, with a plain fade for people who switched motion off. Try it on a real iPhone early: Safari has an [open bug](https://bugs.webkit.org/show_bug.cgi?id=182520) with 3D.

**Sharing.** A website cannot open [Instagram Stories](https://developers.facebook.com/docs/instagram-platform/sharing-to-stories/) directly. It can hand a picture to the phone's share menu, or save it.

**Law, not legal advice.** A new rule under the data protection law, [PP 33/2026](https://siplawfirm.id/resources/pp-33-2026-pelindungan-data-pribadi), starts on 16 January 2027. Whether a one-person app must register as a PSE, and the age rule, are questions for a lawyer.

## Waiting on the PO

- Order and content of v2.1, v2.2 and v3.0.
- Row 10: may runners share pictures outside runify?
- Google client ID and secret, set by the PO in `.env` and Coolify. Steps: [deploy guide](../../docs/deploy.md#google-sign-in).
