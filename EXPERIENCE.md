# Experience

How runify behaves. Looks are in [DESIGN.md](DESIGN.md), product rules in the [spec](_bmad-output/initiative-runify-icu/spec-runify-icu/spec-runify-icu.md), words in the [glossary](_bmad-output/initiative-runify-icu/spec-runify-icu/glossary.md). This describes the approved redesign; what is built so far is in the [ticket tree](_bmad-output/initiative-runify-icu/tickets.toml).

## Foundation

A web app used mostly on a phone. Mantine 9 gives the base behaviour; this document only says what we add.

## Information Architecture

| Place | Answers |
| --- | --- |
| Home | What is next, and is there anything I must do? Highlights only |
| Races | Which races can I join? |
| My races | Everything I saved, coming and finished, one year at a time. A year switch sits next to the year line; races without a date are under "No date yet" |
| Inbox | What changed? |
| Race page | Everything about one race, and my own things for it |

- The bottom tab bar holds Home, Races, My races and Inbox. A race page has no tab bar.
- Race page order: My stuff, Overview, Dates, Race pack, Distances, Place. Without the race saved, My stuff is left out and Overview is first.

## Voice and Tone

Plain, short English. A button says what happens: "Delete 3 files", "Stamp it". A message that deletes something states the date.

## Component Patterns

- **Header on a race page:** hides when scrolling down, returns on any scroll up.
- **Shortcuts:** stay at the top, scroll to the section, and follow the section on screen.
- **Layout choice:** Dates offers timeline, cards or calendar; Distances offers cards or a short list. Only sections that gain from it get a choice. The choice is remembered for that section on every race.
- **View choice:** Races has list, grid and photo. My races has list, cards and calendar. Remembered as well.
- **Sub-points:** a step on the timeline gets them when distances or registration phases have their own dates.
- **Calendar:** overlapping dates each get their own row. It keeps its month when the screen turns or changes size.
- **Banner:** a race without a picture gets one from its name, the same one every time. Only admins see the maker, on the create and edit forms: scene, colours, show the name, "Make another".
- **Sheet:** for a short task that should not leave the page: filters, save a race, add a finish time, add a memory. Bottom sheet on a phone, side drawer on desktop. It has a visible close button and closes with the browser's back button. Long forms get a page; deleting gets a small dialog.
- **Next step while editing a race:** a floating "Next" stays at the bottom of the screen on every step. The bar with unsaved changes sits under it, never behind it.
- **Start list:** on Home until its four steps are done or it is skipped. The guide page can bring it back.
- **Tour:** a sheet with one feature per step, Back, Next and Skip. It opens only on request, from the start list or the guide page.
- **Map:** loads when the runner taps it.
- **Notes:** private, one per saved race.

## State Patterns

| State | What the runner sees |
| --- | --- |
| Nothing saved | Home invites them to find a race |
| No exact date | "Around July 2028", no countdown |
| Cancelled or postponed | The word on the race, date struck through, no countdown |
| Several distances of one race | Each is its own entry with its own papers, time and medal. No clash. Messages and Home name the distance |
| Finished, no time yet | A field for the time and "Stamp it" |
| Finished with a time | The stamp across the banner |
| Race papers | First in My stuff while the race is ahead and while "Keep your race papers?" is open, last after that. Nothing can be added once the race is over. One message the day after the race asks for the time, the memories and what to do with the papers. Without an answer: reminder on day 7, deleted on day 30 |
| Memories still empty | Offered inside the Memories card, never in a card of their own |
| Archived | Hidden, no messages, nothing deleted. "Bring it back" undoes it; only "Delete" is final |

## Interaction Primitives

Tap and scroll. Swiping is always a shortcut for something a button or scroll also does. The stamp lands once, when the time is saved.

## Accessibility Floor

- Everything works with a keyboard, with visible focus.
- The current tab, shortcut and layout are announced, not only coloured.
- Banners, stamps, flags and the year line have a text label. Calendar bars and statuses never rely on colour alone.

## Key Flows

1. **Raka collects a race pack.** Opens the race from Home, presses Dates, sees the half marathon pack is 10 to 14 December, presses Race pack and reads what a friend must bring.
2. **Raka finishes.** Opens the race that evening, types the time, presses "Stamp it", and the stamp lands on the banner. The next day runify asks for what is still empty.
