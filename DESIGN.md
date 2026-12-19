# Design

## World: the blue line

Big marathons paint a blue line on the road: the shortest legal way to the finish. Here it is the runner's season. It runs down My season with every race as a mark on it, fills the header of a race page, and marks the current tab. Nothing else is decorative.

## Colour

| Token | Use |
| --- | --- |
| `course` (blue) | The line, primary actions, current selection. Shade 7 light, 4 dark |
| `flare` (orange) | Time pressure and change only: countdown under 30 days, closing dates, clashes |
| `red` | Cancelled, destructive |
| Ground | Cool road grey `#f3f5f8`, surfaces white; dark `#0f1319`, surfaces `#181e27` |

Swim, bike and run are told apart by icon and word, never by colour alone.

## Type

Sofia Sans for text, Sofia Sans Condensed for headings, dates and distances: the narrow lettering of road signs, big numerals that fit a phone. Numbers are tabular. Body is 16 px.

## Phone first

- Signed-in pages have a bottom tab bar under 62em; secondary pages live in the menu.
- Touch targets are at least 44 px high. Inputs are 16 px so iOS does not zoom.
- Filters collapse behind one button. The race list is grouped by month with sticky month headings.
- No sideways page scroll at 320 px.

## Rules

- Date block: weekday, day, month. Struck through when the race is off.
- One raised level: hairline border or none. No shadows on content, no card inside a card.
- Motion only for state, under 200 ms, off with reduced motion.
- Sentence case. No kicker labels, no emoji, no decorative icons.
