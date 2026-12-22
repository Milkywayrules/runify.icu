---
question: How should runify build the race book (auto first draft, page turning, sharing one page as a picture or video), and what can go wrong on phones and with race photos?
depth: standard-research
output: chat+files
source-boundary: public-standard (App Store reviews as user voice)
languages: search Indonesian and English; report English
domain: general, secondary tech
date: 2026-12-21
note: Roadmap rows 8–12 (Race book, Shelf, Share a page, Free page, Video/print).
---

# The race book

## answer

1. **Make the first draft automatically, but let people remove and replace.** The only numbers come from vendors and compare people who chose the tool with people who did not. Mixbook users of Auto Create "were 57% more likely to complete their book" [S1]; Printbox saw "50% higher conversion" [S2]. That is correlation, not proof (C1). App reviews praise speed ("over 100 photos in less than 10 minutes") and complain about lost work and paywalls, which mostly concern print shops (C1 notes).
2. **Share a page as a picture, not a video, in the first version.** Chromium allows .jpg, .png, .webp and .mp4 in Web Share, up to 10 files and 50 MiB [S3, S4]. Safari needs a fresh tap, so the picture must be ready before the tap. Video recorded in the browser on iPhone has open bugs: MP4 clips cut short on iOS 26 [S8], and WebM arrived only in 18.4.
3. **Instagram is reachable only through the phone's share sheet, and it is flaky on iPhone.** Instagram's Stories sharing is for "Android and iOS apps" [S10]; Strava's stickers "aren't available on the website" [S11]. A WebKit bug about apps missing from the share sheet is still open [S9]. "Save picture" MUST be the main action, with Share next to it.
4. **Turning pages like a book is optional decoration.** The best-known library (page-flip) is effectively abandoned [S12]; the new one is at 0.7.0. W3C's own example turns the page-flip animation off for people who ask for reduced motion [S13]. Start with swipe pages; add the flip later if it stays smooth on a cheap Android phone.
5. **Bought race photos may be shared by the buyer; watermarked previews may not.** FotoYu's terms: after buying "Anda memiliki hak untuk menggunakan karya seni tersebut sesuai keinginan Anda", and "dilarang memposting atau menggunakan karya seni dengan watermark" [S15]. Other photographers' terms were not found.

## reasoning

- The book's value is that it appears without work. Vendor numbers lean that way, and nothing says otherwise. The real risk is a draft that shows the wrong photo or a bad day. That calls for remove and replace controls, not for dropping the draft.
- Making the picture in the browser (html-to-image and similar) often comes out blank on the first try on iPhone (issue threads, 2025–2026). The canvas limit is now large enough (8192×8192 from iOS 18 [S6]) for a 1080×1920 story. The fixes are known: same-origin photos, wait for fonts, render twice, pixel ratio 1–2. Making the picture on our server (satori) avoids Safari, but satori is "not a complete CSS implementation" [S7], so the share page would need its own simple layout. Decide after a real iPhone test.
- WhatsApp caps video at 64 MB (100 MB on fast connections). That is another reason to keep video for later.
- Print books need a print partner and payments, which are outside v3.0. They were not researched.

## confidence

**Headline: 67** (general weights SQ .25, EC .25, CG .15, CO .20, VR .15; tech is secondary; not a sensitive domain).

| Code | Axis | What it measures |
| ---- | ---- | ---------------- |
| SQ | Source Quality | Authority and tier of sources (T0–T3) |
| EC | Evidence Convergence | Independent sources agreeing |
| CG | Claim Grounding | How well excerpts support the claim |
| CO | Coverage | Scope, geography, time, alternatives explored |
| VR | Verification Rigor | Fetch success, ledger quality, recency |

| Claim | SQ | EC | CG | CO | VR | Headline | Weakest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 An automatic first draft helps people finish | 45 | 55 | 60 | 40 | 75 | **53** | SQ: vendor numbers, self-selected |
| C2 Sharing a picture from a web page works on current phones | 90 | 75 | 85 | 65 | 85 | **80** | CO: Safari's own type list unseen |
| C3 Instagram from the web only via share sheet, flaky on iPhone | 65 | 60 | 70 | 50 | 65 | **62** | CO: no fresh real-device test |
| C4 Browser-made video on iPhone is too buggy for now | 85 | 70 | 80 | 55 | 80 | **74** | CO: no iOS 17 test matrix |
| C5 Making the picture in the browser is flaky on iPhone | 55 | 75 | 80 | 55 | 80 | **68** | SQ: issue threads, no team write-up |
| C6 The page-turn effect is optional and must respect reduced motion | 80 | 60 | 75 | 45 | 80 | **67** | CO: no low-end Android test |
| C7 Buyers may share bought FotoYu photos, not watermarked ones | 85 | 40 | 85 | 40 | 80 | **64** | EC: one company's terms only |

