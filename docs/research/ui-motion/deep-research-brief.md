# Deep research brief: what makes a phone-first web app feel premium (motion, micro-interactions, tours), checked for runify.icu

Depth: standard-research, Skeptic pass (T2). Source boundary: public-standard. Language: English. Accessed: 2026-12-22.
Inputs: the Hunter and Practitioner reports. This pass re-opened the sources behind decision-changing claims with `curl` (raw HTML, JSON, tarballs, installed packages) and matched every excerpt to the fetched text by script. Machine companion: `source-ledger.yaml` (64 rows, 20 scored claims). Ids `[Sn]` below are this brief's own ledger ids, not the workers' ids.

## answer

1. **The core motion numbers hold up.** Most UI motion belongs at 100–300 ms. 400 ms is the top, and NN/g reserves it for "big movements across large screens" [S1]. Carbon, M3 and Emil Kowalski agree on the range [S2][S3][S5][S6]. Exits should be shorter than enters: 150 ms out and 210 ms in (Next.js guide), 200–250 out and 300 in (NN/g), 75 out and 150 in (M3 fade-through) [S1][S3][S8]. Cause-and-effect animation should start within 0.1 s [S55].
2. **The project's four motion rules mostly stand.** "Motion answers a press", "under 400 ms" and "nothing moves on its own" are all supported [S6][S19][S55]. One rule should change: "off with reduced motion" is stricter than the evidence needs. Browsers, MDN, web.dev and Chrome say to remove large movement and let short fades stay [S30][S50][S51]. Mantine's `respectReducedMotion: true` removes fades too (it sets durations to 0), which is simpler and acceptable [S35]. See Recommendations R1.
3. **Press scale 0.97 over ~150 ms is a good convention, not a proven fact.** It comes from one practitioner (two pages) [S4][S5]. No study or standard backs the number. Headline confidence 56.
4. **View transitions are safe to try but untested on your router.** Same-document view transitions work in Chrome 111, Safari 18 and Firefox 144 (93.33% of global usage) and are Baseline since 2025-10-14 [S26][S29]. There is no official Pages Router guide: the Next.js guide is App Router only and the Pages `Link` page has an empty `transitionTypes` heading [S8][S31]. The installed Next 16.5.3 renders each Pages route update inside `React.startTransition` [S32], and React says its `<ViewTransition>` activates on Transition updates and that you "should never" call `startViewTransition` yourself [S33]. So a React-only route is plausible. It needs a short spike; confidence 53.
5. **Mantine 9.9.1 defaults `respectReducedMotion` to `false`.** The "// default" comment on the Transition docs page is wrong [S35][S36][S37]. The project already sets `true` (`apps/web/src/lib/theme.ts:75`), so nothing is missing.
6. **Skeletons are a layout tool, not a proven speed trick.** NN/g's advice is reasoned, not experimental [S12]. The only peer-reviewed support I could read is a second-hand mention [S13]. The Viget counter-test could not be re-opened (429/403), so I do not cite it.
7. **Tour: keep the text sheet.** Evidence favours short, user-started, in-context help over long or timed tours [S9][S10][S11][S15][S16]. The project already has an opt-in text-sheet tour and a four-step start list. If a spotlight is wanted later, use driver.js (MIT). Details in "Product tour: spotlight vs text".
8. **Skip haptics.** `navigator.vibrate` does not exist on iOS Safari and Firefox removed it at 129 [S27][S28].

Overall headline confidence: **69/100** (tech pack, material claims weighted 2x). The weak spots are the Pages Router claim (C5), press scale (C3), skeleton speed (C9) and vendor tour numbers (C10).

## reasoning

### 1. Durations, easing, enter/exit (verified)

- NN/g: "In most cases, a range of 100–400 ms is appropriate, with 400ms being a very slow animation"; a popup "may take 300ms to appear, but only 200 or 250ms to disappear" [S1]. The same page says 100–500 ms in general and about 100 ms for simple feedback. The two workers quoted different halves of it; both are on the page.
- Carbon tokens: 70 ms (button, toggle), 240 ms (expansion, toast), 400 ms (large expansion) [S2]. M3: "duration should increase as the area/traversal of an animation increases" [S3].
- Kowalski: stay under 300 ms; never animate keyboard-initiated actions [S5][S6]. NN/g agrees: for a repeated animation, "the second viewing is tiresome" [S55].
- Exit shorter than enter is the one point where three unrelated sources agree [S1][S3][S8]. Kowalski's Vaul drawer uses 500 ms with `cubic-bezier(0.32, 0.72, 0, 1)` [S7]. That is above the project's 400 ms cap. The evidence does not force a change: a 300–350 ms sheet on the same curve fits inside the cap (my judgment).
- **Easing for exits is contested** (see conflicts). NN/g, Carbon, M3 and the Next.js guide use accelerate curves for exits [S1][S2][S3][S8]. NN/g warns they "can feel unresponsive" [S1]. Kowalski's demo says ease-in "feels much slower" than ease-out at the same duration [S4]. With exits at ≤150–200 ms the difference is small either way.

### 2. Press feedback

- `scale(0.97)` on `:active` with ~150 ms is Kowalski's rule [S4][S5]. Vercel's guide adds `touch-action: manipulation` and says hover effects need care on touch [S52]; MDN confirms "many mobile devices emulate hovering" on a long tap, so gate hover styles with `@media (hover: hover)` [S64].
- Local state: the FAB uses `scale(0.98)` with **no `transition`**, so the press snaps (`apps/web/src/components/fab/fab.module.css`). Mantine's own `Button` has no scale on press (only a colour change under `hover: none`).

### 3. Reduced motion

- WCAG 2.3.3 (AAA) says interaction-triggered motion can be disabled unless essential [S18]. It is Level AAA, so it is not required for AA conformance. WCAG 2.2.2 (A) covers motion that starts automatically, lasts over five seconds and sits beside other content [S19]. A 150 ms press response is outside it. WCAG 2.5.7 (AA) requires a non-drag way to do any drag action [S20].
- web.dev and MDN: parallax and scrolling effects are the vestibular risks; `prefers-reduced-motion` has been Baseline Widely available since January 2020 [S50][S51]. Comeau: "an element fading in and out is safe to use for everyone" [S49]. The Next.js guide gives a simple recipe (durations to 0) and says a better one keeps crossfades [S8].
- **What Mantine's flag does (resolved from installed source, v9.9.1):** default is `false` [S35]. With `true`, `Transition`, `Collapse` and `FloatingIndicator` set their duration to 0 when the OS asks for reduced motion, so Modal, Drawer, Menu and Popover appear instantly. A CSS rule (`[data-respect-reduced-motion] [data-reduce-motion] { transition: none; animation: none }`) turns off Spoiler, Switch and Burger, and a second rule stops the Indicator "processing" animation [S35]. It removes; it does not swap to a fade. Custom CSS-module motion is **not** covered; the repo already writes its own `prefers-reduced-motion` blocks (FAB, header, stamp).
- Prevalence context: 35.4% of US adults 40+ had vestibular dysfunction (NHANES 2001–2004) [S48]. This is a balance measure, not a measure of how many are bothered by UI motion; Comeau's "up to 35%" quote stretches it.

