# runify.icu v3: what to build next (Skeptic brief)

Date 2026-12-22. Boundary public-standard. Skeptic pass: I opened the pages myself. Not legal advice.

## answer

Most of what v3 needs is **facts per race plus notifications**, not integrations. Fit inside the fences and best supported: a race-rules card with "can't go" rules [S1][S2], a sale-day alert, Web Push [S3][S4], a calendar feed, a results link, filters, a map. Two big items need the PO to lift a fence: **Strava import** and **share pictures**. I recommend against lifting groups, and against Garmin, WhatsApp, Health apps, a Q&A bot and model-written training plans in v3.

## verification table

| # | Claim | Verdict | What the page says / correction |
|---|---|---|---|
| 1 | Strava API policy effective 1 Jun 2026 | VERIFIED [S5] | "Effective Date: June 1, 2026" |
| 2 | Data shown only to the athlete | VERIFIED [S5] | §2.3 "You may not display or disclose Strava Data related to other users" |
| 3 | 7-day cache | VERIFIED [S5] | §6.2 "may not retain Strava Data in your cache for longer than seven (7) days" |
| 4 | No AI use | VERIFIED [S5][S6] | §5.3 bars use in "development, training, evaluation, or operation of any AI Application". FAQ: apps exposing athlete data to third-party AI tools "will not be approved" |
| 5 | Developer subscription | VERIFIED [S7][S8] | "A Strava subscription will be required to access the API as a Standard Tier developer" (new: 1 Jun; existing: 30 Jun 2026). No extra fee; $11.99 UNVERIFIED |
| 6 | Capacity 1 then 10 | VERIFIED [S8] | New apps are "single-player" (own account only); upgrade to 10 from the dashboard; then submit for review |
| 6b | Worker "conflict" 10 vs 9,999 | CORRECTED [S6] | No conflict. More than 10 within Standard needs review; Standard tops out at 9,999 |
| 7 | Strava Events tab and race search, July 2026 | VERIFIED [S10] | Live 9 Jul 2026; filters "distance, date, location, sport, elevation and temperature". Indonesia rollout not stated |
| 8 | iOS Web Push needs 16.4+ and Home Screen install | VERIFIED [S3][S4] | "Add web push to Home Screen web apps in iOS 16.4 or later"; permission must follow a user gesture; no silent push |
| 9 | iOS 26 opens Home Screen sites as web apps by default | VERIFIED [S11] | WebKit: "By default, every website added to the Home Screen opens as a web app." User can turn off "Open as Web App". |
| 10 | Meta forbids automated collection from Instagram | CORRECTED / UNVERIFIED for Instagram [S12] | The page cited is Facebook's Terms §3.2 ("our Products"); Instagram has its own Terms, which I could not read. An older copy via search suggests a similar clause. Keep "no scraping" as policy |
| 11 | UU 27/2022 Art. 56 | VERIFIED [S13] | Art. 56(2) destination must give "setara atau lebih tinggi" protection; (3) else "memadai dan bersifat mengikat" safeguards; (4) else data-subject consent; (5) detail by PP. Source is a transcription; official BPK scan not parsed |
| 12 | Art. 57 = record transfers | CORRECTED [S13] | Art. 57 is **administrative sanctions**: warning, suspension, deletion, fine; it lists Art. 56(2)-(4) breaches. No transfer-log duty |
| 13 | PP 33/2026 applies from 16 Jan 2027 | VERIFIED (T2 only) [S14][S15] | Promulgated 16 Jul 2026, in force six months later. Gazette not opened. Court ruling of 19 Jan 2026 on Art. 56: snippet-only |
| 14 | Merdeka Run 2026 sold out in about 2 hours | VERIFIED, one outlet [S16] | "ludes terjual hanya dalam waktu dua jam" (13 Aug 2026) |
| 15 | Borobudur 2024 official transfer window | VERIFIED [S2] | "from 6th until 18th September 2024", ballot registrants only, via the My Borobudur Marathon app |
| 16 | Maybank bans bib transfer | VERIFIED [S1] | "The transfer and/or sale of a race registration is not permitted." Pack pickup by others also not permitted |
| 17 | FotoYu controversy, Komdigi response | VERIFIED [S18] | CNBC Indonesia, 31 Oct 2025: Komdigi: FotoYu's consent was not explicit; platforms will be summoned. Whether it happened: UNVERIFIED |
| 18 | OpenFreeMap free, no key, commercial OK | VERIFIED [S19] | "completely free", "no API keys", commercial "Yes", attribution required, "no SLA guarantees" |
| 19 | Claude Haiku 5.5 price | VERIFIED [S20] | $0.10 in / $0.50 out per MTok for prompts up to 100k; $0.50 / $2.50 above. Batch 50% off |
| 20 | Instagram Stories cannot be opened from a website | VERIFIED [S21] | Page covers only "Android and iOS apps" (intents, URL schemes); no web path |
| 21 | Garmin reopened 21 Oct 2026; WhatsApp IDR rates; Google ICS refresh 12-24 h | UNVERIFIED | Third-party only |