## conflicts

- **Instagram from iPhone.** A Meta forum post says Feed errors and only Reels, Feed and Direct show. A Japanese write-up says an empty `title` brings Stories back. Neither is dated clearly. Test on real iPhones.
- **Satori grid support.** A search summary said no; the README says it lays out "flexbox, grid and block". The README wins.
- **WhatsApp video cap.** The same help page says 64 MB and 100 MB. Use 64 MB.

## unverified

- Trustpilot complaints (lost work, deleted unfinished books): the page would not render.
- FotoYu's separate copyright policy and "special copyright licence": not read.
- Playwright cost per image on a small server: forum figures only.
- Instagram `title: ''` trick, and iOS 26.6 sideways MP4 reports.
- Any study comparing machine-made and self-made keepsakes.
- The 2–3× completion figure in US patent 8799756: scanned PDF, not read.

## references

[S1] Mixbook, "How AI empowers creativity", https://www.mixbook.com/inspiration/how-ai-empowers-creativity
[S2] Printbox, Smart Creation (2 Dec 2024), https://getprintbox.com/blog/smart-creation-transforms-photobook-design/
[S3] Chromium source, share_service_impl.cc, https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/webshare/share_service_impl.cc
[S4] Chromium source, navigator_share.cc, https://raw.githubusercontent.com/chromium/chromium/main/third_party/blink/renderer/modules/webshare/navigator_share.cc
[S5] WebKit blog, MediaRecorder API (Apr 2021), https://webkit.org/blog/11353/mediarecorder-api/
[S6] WebKit bug 271002, iOS canvas limit 8192x8192 (Mar 2024), https://bugs.webkit.org/show_bug.cgi?id=271002
[S7] Satori README, https://raw.githubusercontent.com/vercel/satori/main/README.md
[S8] WebKit bug 299164, MP4 recordings losing the end (Sep 2025), https://bugs.webkit.org/show_bug.cgi?id=299164
[S9] WebKit bug 261498, missing apps in the share sheet (open), https://bugs.webkit.org/show_bug.cgi?id=261498
[S10] Meta, Instagram sharing to Stories, https://developers.facebook.com/documentation/instagram-platform/sharing-to-stories.md
[S11] Strava help, stickers to Instagram Stories (Oct 2026), https://support.strava.com/en-us/articles/17718841
[S12] StPageFlip issue 54, "Mark this project as abandoned" (May 2024), https://github.com/Nodlik/StPageFlip/issues/54
[S13] W3C, Understanding SC 2.3.3 Animation from Interactions, https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions
[S14] App Store customer reviews (Popsa, Chatbooks, Mixbook, Journi, PastBook, Planly, Any Distance), US RSS feed, 100 most recent each, read 2026-12-21
[S15] FotoYu, Ketentuan Penggunaan, https://cdn.fotoyu.com/legal/id/terms-of-service.pdf

## recommendation

1. **Row 8, Race book:** keep in v3.0. Make the draft automatically from the race's data and the runner's files. Every photo and page can be removed or replaced. Use swipe pages first; the page-turn effect is a later polish, off when reduced motion is on.
2. **Row 10, Share a page:** a picture only (1080×1920 and 1080×1080). The main button is "Save picture"; "Share" appears where the phone supports files. Make the picture before the tap. Test on two real iPhones (iOS 18 and 26) and one cheap Android before choosing browser-made or server-made pictures.
3. **Row 12, Video/print:** move video to Later. Print stays Later and needs its own research.
4. **Uploads:** add one line to the upload step: "Only add photos you own or bought. Previews with a watermark can't be shared." Add an optional "Photo by" credit field.
5. **Row 9 Shelf and row 11 Free page:** no new evidence; keep their ranks.
