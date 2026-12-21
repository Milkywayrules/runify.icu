---
title: runify.icu: what comes after v1
type: roadmap
status: v2.0 built; the rest is a proposal for the PO
updated: 2026-12-22
---

# What comes after v1

| Release | What it is for | Rows |
| --- | --- | --- |
| **v2.0** | Built, in `v2.0.0-rc.4` | Race catalog, new look, alerts, papers, memories, Google sign-in, guide (see [CHANGELOG](../../CHANGELOG.md)) |
| **v2.1** proposed | Ready for real people | 1 to 3 |
| **v2.2** proposed | Race week | 4 to 6 |
| **v3.0** proposed | Race books | 7 to 10 |
| Later | Good ideas without a date | 11 to 19 |

## Features after v2.0

"Before" is the rank in the list of 2026-12-20. Changes of 2026-12-21 come from the research briefs in `docs/research/`.

| Now | Before | Feature | What it means | Why here |
| --- | --- | --- | --- | --- |
| 1 | 1 | Privacy policy and terms | Two public pages, linked from Home, sign-in and sign-up | Google wants them before it shows our name; Indonesian law asks for them |
| 2 | 2 | My account | Download everything, delete the account with all files, change the name | A right under UU PDP, and what people expect before they upload private papers |
| 3 | 3 | Backups, error and uptime alerts | One restore tested | Papers and photos of real people will live here |
| 4 | 4 | Race week card on Home | One large card takes over Home when a saved race is near. It changes by the clock: race pack days, the day before, race morning, after the finish. Papers, place, hours and start time in reach. Shows this race's own pickup rules (proxy allowed, papers to bring, race-day pickup), a Maps link, BMKG weather from 2 days out, and a way to hide the card | The PO's idea; needs only facts we already hold. Contains the earlier race week checklist |
| 5 | 5 | Show at the desk | Full-screen papers that open without signal and keep the screen on. Online first. An offline copy only when asked: encrypted, wiped after the race and at sign-out; on iPhone it lasts only if runify is on the Home Screen | Halls have poor signal; race pack day is when papers matter |
| 6 | 6 | Who may collect my pack | Per race: nobody else, or a friend with a letter; a ready surat kuasa to fill in | Rules differ per race, and a missing paper means no bib |
| 7 | 8 | Race book | runify drafts a short book from what is kept: cover, medal and time, certificate, photos, story. Page styles to pick, photos to swap. Every photo and page can be removed or replaced. Swipe pages first; the page-turn effect later, off when reduced motion is on | The PO's idea and the strongest reason to come back |
| 8 | 9 | The shelf | All books side by side by year; the medal wall becomes part of it | Grows with every race |
| 9 | 10 | Share a page | A picture (1080×1920 or 1080×1080). "Save picture" first, "Share" where the phone allows files. No video yet. Test on real iPhones before choosing where the picture is made | Brings new runners. Needs a decision: share cards were ruled out for v1 |
| 10 | 11 | Free page | Drag, turn and resize pictures, add text and stickers | Fun, the most work; after templates prove themselves |
| 11 | 13 | My race admin | Cost, bib number, hotel, transport, gear | Replaces notes and Sheets |
| 12 | 14 | Personal bests | Best time per distance, and the same race over the years | The finish time exists now |
| 13 | 15 | Year book | One book made from a whole year | Needs books and a year of data |
| 14 | 7 | Choose your Home cards | Show, hide and order the small cards. The top card stays ours | Few people change a default; hiding a card (row 4) covers most of it |
| 15 | 12 | Book as a video, or printed | A short film of the pages turning; a PDF ready for a print shop | Browser video on iPhone has open bugs; print needs a partner and payments |
| 16 | 16 | Proper international races | Country filter, reminders in the race's own time zone | Stored already, not used everywhere |
| 17 | 17 | Race rules card | Cut-offs, required gear | More data to enter |
| 18 | 18 | Alerts by email or phone | The same alerts outside the app | PO: not needed soon |
| 19 | 19 | Organizer accounts | An organizer edits only their own races | Needs users first |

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

## What the research said (2026-12-21)

Three briefs, each with a Hunter, a Practitioner and a Skeptic, and every cited quote re-read from the source:

- [Data protection](../../docs/research/pdp-solo-indie-app/deep-research-brief.md) (confidence 68): the law applies to a public app run by one person. Rows 1 and 2 stay first.
- [Race week on Home](../../docs/research/race-week-home/deep-research-brief.md) (59): pickup rules really differ per race; no proof that clock-driven screens are common; few people customise. Choosing Home cards moved to Later, hiding a card joined row 4, weather joined row 4.
- [Race book](../../docs/research/race-book/deep-research-brief.md) (67): sharing a picture works; browser video on iPhone does not yet; Instagram is reached only through the share menu; bought FotoYu photos may be shared, watermarked previews may not. Uploads get one line on photo rights and an optional "Photo by".

Cheap check before row 4: ask five runner friends whether they ever missed or nearly missed pack pickup.

## Waiting on the PO

- Order and content of v2.1, v2.2 and v3.0.
- Row 9: may runners share pictures outside runify?