## ranked candidates

Conf = 5-axis score that the evidence supports the bucket; axes SQ/EC/CG/CO/VR. Value and effort are my judgment.

| Rk | Candidate (merged from) | Roadmap | Value | Eff | Fence | Bucket | Axes | Conf |
|---|---|---|---|---|---|---|---|---|
| 1 | **Race rules card, adds "can't go" rules**: transfer, refund, official window, pickup by others (market 4, voice F1/F2) | rows 4, 6, 17 hold pickup and cut-offs; transfer is new | High | S | none | v3 core | 80/75/85/55/80 | **74** |
| 2 | **Sale-day alert + ballot and price timeline** (market 1-3, voice F3) | none | High | S | none | v3 core | 60/55/70/55/65 | 60 |
| 3 | **Web Push** + install nudge (integr 4, ux 1, 3) | row 18 is a related item the PO called "not needed soon" | High | S-M | none | v3 core | 90/80/90/65/85 | **82** |
| 4 | **Calendar feed (.ics) + "Add to calendar"** (market 9, integr 6, ux 2, voice F4) | none | Med-High | S | none (own file, not an API) | v3 core | 40/35/45/40/30 | 38 |
| 5 | **Official results link + finish-time entry** (integr 7) | feeds row 12 | Medium | S | none | v3 core | 65/55/70/55/70 | 62 |
| 6 | **Admin AI assist**: poster or caption to draft, duplicate check, plain-language summary, translation (ai 1, 2, 8, 9) | none | Medium | M | none | v3 core | 80/45/70/40/70 | 60 |
| 7 | **Filters and saved searches** on Races (ux 8, voice F4, market) | none | High | M | none | v3 core | 50/45/50/45/50 | 48 |
| 8 | **Course map / GPX + elevation** with MapLibre and OpenFreeMap (integr 9, ux 7, market 8) | venue map under Platform work; weather in row 4 | Medium | M | none | v3 core | 70/40/65/50/75 | 58 |
| 9 | **"Report a mistake"** on a race (market 6) | none | Medium | S | none | v3 core | 45/35/45/40/40 | 41 |
| 10 | **Rule-based "races like this" / "next race after your 10K"** (ai 3, 4) | none | Medium | S | none | v3 core | 30/30/40/30/40 | 33 |
| 11 | **Low-end phone budget** (INP ≤200 ms, 4x CPU test) (ux 5) | none | Medium | S | none | v3 core | 60/50/60/40/40 | 40 (snippet cap) |
| 12 | **Outbound registration link**, labelled, plain (market 12, integr 8) | none | Low-Med | S | none; referral money = later | v3 core (plain link) | 45/35/50/40/40 | 42 |
| 13 | **Share a page as picture** (ux 4) | row 9 | Medium | M | share cards | v3 if PO lifts share-card fence | 70/50/65/45/60 | 58 |
| 14 | **Strava import** of finish time (integr 1) | none | High for Strava users | M-L | integrations | v3 if PO lifts integrations | 90/70/90/60/90 | 79 (on terms; user count unknown) |
| 15 | Milestone "light training" tips (ai 5, 10, voice F9/F12) | none | Medium | M | none | later (health wording) | 35/35/45/40/35 | 38 |
| 16 | Year heat map, "Your year" slides (ux 5, 6) | rows 13, "Later" year in review | Medium | M | share cards if exported | later | 40/35/45/40/30 | 38 |
| 17 | Organizer claim + corrections, save counts for organizers (market 5, 10) | row 19 (smaller first step) | Low for runners | M | none | later | 40/35/40/30/30 | 35 |
| 18 | "N runners saved" counts, threshold 5 (ux 9) | none | Medium | M | none, but near groups | later | 40/30/40/30/30 | 34 |
| 19 | Friends, race buddy, group plan, safety share (market 7, voice F6/F7, ux 10/11) | none | Medium | L | groups | v3 only if PO lifts groups; I advise later | 55/45/45/35/55 | 47 |
| 20 | Race reviews (market 11) | none | Medium | M | public content | later | 30/25/35/25/30 | 28 |

**Not in v3:** Garmin (push only, no history); Apple Health and Health Connect (native only); result APIs (none public in Indonesia); Google Calendar write; Telegram; WhatsApp (per-message cost, Meta verification); model-written training plans (injury, liability); race Q&A bot (a wrong pickup answer costs a bib); bib marketplace (banned by organizers [S1]).

