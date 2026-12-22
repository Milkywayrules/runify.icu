---
question: Should runify's Home get a race-week card (pack pickup, papers, weather, route) first, and a way to choose Home cards second? What must each get right?
depth: standard-research
output: chat+files
source-boundary: public-standard (user voice searched, none found)
languages: search Indonesian and English; report English
domain: general, secondary tech
date: 2026-12-21
note: Roadmap rows 4 (Race week card) and 7 (Choose Home cards).
---

# Race week on Home, and choosing Home cards

## answer

1. **Build the race-week card, but sell it on the race's own rules, not on "apps do this".** Indonesian races differ on who may collect a pack, with which papers, and when. Mandiri Jogja 2025 allows a proxy with a letter and ID copies and has no race-day pickup [S7]. JAKIM 2024 allows one letter for at most 3 runners [S6]. Maybank 2026 allows no proxy at all [S8, S9]. Hukumonline Run 2024 wants a letter without materai [S10]. A card that shows *this* race's window, place and papers saves a real mistake. We found no proof that other apps change their main screen by the clock, and no runner asking for it (C4, C6).
2. **Choosing Home cards can wait, and the default order matters more.** Most people never customise, so the default must carry the screen [S1, S2]. Leaders do offer editing (Runna merged Today and Plan into one Home [S3]; Google Health lets you add, remove and rearrange [S4]), but reviewers find it clumsy (unverified, C2).
3. **Papers offline on iPhone are fragile.** Safari deletes a site's stored data after 7 days of use without a visit [S11]. Keeping it is granted "based on heuristics like whether the website is opened as a Home Screen Web App" [S12]. Any offline copy of KTP photos or letters MUST be encrypted or short-lived [S14, S15].

## reasoning

- The race-week card is a plain function of data we already have (race pack dates per distance, papers, the race place) plus today's date. That is cheap, and it fits the existing "timed work" shape.
- The value is in getting rules right per race, which varies a lot (C3). That points to new fields on the race: "proxy allowed", "papers needed", "race-day pickup". The curator fills them in; the card shows them.
- Showing papers at the desk (roadmap row 5) works best inside the app while online. Offline is only safe as an encrypted, short-lived copy, and is only reliable for people who add the site to their Home Screen.
- Weather: BMKG's public feed works with no key and gives about 2.5 days ahead in 3-hour steps [S17]. It is useful only from about 2 days before the race. Its attribution rule could not be re-read; treat "credit BMKG" as required.
- Directions: a Google Maps link needs no API key [S16].
- Choosing cards: because few customise, ordering by time (race week first) beats a settings screen. Hide-a-card is the cheap first step; drag to reorder can come later.

## confidence

**Headline: 59** (general weights SQ .25, EC .25, CG .15, CO .20, VR .15; tech is secondary; not a sensitive domain, so no floor).

| Code | Axis | What it measures |
| ---- | ---- | ---------------- |
| SQ | Source Quality | Authority and tier of sources (T0–T3) |
| EC | Evidence Convergence | Independent sources agreeing |
| CG | Claim Grounding | How well excerpts support the claim |
| CO | Coverage | Scope, geography, time, alternatives explored |
| VR | Verification Rigor | Fetch success, ledger quality, recency |

| Claim | SQ | EC | CG | CO | VR | Headline | Weakest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 Few people customise; the default order must carry Home | 70 | 65 | 85 | 45 | 85 | **68** | CO: 2009/2016, not fitness apps |
| C2 Leading apps let you edit Home, but it is clumsy | 70 | 50 | 70 | 55 | 60 | 61 → **55** (contested cap) | EC: Google's help and a review disagree |
| C3 Pack pickup rules differ race to race in Indonesia | 60 | 80 | 90 | 65 | 85 | **74** | SQ: mostly news pages |
| C4 Clock-driven main screens are proven elsewhere | 50 | 35 | 50 | 40 | 40 | **43** | EC: Delta and Wallet unconfirmed; race apps use fixed sections |
| C5 Offline papers on iPhone web are fragile and need encryption | 85 | 70 | 85 | 60 | 75 | **75** | CO: 7-day rule source is from 2020 |
| C6 Runners ask for help with pack week | 30 | 20 | 40 | 40 | 60 | **36** | EC: no user voice found |

