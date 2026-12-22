---
name: runify
description: A simple, familiar running app. Race banners bring the colour, everything around them stays quiet.
colors:
  course: '#1449d6'
  page: '#f5f7fa'
  surface: '#ffffff'
  ink: '#18202a'
  muted: '#566172'
  line: '#dde2e9'
  ask: '#fff0cf'
  ask-ink: '#3d2a00'
  now: '#ffb938'
  stamp: '#c01f2e'
  cal-pack-1: '#ffd78f'
  cal-pack-2: '#f7b3a1'
  cal-pack-3: '#d9c7f5'
  cal-registration: '#bfe6cd'
  course-dark: '#759aff'
  page-dark: '#0f1319'
  surface-dark: '#181e27'
  ink-dark: '#d5dbe5'
  muted-dark: '#9aa5b7'
  line-dark: '#364152'
  ask-dark: '#3a2c0d'
  ask-ink-dark: '#ffe3ae'
  now-dark: '#ffb938'
  stamp-dark: '#ff8f93'
  cal-pack-1-dark: '#5c4210'
  cal-pack-2-dark: '#6b2a1a'
  cal-pack-3-dark: '#4a3577'
  cal-registration-dark: '#1f5436'
typography:
  race-name: { fontFamily: Figtree, fontSize: 26px, fontWeight: 700, lineHeight: 1.12 }
  section: { fontFamily: Figtree, fontSize: 20px, fontWeight: 700, lineHeight: 1.2 }
  number: { fontFamily: Figtree, fontSize: 40px, fontWeight: 800, lineHeight: 1 }
  body: { fontFamily: Figtree, fontSize: 16px, fontWeight: 400, lineHeight: 1.42 }
  small: { fontFamily: Figtree, fontSize: 15px, fontWeight: 400, lineHeight: 1.42 }
  banner: { fontFamily: Outfit, fontWeight: 800, lineHeight: 1.05 }
rounded: { control: 10px, card: 14px, full: 9999px }
spacing: { gutter: 16px, card: 15px, gap: 10px, section: 26px, touch: 44px }
components:
  card: { background: '{colors.surface}', rounded: '{rounded.card}', padding: '{spacing.card}' }
  button-primary: { background: '{colors.course}', color: '{colors.surface}', rounded: '{rounded.control}' }
  ask-card: { background: '{colors.ask}', color: '{colors.ask-ink}', rounded: '{rounded.card}' }
  stamp: { color: '{colors.stamp}', size: 236px }
---

# Design

How runify looks. How it behaves is in [EXPERIENCE.md](EXPERIENCE.md). The picture of both is the [approved prototype](_bmad-output/initiative-runify-icu/design-explorations/2026-12-19-combined.html) (PO, 2026-12-19). These documents win where they differ from it.

The v1 screens in `apps/web` still have the older look. They change with the redesign in the [roadmap](_bmad-output/initiative-runify-icu/roadmap.md). New screens follow this document.

## Brand & Style

Simple and familiar, like an app the runner already knows. One thing on each screen carries the energy: the race banner. The second memorable thing is earned: the stamp on a finished race.

## Colors

- `{colors.course}` is for actions, the current selection and progress. Nothing decorative.
- `{colors.ask}` is for a question or a warning that needs the runner. One per screen.
- `{colors.now}` marks today's step on a timeline.
- `{colors.stamp}` is stamp ink and nothing else.
- Cancelled and destructive use Mantine red, always with a word.
- Calendar bars: race day in `{colors.course}`, registration in `{colors.cal-registration}`, race pack in the three `cal-pack` colours, one per distance. Every bar has a text label.
- Dark values end in `-dark`. Text on every pair is at least 4.5:1; stamp lettering on its faded banner is at least 3:1, and the time is always repeated as plain text. Use the CSS variables in `apps/web/src/styles/globals.css`, never a value.

## Typography

Figtree for the app. Outfit only inside banners and stamps. Both are served from our own app, not from a font CDN. Nothing a runner must read is under 13px; body is 16px so iOS does not zoom into fields. Times and counts use tabular numbers.

## Layout & Spacing

Phone first, 390px, and no sideways page scroll at 320px. Content sits on a `{spacing.gutter}` gutter. Only these scroll sideways: shortcuts, race cards on Home, and calendar months. Every touch target is at least `{spacing.touch}` in both directions.

## Elevation & Depth

Flat. A card is a white surface on the grey page, with no shadow and no card inside a card. Only a floating button has a shadow.

## Shapes

`{rounded.card}` for cards and banners, `{rounded.control}` for buttons and fields. The banner at the top of a race page runs edge to edge with square corners.

## Components

| Component | Look |
| --- | --- |
| Banner | 16:9 drawing made from the race name: flat sky, one scene, a sun that never touches the name. Eight colour sets, five scenes (road, city, hills, coast, track). Slim and square sizes; square has no text |
| Race card | Banner, name, date and place, days to train, progress bar, preparation list |
| Fact tile | Small label, one strong fact. Four on Home, two per row |
| Shortcuts | Plain text tabs with a line under the current one |
| Message | Round icon by topic, title, what changed, short time. Unread: bold title, blue icon and a dot. Grouped under Today, This week and Earlier in one white list |
| Floating button | One per screen, for its main next step, bottom right in reach of the thumb. Always with words. Never covers saving |
| Section | Title left, layout buttons right when the section offers a choice |
| Timeline | One line, a dot per step, smaller dots for sub-points. Filled is done, yellow is now, open is coming |
| Pack days | Under a race pack sub-point, one block per day, filled on the days that distance can collect |
| Calendar | Month grid, bars stacked so overlapping dates can all be read |
| Year line | January to December, filled dots for finished races, open dots for coming ones |
| Stamp | Round ink stamp wider than the banner is high, turned about 10 degrees, pressed across a faded banner. Race name, time, distance, date |
| Sheet | Phone: slides up from the bottom, rounded top corners, at most 90% of the screen high. Desktop: side drawer on the right |
| Flag | Our own small SVG, with the country name as its label. Never an emoji |

### Icons

Tabler icons only (`@tabler/icons-react`), drawn in lines. An icon helps to find a row or an action at a glance; the words next to it always say the same. One meaning has one icon everywhere, listed in `apps/web/src/components/meanings.ts`. No icons in running text or on every button.

### Built with Mantine

The prototype shows the look to reach, not pixels to copy. Where Mantine's own spacing or behaviour is close enough, Mantine wins. Colours, fonts and corners go in `apps/web/src/lib/theme.ts`, so every component gets them at once.

| Part | Built with |
| --- | --- |
| Buttons, fields, cards, switches, menus | Mantine, styled by the theme |
| Layout and view choice | `SegmentedControl` |
| Timeline and sub-points | `Timeline`, with our own sub-point list |
| Header that returns | `use-headroom` |
| Shortcuts that follow | Our own; `use-scroll-spy` picks the nearest heading, so a long section would lose its tab halfway |
| Remembered choices | `use-local-storage` |
| Bottom sheet and side drawer | `Drawer`, `position` bottom or right |
| Race cards on Home | CSS scroll snap; no carousel package |
| Banner, stamp, year line, calendar with overlapping bars, flags | Our own components with CSS modules |

There is no second UI library and no Tailwind.

## Do's and Don'ts

- Do let the banner be the only loud thing on a screen.
- Do repeat the finish time as plain text near the stamp.
- Don't put a stamp on a race that is not finished, or use it as a badge or a button.
- Don't use capitals for labels, small labels above headings, or emoji.
- Don't use an icon that says nothing. See Icons.
- Don't move anything on its own. Motion answers a press, stays under 400ms, and is off with reduced motion.