**Already in the roadmap:** pack rules and proxy pickup (rows 4, 6); race book and private photo shelf (rows 7, 8; add an optional official-photo link); trip costs (11); personal bests (12); same race across years ("Later").

## confidence

**Overall headline: 50/100** (general pack, mean of the 20 candidates; the 21 verified-or-corrected claims above are mostly 70+). Rows on terms and platform facts score 74-82; the value-to-runners rows are 33-48 because **no runner was asked**. All "user voice" is news and organizer rules; the worker could not reach Threads, X, Reddit or app reviews.

| Code | Axis | What it measures |
|---|---|---|
| SQ | Source Quality | Authority and tier (T0-T3) |
| EC | Evidence Convergence | Independent sources agreeing |
| CG | Claim Grounding | How well excerpts support the claim |
| CO | Coverage | Scope, geography, time, alternatives |
| VR | Verification Rigor | Fetch success, ledger quality, recency |

Scores are structured estimates. Weakest axis: CO for most rows; VR for rows 4, 9, 16-20. Legal claims (Art. 56, PP 33/2026) are sensitive-domain; their computed score (SQ 70, EC 75, CG 85, CO 60, VR 70 = 72, legal pack weights) is above the floor of 60, so no floor was applied.

## conflicts

- Strava 10 vs 9,999: resolved (row 6b).
- Strava `/legal/api` (no AI clause seen) vs `/legal/api_policy` (§5.3 AI clause): use `api_policy`.
- Instagram vs Facebook terms: row 10.

## unverified

Borobudur 2018 sell-out; Goers and Kiostix fees; Strava $11.99; FotoYu photo prices; Garmin dates and fees; WhatsApp IDR rates; Google ICS refresh; Court ruling 137/PUU-XXIII/2025 outcome; Jakarta Post harassment piece; 92% club figure; Runna injury reports; Web Almanac INP figures; any Indonesian bib-transfer rule beyond two organizers.

## recommendation (facts above; this part is judgment)

**Decisions the PO must make**

1. **Strava import: lift the integrations fence?** My advice: not for v3. Ten athletes until review; data shown only to that athlete; no AI use; 7-day cache; terms changed twice in 19 months. Offer typing the time or a GPX file instead (row 5). If yes, first ask Strava in writing whether a runner-confirmed finish time counts as Strava Data.
2. **Share pictures (row 9):** lift the share-card fence? Instagram Stories cannot be opened from the web; "Save picture" plus the phone's share menu is the only route [S21].
3. **Groups, friends, "who is going":** keep the fence. Other people's data, a 3-day withdrawal duty, a child-data rule from 16 Jan 2027, and moderation by one person.
4. **Is Web Push in?** Row 18 says phone alerts are "not needed soon". iPhone push needs a Home Screen install. Confirm push and the calendar feed are not "integrations".
5. **Admin AI assist: yes or no?** Poster images and captions, no runner data, go to a foreign provider; Art. 56 bites only if personal data is inside, but name the provider in the privacy policy. Under $0.01 per poster on Haiku 5.5 [S20]. Admin uploads by hand; no Instagram fetching.
6. **Referral or affiliate on registration links:** neutral plain links now?
7. **Light training tips:** wait for a lawyer to read the health wording?
8. **Cheap test before building rows 1 and 2:** ask five runner friends whether they missed a sale opening or could not go and had no rule to read.

## known gaps

- No runner voice from Indonesian social media; no survey. Value ratings are mine.
- Race rules read for two organizers only (Maybank, Borobudur).
- Official gazette text of PP 33/2026 and the BPK scan of UU 27/2022 not parsed; PP 33's duties for a one-person app not read.
- Instagram's own Terms not read.
- Strava: the exact §6.1 wording on display scope, and whether a saved finish time is "Strava Data".
- Not opened: Android push page, WhatsApp IDR card, Garmin FAQ, HealthKit page, Loket/Goers fees.
- Admin AI accuracy on Indonesian posters untested.

## references

[S1]-[S21] are the pages I opened; URL, date and excerpt for each are in `source-ledger.yaml` (ids S1-S21). Order: S1 Maybank rules, S2 Borobudur bib T&C, S3 WebKit push, S4 Apple push, S5 Strava API policy, S6 Strava FAQ, S7 Strava developer post, S8 Strava getting started, S10 9to5Mac, S11 WebKit WWDC25, S12 Facebook terms, S13 UU 27/2022, S14 SIP Law, S15 Katadata, S16 GNFI, S18 CNBC Indonesia, S19 OpenFreeMap, S20 Anthropic pricing, S21 Meta Stories.