## conflicts

- **Google Health editing.** Android Central (1 Jun 2026) says you cannot reorder Today tiles without removing them all. Google's help page says you can rearrange. The review may be older than the help page. Kept as contested.
- **Race-day pickup.** None found in Indonesia; common abroad (Savannah, Illinois). The card MUST NOT assume either way; it shows what the race says.
- **Materai.** No Indonesian race found that needs materai on the letter; Hukumonline Run says "tanpa materai" [S10]. Do not tell runners to buy one.

## unverified

- Delta's 24-hour check-in screen and Apple Wallet's near-venue pass: snippets only.
- Garmin "In Focus" limits and Samsung Health re-adding removed cards: search summaries only.
- Android Central's quote: the page timed out on re-fetch.
- The "under 5% customise" figure (Spool): source returned 403.
- BMKG attribution wording: not re-read.
- Clear-Site-Data "storage" in Safari 17: not confirmed.
- Borobudur 2026 guide saying nothing about proxies: saved copy only, not re-checked.

## references

[S1] NN/g article on customization (16 Aug 2016), https://www.nngroup.com/articles/customization/
[S2] NN/g, "Customization of UIs and products" (16 Aug 2009), https://www.nngroup.com/articles/customization-of-uis-and-products/
[S3] Runna help, "Your quick guide to navigating the Runna app", https://support.runna.com/en/articles/18490602-your-quick-guide-to-navigating-the-runna-app
[S4] Google Health help, https://support.google.com/googlehealth/answer/14237011
[S5] not cited (Android Central, failed re-fetch)
[S6] Investortrust, JAKIM 2024 race pack rules (21 Jun 2024), https://investortrust.id/lifestyle/30914/ditutup-besok-ini-syarat-pengambilan-race-pack-jakim-2024
[S7] Bank Mandiri, Mandiri Jogja Marathon 2025 terms, https://www.bankmandiri.co.id/livin/mandiri-jogja-marathon-2025/syarat-dan-ketentuan
[S8] Maybank Marathon terms, https://sbn.maybank.co.id/en/maybank-marathon/tnc
[S9] bola.com, Maybank Marathon 2026 (22 Aug 2026), https://www.bola.com/ragam/read/8275568/perputaran-ekonomi-maybank-marathon-2026-diprediksi-bisa-tembus-rp300-miliar
[S10] Hukumonline, Hukumonline Run 2024 pickup (24 Jul 2024), https://www.hukumonline.com/berita/a/dibuka-pengambilan-race-pack-hukumonline-run-2024-lt66a0e650c2c88/
[S11] WebKit blog 10218 (24 Mar 2020), https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
[S12] WebKit blog 14403 (10 Aug 2023), https://webkit.org/?p=14403
[S13] WebKit, Safari 18.4 features (31 Mar 2025), https://webkit.org/blog/16574/webkit-features-in-safari-18-4/
[S14] OWASP HTML5 Security Cheat Sheet, https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html
[S15] NHS Digital, secure offline storage, https://nhsdigital.github.io/manage-vaccinations-in-schools/rdoc/next/docs/secure-offline-storage_md.html
[S16] Google Maps URLs, get started, https://developers.google.com/maps/documentation/urls/get-started
[S17] BMKG public forecast feed, https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=31.71.03.1001

## recommendation

1. Keep **Race week card** at row 4 (v2.2). Add three race fields first: proxy allowed (yes / no / not stated), papers to bring, race-day pickup (yes / no / not stated). The card shows them with the pickup window and a Maps link; weather appears only from 2 days out.
2. Keep **Show at the desk** at row 5, online first. Offline copy only as an encrypted copy that deletes itself after the race, and say plainly that iPhone keeps it only if runify is on the Home Screen.
3. Move **Choose Home cards** from row 7 down to Later, and replace it with "hide a card" inside row 4. Reason: few customise, and a good time-based order does the job.
4. Ask 5 runner friends whether they ever missed or nearly missed pack pickup. That one cheap check closes the C6 gap before building.