### 4. Route transitions (View Transitions)

- Support: Chrome 111, Safari 18 (iOS 18), Firefox 144; 93.33% global usage [S26]; Baseline Newly available on 2025-10-14 [S29]. Cross-document transitions do not matter for a client-routed Next app.
- Constraints that bite: names must be unique or the transition is skipped; the page is frozen while the update callback runs [S30]; the overlay swallows clicks unless `::view-transition { pointer-events: none }` [S8]; browser Back/Forward does not trigger React's animations in the documented App Router case [S8].
- Pages Router: the Next.js guide says nothing about it [S8][S31]. Installed Next 16.5.3 wraps re-renders after hydration in `startTransition` [S32]. React says `<ViewTransition>` is driven by Transition/Suspense/`useDeferredValue` updates and calls `startViewTransition` itself [S33]. So the hand-rolled `document.startViewTransition` + `flushSync` recipe the Hunter listed would fight React. The third-party `use-view-transitions` has not been published since 2023-08 and warns that `flushSync` breaks async rendering [S34]; skip it.
- The Next.js guide's own CSS puts a `blur(3px)` keyframe on enter. Chrome's article says "we can't make animating a blur work efficiently" [S45][S8]. Leave the blur out.

### 5. Perceived performance

- NN/g: under 1 s needs neither skeleton nor spinner; full screens get a skeleton that matches the layout; a frame-only skeleton is "essentially equivalent to a spinner"; animated skeletons "can potentially be distracting, annoying, or even create accessibility problems" [S12]. Use a progress indicator past ~1 s [S54]; 0.1 s feels instant [S53].
- Vercel: show-delay ~150–300 ms and minimum visible time ~300–500 ms to avoid flicker [S52] (a company guide, no data).
- Evidence for "skeleton screens feel faster" is thin (C9). A peer-reviewed ECCE 2022 paper summarises Mejtoft et al. 2018 as finding skeletons "perceived faster and easier to navigate" [S13]; I could not read Mejtoft itself. The Viget test (136 people per the Hunter's snippet) said the opposite; it could not be re-opened. Treat skeletons as CLS control (good CLS ≤ 0.1 [S58]) and as honest structure, and do not promise speed.
- Optimistic UI: TanStack's cache pattern is cancel queries, snapshot, roll back on error, invalidate on settle [S63]. Pages `Link` prefetch runs only in production, so dev builds feel slower than prod [S31]. INP good is ≤200 ms [S57].

### 6. Counter-evidence: when motion hurts, and what polish costs

- **Frequency.** Repeated animations wear out ("the second viewing is tiresome" [S55]); keyboard-driven actions should never animate [S6]. Hence: no entrance animation on repeat "Next" taps in the editor wizard.
- **Attention.** Elements that slide in "attract attention faster than elements that slowly fade" [S55]. Slides and shimmer compete with content. This favours fades for anything that arrives uninvited.
- **Performance.** Non-composited animation "can appear janky… on low-end phones" and only `transform` and `opacity` are guaranteed compositor-only [S46] (older article; modern browsers also accelerate some filters, so treat it as a safe floor). Blur animation is "not efficient" and desktop GPUs are "deceptively powerful" [S45]. JS parse/compile is 2–5x slower on average phones than on flagships [S47] (pre-2020 numbers; direction still valid). A motion library adds ~33 kB (or ~5 kB with LazyMotion, plus ~24 kB for features) by the vendor's own figures [S43]; Vercel's guide ranks CSS > WAAPI > JS libraries [S52].
- **Accessibility cost.** Every moving thing needs a reduced-motion twin; libraries differ. driver.js gates only hint beacons under reduced motion; its tour fade (0.4 s) has no `prefers-reduced-motion` override [S40]. Mantine covers only its own components [S35].
- **Toasts.** Mantine pauses toasts on hover and focus and gives them `role="alert"` by default [S38]. Roselli says timed toasts break 2.2.1 [S22]; W3C's own example allows a timed toast when the user can learn the same fact elsewhere [S21]. Sonner's default is 4 s [S60].
- **Maintenance.** I found no empirical source on the maintenance cost of motion. The only evidence is structural: fewer libraries and shared tokens (inference, not sourced).
- **Haptics.** Not available on iOS Safari; dropped in Firefox 129 [S27]; MDN marks it not Baseline [S28].

## confidence

**Overall headline: 69/100** (tech pack weights SQ .22, EC .22, CG .18, CO .18, VR .20; material claims weighted 2x). Scores are structured estimates, not statistical certainty. No sensitive-domain floor applies.

**Axis legend**

| Code | Axis | What it measures |
| ---- | ---- | ---------------- |
| SQ | Source Quality | Authority and tier of sources (T0–T3) |
| EC | Evidence Convergence | Independent sources agreeing |
| CG | Claim Grounding | How well excerpts support the claim |
| CO | Coverage | Scope, geography, time, alternatives explored |
| VR | Verification Rigor | Fetch success, ledger quality, recency |

Caps applied: contested claims capped at 55 (C2b, C15); the claim backed partly by a snippet-only source capped at 40 (C9); all-T3 claims capped at 50 (C10).

### C1: Most UI motion should sit at 100-300 ms; 400 ms is the ceiling and only for large moves; simple press feedback is about 100-150 ms.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 80 | T0/T1 design systems and NN/g [S1][S2][S3] |
| EC | 85 | NN/g, Carbon, M3 and Kowalski agree on ranges (same origin for Kowalski's pages) |
| CG | 80 | Ranges quoted verbatim; 'press 100-150 ms' is a mix of NN/g 100 ms and Emil 150 ms |
| CO | 65 | Desktop and Android systems; no phone-web test of runify |
| VR | 85 | Full fetch of all; undated pages |
| **Headline** | **79** | weighted; weakest axis: CO |
Sources: [S1], [S2], [S3], [S5], [S6], [S52], [S55]. Status: verified.

### C2: Exits should be shorter than enters (about 150 ms out vs 210-300 ms in).

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 75 | NN/g [S1] plus two vendor systems |
| EC | 70 | NN/g, Next.js guide and M3 fade-through agree on direction (not on numbers) |
| CG | 85 | Verbatim: 300 ms in / 200-250 ms out; 150 vs 210 ms; 75 vs 150 ms |
| CO | 60 | Only enter/exit of overlays and fades |
| VR | 85 | Full fetch; M3 table is internally loose [S3] |
| **Headline** | **75** | weighted; weakest axis: CO |
Sources: [S1], [S3], [S8]. Status: verified.

### C2b: Easing for exits is contested: NN/g, Carbon, M3 and the Next.js guide use accelerate (ease-in) curves; NN/g warns they can feel unresponsive; Emil Kowalski prefers ease-out for everything.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 60 | Mix of T0 and T2 |
| EC | 40 | Sources disagree on whether exits take ease-in or ease-out |
| CG | 60 | Each position is quoted; none tests it |
| CO | 50 | No phone test |
| VR | 80 | Full fetch |
| **Headline** | **55** | weighted (cap 55 applied; weighted 58); weakest axis: EC |
Sources: [S1], [S2], [S3], [S4], [S8]. Status: contested.

### C3: Press feedback of scale(0.97) on :active with a ~150 ms transition is the cheap 'native feel' cue.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 45 | Practitioner pages only (T2) |
| EC | 30 | One author on two pages counts as one origin |
| CG | 85 | Verbatim 0.97 and 150 ms [S4] |
| CO | 40 | No test on a runner's phone, no study |
| VR | 85 | Full fetch |
| **Headline** | **56** | weighted; weakest axis: EC |
Sources: [S4], [S5]. Status: verified.

### C4: Same-document View Transitions are Baseline since 2025-10-14 (Chrome 111, Safari 18, Firefox 144; 93.33% global).

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 85 | caniuse data, web.dev, Chrome docs |
| EC | 85 | Three independent readouts agree |
| CG | 90 | Exact versions from data, Baseline date from web.dev |
| CO | 75 | Global usage; no runify analytics |
| VR | 90 | Data JSON re-parsed by script |
| **Headline** | **85** | weighted; weakest axis: CO |
Sources: [S26], [S29], [S30]. Status: verified.

### C5: The Pages Router has no official view-transition guide; installed Next 16.5.3 renders route updates inside React.startTransition, so React's <ViewTransition> may work without a helper library, but that is not tested; browser Back/Forward does not animate in the documented App Router case.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 70 | Local source plus official docs, but the key step is inference |
| EC | 40 | Docs say App Router only; code suggests Pages could work; nobody confirms |
| CG | 55 | 'Wrapped in startTransition' is verbatim; 'so ViewTransition animates' is inference |
| CO | 40 | One Next version (16.5.3) read |
| VR | 60 | Source read, runtime not run |
| **Headline** | **53** | weighted; weakest axis: EC |
Sources: [S8], [S30], [S31], [S32], [S33], [S34]. Status: verified.

### C6: @starting-style is Baseline 2024, but animating display with transition-behavior: allow-discrete is not supported in Firefox, so MDN's 'Limited availability' is right.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 90 | MDN pages + browser-compat-data |
| EC | 80 | MDN prose and BCD agree |
| CG | 85 | BCD fields read by script; MDN banner verbatim |
| CO | 80 | Browsers only; no old iOS check |
| VR | 85 | Data JSON re-parsed |
| **Headline** | **84** | weighted; weakest axis: CO |
Sources: [S23], [S24], [S25]. Status: verified.

### C7: navigator.vibrate does not exist on iOS Safari; Firefox removed it at 129; 79.39% global; MDN marks it non-Baseline.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 85 | caniuse + MDN |
| EC | 75 | Two readouts agree |
| CG | 90 | Per-version data read by script |
| CO | 85 | Global; no Android WebView detail |
| VR | 85 | Data JSON re-parsed |
| **Headline** | **84** | weighted; weakest axis: CO |
Sources: [S27], [S28]. Status: verified.

### C8: WCAG: 2.3.3 (AAA) needs interaction motion to be disableable; 2.2.2 (A) covers auto-starting motion over 5 s in parallel with content; 2.5.7 (AA) needs a non-drag way to do any drag action; prefers-reduced-motion is Baseline Widely available; 'reduce' means remove large movement, fades are safe.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 95 | W3C Understanding docs, MDN, web.dev |
| EC | 70 | Several W3C pages plus two non-W3C pages agree |
| CG | 90 | Verbatim SC text; 'fades are safe' is Comeau's wording [S49] |
| CO | 70 | WCAG 2.2 only; no legal-region check |
| VR | 90 | Full fetch |
| **Headline** | **83** | weighted; weakest axis: CO |
Sources: [S18], [S19], [S20], [S49], [S50], [S51]. Status: verified.

### C9: Evidence that skeleton screens feel faster is thin: NN/g's advice is reasoned, the one peer-reviewed study we could read about is cited second-hand, and the contrary Viget test could not be re-opened.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 65 | NN/g plus a second-hand peer-reviewed mention |
| EC | 35 | Only one positive reading; the contrary test was not readable |
| CG | 70 | S13 is snippet-only; NN/g cites no study |
| CO | 40 | No newer (2024-26) study found |
| VR | 55 | One source snippet-only, one source blocked |
| **Headline** | **40** | weighted (cap 40 applied; weighted 53); weakest axis: EC |
Sources: [S12], [S13]. Status: verified.

### C10: Vendor benchmarks agree that short (3-4 steps), user-started tours finish far more often than long or timed ones (3-4 steps 72-74% vs 7+ steps 16%; click-triggered 67% vs delay-triggered 31%; chosen 64% vs 33.5% average), but the numbers are not comparable across reports.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 35 | Vendor (T3) reports |
| EC | 30 | Same vendor 3x plus one vendor opinion; none independent |
| CG | 85 | Numbers quoted verbatim |
| CO | 40 | Different years, samples and 'completion' definitions |
| VR | 75 | Full fetch; definitions missing |
| **Headline** | **50** | weighted (cap 50 applied; weighted 52); weakest axis: SQ |
Sources: [S14], [S15], [S16], [S17]. Status: verified.

### C11: NN/g: instructional tutorials/coach marks interrupt, are dismissed quickly, and do not necessarily improve task performance; in-context tips work better.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 80 | NN/g research org, 2014-2023 |
| EC | 55 | NN/g pages plus one vendor agree |
| CG | 75 | Summary lines verbatim; 'did not improve' is 'don't necessarily improve' |
| CO | 55 | Native mobile apps, not a web catalog |
| VR | 85 | Full fetch |
| **Headline** | **70** | weighted; weakest axis: CO |
Sources: [S9], [S10], [S11], [S17]. Status: verified.

### C12: Libraries: driver.js is MIT, zero dependencies, ~15.1 kB gzip + 1.9 kB CSS; react-joyride is MIT, ~20.2 kB gzip + 10 runtime deps, React 16.8-19; Shepherd.js is AGPL-3.0 or a paid commercial licence, required for commercial products.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 85 | Repo pages, npm registry, own tarball measures |
| EC | 70 | Repo, registry and tarball agree |
| CG | 90 | Licences and sizes read directly |
| CO | 70 | Sizes exclude CSS and externals; gzip -9 is an upper-ish bound |
| VR | 90 | Re-measured here |
| **Headline** | **81** | weighted; weakest axis: CO |
Sources: [S39], [S41], [S42]. Status: verified.

### C12b: Accessibility of the tour libraries: vendors claim keyboard, focus and ARIA support; our dist scan found a focus trap + role=alertdialog in react-joyride and a live region + focus-on-popover but no dialog role or trap in driver.js; nothing was tested with a screen reader; driver.js tour fade is not disabled by prefers-reduced-motion.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 40 | Vendor claims + own code scan |
| EC | 30 | Scans and claims partly agree; nothing tested with AT |
| CG | 60 | Claims verbatim; scan is my reading of minified code |
| CO | 30 | No screen-reader or device test |
| VR | 50 | Code scan only |
| **Headline** | **42** | weighted; weakest axis: EC |
Sources: [S39], [S40], [S41]. Status: verified.

### C13: Mantine 9.9.1 defaults respectReducedMotion to false (the '// default' comment in the Transition docs is wrong); when true, JS Transition/Collapse/FloatingIndicator durations become 0 under the OS setting and a CSS rule removes Spoiler/Switch/Burger/Indicator animation. It removes, it does not swap to a fade.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 95 | Installed 9.9.1 source is the primary source |
| EC | 85 | Source, theme-object docs and project file agree; one docs comment conflicts |
| CG | 95 | Code lines read |
| CO | 90 | One minor version |
| VR | 95 | Source read directly |
| **Headline** | **92** | weighted; weakest axis: - |
Sources: [S35], [S36], [S37], [S49]. Status: verified.

### C14: Counter-evidence: blur animation is not efficient (Chrome), non-composited animation janks on low-end phones, JS costs 2-5x more on average phones than on flagships; the Next.js guide's own blur(3px) example would hit the first problem.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 80 | Chrome and web.dev articles, undated or old |
| EC | 55 | Three sources, same direction |
| CG | 70 | Verbatim quotes |
| CO | 50 | Pre-2020 data; no 2026 low-end benchmark |
| VR | 65 | Full fetch |
| **Headline** | **64** | weighted; weakest axis: CO |
Sources: [S8], [S45], [S46], [S47], [S55]. Status: verified.

### C15: Toasts: Mantine notifications pause on hover and focus and default to role=alert; W3C allows a timed toast when the information is available elsewhere (S21) while Roselli says timed toasts violate 2.2.1 (S22).

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 75 | Mantine source (T0) plus W3C (T0) vs an expert opinion (T2) |
| EC | 50 | W3C and Roselli disagree |
| CG | 70 | Both quoted |
| CO | 55 | Not tested with a screen reader |
| VR | 80 | Source read directly |
| **Headline** | **55** | weighted (cap 55 applied; weighted 66); weakest axis: EC |
Sources: [S21], [S22], [S38], [S60]. Status: contested.

### C16: Loading feedback: nothing under ~1 s; show-delay 150-300 ms and minimum visible time 300-500 ms (Vercel); full-screen waits get a layout-matching skeleton, a single module gets a spinner; use a progress indicator over ~1 s; start cause-and-effect animation within 0.1 s.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 75 | NN/g plus a company guide |
| EC | 70 | NN/g (3 pages) and Vercel agree |
| CG | 85 | Verbatim |
| CO | 60 | No data behind the 150-300 / 300-500 ms numbers |
| VR | 85 | Full fetch |
| **Headline** | **75** | weighted; weakest axis: CG |
Sources: [S12], [S31], [S52], [S53], [S54], [S55]. Status: verified.

### C17: Motion library cost: motion ~33 kB, m + LazyMotion ~5 kB (+24 kB features, vendor figures); AutoAnimate ~4.3 kB gzip (own measure); Vercel prefers CSS > WAAPI > JS libraries.

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 80 | Vendor docs and own measure |
| EC | 60 | Vendor figures and own measure are close |
| CG | 85 | Verbatim; AutoAnimate is my measure |
| CO | 60 | Vendor sizes not independently measured for Motion |
| VR | 85 | Re-measured one of two |
| **Headline** | **74** | weighted; weakest axis: CO |
Sources: [S43], [S44], [S47], [S52]. Status: verified.

### C18: 35.4% of US adults 40+ had vestibular dysfunction in NHANES 2001-2004 (a balance measure, not a measure of UI-motion sensitivity).

| Axis | Score | Rationale |
| ---- | ----- | --------- |
| SQ | 95 | PubMed abstract (T0) |
| EC | 60 | One study |
| CG | 60 | Abstract verbatim; it measures vestibular dysfunction, not UI-motion triggers |
| CO | 55 | US adults 40+, 2001-2004 |
| VR | 85 | Read via NCBI efetch |
| **Headline** | **72** | weighted; weakest axis: CG |
Sources: [S48]. Status: verified.


## conflicts

| # | Conflict | Sides | Resolution |
| - | -------- | ----- | ---------- |
| 1 | Mantine `respectReducedMotion` default | Docs Transition page shows `respectReducedMotion: true, // default` [S36]; theme-object docs and the code say `false` [S37][S35] | **Code wins: `false` in 9.9.1.** The comment on [S36] is a docs error. The project sets `true`. |
| 2 | Duration ceiling | Kowalski under 300 ms [S5][S6]; NN/g 100–400 (400 only for big moves), 500+ "a real drag" [S1]; Carbon top 400 [S2]; M3 up to 1000 [S3]; Vaul sheet 500 ms [S7] | **No real conflict.** Small controls 100–200 ms, overlays 150–250 ms, large travel 300–350 ms, hard cap 400 ms. The project's "<400 ms" rule stays. |
| 3 | Exit easing | Accelerate/ease-in for exits [S1][S2][S3][S8] vs ease-out everywhere [S4]; NN/g warns ease-in feels unresponsive [S1] | **Contested.** Keep exits short (≤150–200 ms); either curve is fine at that length. Capped at 55. |
| 4 | `transition-behavior: allow-discrete` support | MDN "Limited availability" [S24] vs caniuse "partial, ~93%" (Hunter) | **MDN is right for the main use.** BCD shows animating `display` is not supported in Firefox; `allow-discrete` itself is 129+ [S25]. Do not rely on it to hide/show with `display`. |
| 5 | Skeleton evidence | Viget (spinner won) vs Mejtoft (skeleton won) | **Cannot adjudicate.** Viget not readable; Mejtoft read second-hand [S13]. Treat as unproven. |
| 6 | Toast duration and WCAG 2.2.1 | Roselli: timed toasts are a violation [S22]; W3C: allowed if the info exists elsewhere [S21] | **Contested.** Runify's inbox satisfies the W3C case for notices; an Undo action needs a fallback (re-add the race). Mantine already pauses on hover and focus [S38]. |
| 7 | Tour completion numbers | 61% (older) [S14]; 33.5% avg and 5-step 21.6% (2023 data) [S16]; 3-step 72%, 4-step 74% (2025 report) [S15] | **Not comparable.** Different years and definitions. Use only the direction: shorter and user-started wins. |
| 8 | View transitions in Pages Router | Hunter: hand-roll `startViewTransition` + `flushSync` [S34]; React: never call it yourself [S33] | **Prefer React `<ViewTransition>`.** Plausible because Next already uses `startTransition` [S32]; untested. |
| 9 | M3 token table | Short2 = 100 ms in the token table, but the fade-through table lists Short2 as 150 ms [S3] | Doc is internally loose. Used only for the 75/150 ms fade-through pair and curve values. |
| 10 | NN/g range | Hunter quoted "100–500 ms"; Practitioner quoted "100–400" | Both are on the page [S1]. 500 is the outer edge, 400 the working limit. |
| 11 | Practitioner said driver.js reduced motion is "documented only for hint beacons" | Confirmed by docs [S40], and the tour fade CSS has no override | Gate `animate` yourself. |

## unverified

- Viget 2017 skeleton test: blocked (429; Medium copy 403). Not cited.
- Mejtoft et al. 2018 full text: not read; title confirmed via Crossref only.
- Apple HIG (Motion, Sheets, Accessibility) and Fluent 2: Hunter used a summariser or JSON endpoints; not re-opened here, not cited.
- Material 3 site pages: JS-rendered, empty to curl; M3 numbers rest on the Android repo doc [S3].
- Whether `<ViewTransition>` animates a Pages Router route change in Next 16.5.3 with React 19.3.1: no source; needs a runtime spike.
- iOS haptic trick with `<input type="checkbox" switch>`: no source opened.
- Intercom / UserGuiding tour medians; Duolingo and Nike onboarding teardowns: search snippets only.
- Screen-reader behaviour of driver.js and react-joyride: untested; only code scans.
- Pull-to-refresh patterns: no primary source found.
- Playwright reduced-motion option name for `browser.newContext`: Practitioner flagged it for confirmation; not re-checked.
- Whether Figtree ships the `tnum` OpenType feature (needed for tabular numbers).

Fusion handoff: `verasic-fusion` not assumed installed; none suggested.

## references

[S1] Page Laubheimer, Nielsen Norman Group, "Executing UX Animations: Duration and Motion Characteristics," 2020-02-09. https://www.nngroup.com/articles/animation-duration/ (accessed 2026-12-22).
[S2] IBM, "Motion overview, IBM Carbon Design System," n.d.. https://carbondesignsystem.com/elements/motion/overview/ (accessed 2026-12-22).
[S3] Google, "Motion theming, Material Components Android (M3 tokens)," n.d.. https://raw.githubusercontent.com/material-components/material-components-android/master/docs/theming/Motion.md (accessed 2026-12-22).
[S4] Emil Kowalski, "The easing blueprint (Emil Kowalski)," n.d.. https://animations.dev/learn/animation-theory/the-easing-blueprint (accessed 2026-12-22).
[S5] Emil Kowalski, "7 Practical Animation Tips," n.d.. https://emilkowal.ski/ui/7-practical-animation-tips (accessed 2026-12-22).
[S6] Emil Kowalski, "Great Animations," n.d.. https://emilkowal.ski/ui/great-animations (accessed 2026-12-22).
[S7] Emil Kowalski, "Building a Drawer Component (Vaul)," n.d.. https://emilkowal.ski/ui/building-a-drawer-component (accessed 2026-12-22).
[S8] Vercel / Next.js, "Designing view transitions, Next.js docs," 2026-11-16 (page footer, per Hunter). https://nextjs.org/docs/app/guides/view-transitions (accessed 2026-12-22).
[S9] Alita Kendrick, Nielsen Norman Group, "Mobile-App Onboarding: An Analysis of Components and Techniques," 2020-06-21. https://www.nngroup.com/articles/mobile-app-onboarding/ (accessed 2026-12-22).
[S10] Page Laubheimer, Nielsen Norman Group, "Onboarding Tutorials vs. Contextual Help," 2023-02-12. https://www.nngroup.com/articles/onboarding-tutorials/ (accessed 2026-12-22).
[S11] Aurora Harley, Nielsen Norman Group, "Instructional Overlays and Coach Marks for Mobile Apps," 2014-02-16. https://www.nngroup.com/articles/mobile-instructional-overlay/ (accessed 2026-12-22).
[S12] Samhita Tankala, Nielsen Norman Group, "Skeleton Screens 101," 2023-06-04. https://www.nngroup.com/articles/skeleton-screens/ (accessed 2026-12-22).
[S13] Christof van Nimwegen, Emiel van Rijn, "Time for a change: Reducing perceived waiting time by making it more active (van Nimwegen & van Rijn, ECCE 2022)," 2022-10. https://dspace.library.uu.nl/bitstream/handle/1874/431886/3552327.3552329.pdf?sequence=1 (accessed 2026-12-22). (snippet-only: peer-reviewed, read second-hand)
[S14] Chameleon, "What We Learned Analyzing 15 Million Product Tour Interactions," n.d.. https://www.chameleon.io/blog/product-tour-benchmarks-highlights (accessed 2026-12-22).
[S15] Chameleon, "Mastering product tours (Chameleon 2025 Benchmark Report)," n.d.. https://www.chameleon.io/blog/mastering-product-tours (accessed 2026-12-22).
[S16] Chameleon, "Chameleon Benchmark Report 2024," 2024. https://www.chameleon.io/benchmark-report-24 (accessed 2026-12-22).
[S17] Appcues, "Value-first onboarding (Appcues)," 2026-11-06 (per Practitioner). https://www.appcues.com/product-adoption-academy/value-first-onboarding (accessed 2026-12-22).
[S18] W3C, "Understanding SC 2.3.3 Animation from Interactions (AAA)," WCAG 2.2. https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html (accessed 2026-12-22).
[S19] W3C, "Understanding SC 2.2.2 Pause, Stop, Hide (A)," WCAG 2.2. https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html (accessed 2026-12-22).
[S20] W3C, "Understanding SC 2.5.7 Dragging Movements (AA)," WCAG 2.2. https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html (accessed 2026-12-22).
[S21] W3C, "Understanding SC 2.2.1 Timing Adjustable (A)," WCAG 2.2. https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html (accessed 2026-12-22).
[S22] Adrian Roselli, "Defining 'Toast' Messages," 2020-01-14 (updated 2026-08-21). https://adrianroselli.com/2020/01/defining-toast-messages.html (accessed 2026-12-22).
[S23] MDN, "@starting-style, MDN," n.d.. https://developer.mozilla.org/en-US/docs/Web/CSS/@starting-style (accessed 2026-12-22).
[S24] MDN, "transition-behavior, MDN," n.d.. https://developer.mozilla.org/en-US/docs/Web/CSS/transition-behavior (accessed 2026-12-22).
[S25] MDN, "MDN browser-compat-data: transition-behavior," n.d.. https://raw.githubusercontent.com/mdn/browser-compat-data/main/css/properties/transition-behavior.json (accessed 2026-12-22).
[S26] caniuse, "Can I use data: View Transitions API (single-document)," n.d.. https://raw.githubusercontent.com/Fyrd/caniuse/main/features-json/view-transitions.json (accessed 2026-12-22).
[S27] caniuse, "Can I use data: Vibration API," n.d.. https://raw.githubusercontent.com/Fyrd/caniuse/main/features-json/vibration.json (accessed 2026-12-22).
[S28] MDN, "Vibration API, MDN," n.d.. https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API (accessed 2026-12-22).
[S29] Bramus, web.dev, "Same-document view transitions have become Baseline Newly available," 2025-10-16. https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available (accessed 2026-12-22).
[S30] Chrome DevRel, "Same-document view transitions, Chrome for Developers," n.d.. https://developer.chrome.com/docs/web-platform/view-transitions/same-document (accessed 2026-12-22).
[S31] Vercel / Next.js, "Link component (Pages Router), Next.js docs," n.d.. https://nextjs.org/docs/pages/api-reference/components/link (accessed 2026-12-22).
[S32] Vercel, "Next.js 16.5.3 Pages Router client (installed source)," n.d.. file:///home/dio--ubuntu/dio/_koding/project/verasic-lab/runify.icu/node_modules/.bun/next@16.5.3+d867ff188b18f9f4/node_modules/next/dist/client/index.js (accessed 2026-12-22).
[S33] React team, "<ViewTransition>, React docs (v19.3)," n.d.. https://react.dev/reference/react/ViewTransition (accessed 2026-12-22).
[S34] noamr, "use-view-transitions (README + npm metadata)," npm last modified 2023-08-22 (v1.0.16). https://github.com/noamr/use-view-transitions (accessed 2026-12-22).
[S35] Mantine, "@mantine/core 9.9.1 default theme (installed source)," n.d.. file:///home/dio--ubuntu/dio/_koding/project/verasic-lab/runify.icu/node_modules/.bun/@mantine+core@9.9.1+b0f103cfe05e4605/node_modules/@mantine/core/esm/core/MantineProvider/default-theme.mjs (accessed 2026-12-22).
[S36] Mantine, "Transition, Mantine docs," n.d.. https://mantine.dev/core/transition/ (accessed 2026-12-22). (CONTESTED by [S35])
[S37] Mantine, "Theme object, Mantine docs," n.d.. https://mantine.dev/theming/theme-object/ (accessed 2026-12-22).
[S38] Mantine, "@mantine/notifications 9.9.1 (installed source)," n.d.. file:///home/dio--ubuntu/dio/_koding/project/verasic-lab/runify.icu/node_modules/.bun/@mantine+notifications@9.9.1+8f235e0b0ce5546f/node_modules/@mantine/notifications/esm/NotificationContainer.mjs (accessed 2026-12-22).
[S39] nilbuild / kamranahmedse, "driver.js (repo page; repo moved from kamranahmedse/driver.js)," n.d.. https://github.com/nilbuild/driver.js (accessed 2026-12-22).
[S40] driver.js, "driver.js configuration docs," n.d.. https://driverjs.com/docs/configuration (accessed 2026-12-22).
[S41] gilbarbara, "react-joyride (repo page)," n.d.. https://github.com/gilbarbara/react-joyride (accessed 2026-12-22).
[S42] shipshapecode, "Shepherd.js (repo page, README) and LICENSE.md," n.d.. https://github.com/shipshapecode/shepherd (accessed 2026-12-22).
[S43] Motion, "Motion for React: reduce bundle size," n.d.. https://motion.dev/docs/react-reduce-bundle-size (accessed 2026-12-22).
[S44] FormKit, "AutoAnimate (FormKit)," n.d.. https://auto-animate.formkit.com/ (accessed 2026-12-22).
[S45] Chrome DevRel, "Animating a blur," n.d.. https://developer.chrome.com/blog/animated-blur/ (accessed 2026-12-22).
[S46] Paul Lewis, web.dev, "Stick to compositor-only properties and manage layer count," n.d.. https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count (accessed 2026-12-22).
[S47] web.dev, "JavaScript Start-up Optimization," n.d.. https://web.dev/articles/optimizing-content-efficiency-javascript-startup-optimization (accessed 2026-12-22).
[S48] Agrawal et al., Arch Intern Med, "Disorders of balance and vestibular function in US adults (Agrawal et al., 2009)," 2009. https://pubmed.ncbi.nlm.nih.gov/19468085/ (accessed 2026-12-22).
[S49] Josh W. Comeau, "Accessible Animations in React," 2020-05-04 (updated 2026-04-29). https://www.joshwcomeau.com/react/prefers-reduced-motion/ (accessed 2026-12-22).
[S50] Thomas Steiner, web.dev, "prefers-reduced-motion: Sometimes less movement is better," n.d.. https://web.dev/articles/prefers-reduced-motion (accessed 2026-12-22).
[S51] MDN, "prefers-reduced-motion, MDN," n.d.. https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion (accessed 2026-12-22).
[S52] Vercel, "Web Interface Guidelines, Vercel," n.d.. https://vercel.com/design/guidelines (accessed 2026-12-22).
[S53] Jakob Nielsen, Nielsen Norman Group, "Response Times: The 3 Important Limits," 1993 (page updated). https://www.nngroup.com/articles/response-times-3-important-limits/ (accessed 2026-12-22).
[S54] Katie Sherwin, Nielsen Norman Group, "Progress Indicators Make a Slow System Less Insufferable," 2014-10-26. https://www.nngroup.com/articles/progress-indicators/ (accessed 2026-12-22).
[S55] Aurora Harley, Nielsen Norman Group, "Animation for Attention and Comprehension," 2014-09-21. https://www.nngroup.com/articles/animation-usability/ (accessed 2026-12-22).
[S56] Nielsen Norman Group, "Bottom Sheets: Definition and UX Guidelines," 2023-06-11. https://www.nngroup.com/articles/bottom-sheet/ (accessed 2026-12-22).
[S57] web.dev, "Interaction to Next Paint (INP), web.dev," n.d.. https://web.dev/articles/inp (accessed 2026-12-22).
[S58] web.dev, "Cumulative Layout Shift (CLS), web.dev," n.d.. https://web.dev/articles/cls (accessed 2026-12-22).
[S59] MDN, "overscroll-behavior, MDN," n.d.. https://developer.mozilla.org/en-US/docs/Web/CSS/overscroll-behavior (accessed 2026-12-22).
[S60] Emil Kowalski, "Building a Toast Component (Sonner)," n.d.. https://emilkowal.ski/ui/building-a-toast-component (accessed 2026-12-22).
[S61] MDN, "text-wrap, MDN," n.d.. https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap (accessed 2026-12-22).
[S62] MDN, "font-variant-numeric, MDN," n.d.. https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric (accessed 2026-12-22).
[S63] TanStack, "Optimistic Updates, TanStack Query docs," n.d.. https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates (accessed 2026-12-22).
[S64] MDN, "hover media feature, MDN," n.d.. https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/hover (accessed 2026-12-22).

## Product tour: spotlight vs text

**Recommendation: keep the text sheet. Add no library now.**

What the evidence says:

- NN/g: tutorials "interrupt users, don't necessarily improve task performance, and are quickly forgotten" [S10]; "avoid creating app onboarding whenever possible" and teach with tips in context [S9]; coach-mark overlays are dismissed fast and chains of tips make it worse [S11].
- Vendor data (T3, selection effects, not comparable across years): user-started tours finish more (64% chosen vs 33.5% average [S16]; click-triggered 67% vs 31% delay-triggered [S15]); 3–4 steps finish at 72–74% vs 16% at 7+ [S15]; a progress indicator adds 12% completion [S14]; triggered walkthroughs "almost always beat a forced tour" [S17]. Vendors sell tour tools, so read these as direction only (C10, 50).
- Neither source shows that a spotlight beats a text sheet. NN/g's evidence is about instruction tutorials in general; the spotlight is one form of it.

What runify already has (`EXPERIENCE.md`, `apps/web/src/features/guide/tour.tsx`): an opt-in tour sheet with Back, Next, Skip and progress dots, opened only on request; a start list of four steps on Home. That matches the evidence (user-started, no forced first-run). One gap: the tour has six non-role topics, above the 3–4 range vendors report. Trimming or splitting is a product call for the PO, not a technical one.

If a highlight is wanted later (PO decision; it adds a feature):

- Scope it as **contextual hints**, not a global tour: at most 4 steps, started by a button ("Show me") on the page where the feature lives, with Skip and a counter always visible.
- **Library: driver.js 1.14.0.** MIT, zero dependencies; own measure on the npm tarball: 15.1 kB gzip JS + 1.9 kB gzip CSS [S39]. Framework-agnostic, so it works in the Pages Router when imported on click (dynamic `import()` keeps it out of the main bundle). Default popover width 250–300 px fits a 390 px phone (own read of `driver.css`).
- **Caveats (verified, plus own code scan):** set `animate: false` when `prefers-reduced-motion` matches, because the 0.4 s tour fade has no reduced-motion override; keep `smoothScroll: false` (the default) [S40]. Its dist code has an `aria-live="polite"` region and focuses the popover, but no `role="dialog"`, no `aria-modal` and no focus trap [S39]. Test with VoiceOver and TalkBack before shipping; none of this is tested. A spotlight cut-out also has to clear the sticky tab bar, the FAB and safe-area insets.
- **Fallback: react-joyride 3.2.0.** MIT; React 16.8–19; own measure 20.2 kB gzip with 10 runtime deps; the dist sets `role="alertdialog"`, `aria-modal` and a Tab focus trap [S41]. Choose it if driver.js fails the screen-reader test.
- **Not Shepherd.js:** dual-licensed AGPL-3.0 or a paid commercial licence, "required for commercial products and revenue-generating companies" [S42]. **Not Onborda:** it peer-depends on `framer-motion` and `@radix-ui/react-portal`, which the project does not use (npm metadata).
- Accessibility claims for all three are the vendors' own (C12b, 42).

## Recommendations for runify

Ranked by value for effort. Effort: S = under a day, M = 1–3 days, L = more. Evidence ids point to the ledger. "Rule" notes say where the project's rules hold or should change.

**R1. Motion tokens and one reduced-motion block (S).** *Where:* global CSS variables used by every CSS module; keep `respectReducedMotion: true` in `theme.ts`.
*Values:* `--motion-press: 120ms; --motion-fast: 150ms; --motion-enter: 220ms; --motion-exit: 150ms; --motion-sheet: 320ms` (hard cap 400). `--ease-out: cubic-bezier(0.2, 0, 0, 1)` (M3 standard [S3]); `--ease-in: cubic-bezier(0.3, 0, 1, 1)` (M3 standard-accelerate [S3]); `--ease-sheet: cubic-bezier(0.32, 0.72, 0, 1)` [S7]. Under `prefers-reduced-motion: reduce`: no `transform` motion; opacity fades ≤150 ms may stay [S49][S50][S51][S30]. Never `transition: all` (zero uses today) [S52].
*Rule:* "off with reduced motion" → "movement off, short fades may stay". Mantine's flag keeps its own parts instant (simple, acceptable) [S35]. *Evidence:* [S1][S2][S3][S5][S8].

**R2. Press feedback on everything tappable (S).** *Where:* FAB (add the missing `transition`), race cards, inbox rows, tab-bar items, list rows; one shared `.pressable` class.
*Values:* `transition: transform var(--motion-press) var(--ease-out); :active { transform: scale(0.97) }`. For large cards use ~0.985 (my inference: the same scale moves a big edge more pixels). Hover effects only inside `@media (hover: hover)` [S64]; `touch-action: manipulation` [S52]; keep 44 px targets. No scale on keyboard activation [S6].
*Evidence:* [S4][S5] (single origin, confidence 56) [S55]. *Rule:* fits "motion answers a press".

**R3. Sheets: tune the shared `Sheet` (S for timing; L only if drag is added).** *Where:* `apps/web/src/components/sheet.tsx` over Mantine Drawer/Modal (default 200 ms).
*Values:* enter 320 ms `--ease-sheet`; exit 200 ms `--ease-in`; backdrop fade 200 ms. Keep the visible Close button and Back-closes-sheet (NN/g recommends both [S56]). Add `overscroll-behavior: contain` on the sheet body [S59]. Drag-to-dismiss is optional: if added, make it velocity-based (flick closes) and keep the Close button, which also meets WCAG 2.5.7 [S7][S20]. Vaul's 500 ms is not needed; stay under the cap.
*Evidence:* [S7][S20][S56][S59]. *Rule:* holds.

**R4. Loading: delayed, layout-matched skeletons and CLS guard (M).** *Where:* race list, race page, inbox, My races; banner images get `aspect-ratio`.
*Values:* show after 150–300 ms, keep ≥300–500 ms [S52]; nothing under ~1 s total if a spinner would flash [S12]; skeleton boxes match race-card and inbox-row geometry; static fill or a slow opacity change, **no sliding shimmer**; static under reduced motion. Single modules get a spinner. CLS ≤0.1, INP ≤200 ms as budgets [S57][S58].
*Evidence:* [S12][S13][S52][S53][S54][S58]. *Rule:* a sliding shimmer would "move on its own", so do not use it.

**R5. Optimistic save/unsave and inbox read, with an Undo toast (M).** *Where:* "save race", "remove from My races", archive, mark read; TanStack Query mutations; Mantine notifications.
*Values:* `cancelQueries` → snapshot → optimistic write → rollback on error → `invalidateQueries` on settle [S63]. Undo window ~6 s (my judgment; Sonner uses 4 s [S60]; W3C sets no number). Toast enter 220 ms, exit 150 ms. Pass `role: "status"` for non-error toasts (Mantine defaults to `alert` [S38]). Mantine already pauses on hover and focus [S38]. Keep an inbox entry or re-add path so the info exists elsewhere (WCAG 2.2.1 [S21]); use toasts only for undo and rare confirmations [S22]. Destructive actions get Undo or confirmation [S52].
*Evidence:* [S21][S22][S38][S60][S63]; confidence in the 2.2.1 reading is 55 (contested).

**R6. Route transitions: spike first (S spike, M rollout).** *Where:* tab switches (crossfade) and race card → race page (shared banner morph), Pages Router.
*Values:* crossfade 150–200 ms, no slides between top-level tabs; morph ≤350 ms (inside the 400 cap; the Next.js guide uses 400 [S8]); exit 150 ms / enter 210 ms [S8]; `::view-transition { pointer-events: none }` [S8]; unique `view-transition-name`s [S30]; durations 0 under reduced motion [S8]; no blur [S45]. Try React `<ViewTransition>` first because Next 16.5.3 already renders in `startTransition` [S32][S33]; do **not** call `document.startViewTransition` yourself [S33]; skip `use-view-transitions` [S34]. Browsers without support just do not animate [S26]. Browser Back will not animate (documented for the App Router [S8]); accept it.
*Go/no-go:* one hour to test on a real mid-range Android. If it janks or flickers, drop it; plain navigation is fine. *Confidence:* 53.

**R7. Small entrances with CSS, no new library (S).** *Where:* new list rows, popovers, menus.
*Values:* `@starting-style` (Baseline 2024) with `opacity` and `transform: scale(0.97 to 1)` [S23]; popover origin at the trigger; never start from `scale(0)` (start ≥0.9) [S5]. Do not use `transition-behavior: allow-discrete` to toggle `display` (Firefox) [S25]; use Mantine `Transition`/`Collapse` for those. If a list needs add/remove/reorder animation, AutoAnimate is ~4.3 kB gzip, MIT, honours reduced motion [S44]. Do not add a motion library unless a gesture needs it (33 kB, or ~5 kB + features, by vendor figures [S43][S52]).
*Evidence:* [S5][S23][S25][S43][S44].

**R8. Number and text polish (S).** *Where:* countdowns, finish times, distances, counters, headings.
*Values:* `font-variant-numeric: tabular-nums` [S62] (confirm Figtree has `tnum`); `text-wrap: balance` on headings (Baseline Widely available for the shorthand [S61]). Empty states with one next step, errors that keep input: from the Hunter's NN/g reads, not re-verified here.
*Evidence:* [S61][S62].

**R9. Guardrails (S).** *Where:* Playwright config and CI; design review.
*Values:* run E2E with reduced motion emulated plus one `no-preference` smoke test for sheet open/close (option name to confirm, see unverified); look at 390 px on a throttled CPU (4–6x) before shipping any new motion; lint or review for `transition: all` and animated blur. Budgets: INP ≤200 ms, CLS ≤0.1 [S57][S58].
*Evidence:* [S45][S46][S47][S52][S57][S58].

**R10. Do not do (evidence-backed).**
- No haptics via `navigator.vibrate`: iOS Safari has none [S27][S28].
- No parallax, scroll-jacked or scroll-driven decoration; no sliding shimmer; nothing that loops past 5 s [S19][S50].
- No blur animation or animated `backdrop-filter` on moving content [S45].
- No spotlight tour in v2 without the PO's go-ahead; see the tour section.

**Where the evidence suggests a rule change.**
1. "Off with reduced motion" → "movement off, short fades may stay". Evidence: [S30][S49][S50][S51]. Optional: Mantine's blanket "instant" is acceptable.
2. "Under 400 ms" stays, but add a working band: most motion ≤250 ms, large travel ≤350 ms [S1].
3. "Motion answers a press" stays. Tokens should name three cases that are still presses: sheet open, route change, undo toast.
4. "Don't move anything on its own" stays. It rules out the shimmer, pulsing beacons and auto-advancing tours.
