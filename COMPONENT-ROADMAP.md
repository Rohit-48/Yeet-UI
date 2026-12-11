# Yeet UI — component roadmap

Status: 32 components today. This list is what to add next, in priority order.

## Where Yeet UI stands

- **What it has:** the basics (button, input, toggle, tabs, modal, toast, …) plus "real objects as UI" widgets: Receipt Machine, Field Recorder, Keyboard, Scrapbook Calendar and PDF Viewer. Those widgets are the signature. Nobody else does them.
- **What's missing:** everyday form and navigation pieces that devs reach for in week one. The big gaps are Select/Combobox, Radio, Dropdown Menu, Drawer, Popover, Table, Pagination, Stepper, Skeleton, File Upload and OTP. The libraries that win (shadcn, BoldKit 45, Substrate 57) all cover these.
- **The other big category:** the animated libraries (React Bits 110+, Magic UI 150+, Aceternity) win on text effects and backgrounds. Yeet UI already has these inside `src/templates/crazy.js`, but only as template helpers. Promote them to real components.

**Strategy:** add each missing basic with a physical-object twist, so it's useful *and* on-brand.

---

## Tier 1 — Missing basics (build first)

| # | Component | Yeet twist | Must support |
|---|---|---|---|
| 1 | **Select / Combobox** | Options drop like a **vending machine** row; picked item clunks into the tray | Type-to-filter, arrow keys, Enter/Esc, `role=combobox` + `listbox` |
| 2 | **Radio Group** | Chunky **arcade buttons**, pressed one pops the others up | Arrow keys move selection, `role=radiogroup` |
| 3 | **Dropdown Menu** | Unfolds like a **paper fan / accordion folder** | `role=menu`, arrow keys, typeahead, submenus, closes on outside click |
| 4 | **Drawer / Sheet** | Slides out like a **filing-cabinet drawer** (with a handle) | Focus trap, Esc, swipe-to-close on mobile, bottom sheet variant |
| 5 | **Popover** | Pops up on a **spring with a sticky-note** look | Anchor positioning, flips at viewport edge, Esc, focus return |
| 6 | **Data Table** | **Ledger / spreadsheet paper**, sort arrows stamp in | Sort, filter, select rows, sticky header, horizontal scroll on mobile |
| 7 | **Pagination** | **Page-flip** numbers or a ticket-counter "now serving" display | Prev/next, `aria-current`, compact mobile mode |
| 8 | **Stepper / Wizard** | **Elevator panel**: floor lights up, doors slide between steps | Linear + free mode, validation per step |
| 9 | **Skeleton loader** | **Wet paint / blueprint** shimmer | Matches real layout, `aria-busy` |
| 10 | **File Upload / Dropzone** | **Mailbox or paper shredder** that eats the file, flag pops up | Drag-drop + click, progress, multi-file, type/size errors |
| 11 | **OTP / PIN Input** | **Rotary combination lock** or safe dial; door swings open on success | Auto-advance, paste whole code, `autocomplete="one-time-code"` |
| 12 | **Alert / Banner** | **Caution tape** or a stamped notice | Info/success/warning/error, dismiss, `role=alert` only for urgent |

## Tier 2 — Fun form extras (cheap wins, very shareable)

| # | Component | Idea |
|---|---|---|
| 13 | **Rating** | Stars that get **stamped**, or a row of reaction faces |
| 14 | **Number Stepper** | **Mechanical counter / odometer** that rolls digits |
| 15 | **Tag Input** | Tags are **price stickers** you peel off to delete |
| 16 | **Color Picker** | **Paint swatch fan deck** |
| 17 | **Segmented Control** | **Light switch bank / mixing-desk buttons** |
| 18 | **Range (two-thumb) Slider** | **Fader on a DJ mixer** |
| 19 | **Copy button / Code block** | Clipboard clip **snaps** shut, "copied!" stamp |

## Tier 3 — Signature widgets (the viral stuff, like Receipt Machine)

| # | Widget | What it does |
|---|---|---|
| 20 | **Slot Machine picker** | Already built in the Travel template ("Wander-o-matic") — promote it to a reusable random picker |
| 21 | **Scratch Card** | Scratch to reveal a coupon / spoiler / reward (canvas) |
| 22 | **Ticket Stub** | Event/boarding ticket with a **tear-off** stub and barcode |
| 23 | **Polaroid / Photo Booth** | Upload an image → it prints out and **develops** |
| 24 | **Cassette / Vinyl Player** | Audio player; reels spin, needle drops |
| 25 | **Corkboard / Sticky Notes** | Draggable notes, pins, string between cards (mini kanban) |
| 26 | **Gumball / Claw picker** | Random giveaway / "pick for me" |
| 27 | **Thermostat / Knob dial** | Rotary input for any value (Draggable rotation) |
| 28 | **CRT TV video player** | Video player with scanlines, channel-switch static |
| 29 | **Passport Stamp achievements** | Badges/achievements that get stamped in |

## Tier 4 — Effects (promote from `crazy.js` + add a few)

| # | Effect | Status |
|---|---|---|
| 30 | **Custom Cursor + trail** | Exists in `crazy.js` → make a documented component |
| 31 | **Draggable Stickers** | Exists → component |
| 32 | **Spin Badge** (circular text) | Exists → component |
| 33 | **Bouncy Text** (SplitText) | Exists → component |
| 34 | **Emoji Rain** | Exists → component |
| 35 | **Scramble / decode text** | New (GSAP ScrambleText, free now) |
| 36 | **Number counter / odometer roll** | New |
| 37 | **Grain / halftone background** | Exists as CSS → component with options |
| 38 | **Scroll-velocity skew & giant outline text** | Exists → component |

---

## What every component needs (the checklist)

Use this before shipping anything.

**Accessibility (the thing playful libraries usually skip)**
- Follow the WAI-ARIA Authoring Practices pattern for that widget (combobox, menu, dialog, tabs, radiogroup…).
- Full keyboard use: Tab in/out, arrows inside, Enter/Space to act, Esc to close.
- Visible focus ring that fits the style (thick black outline + offset works).
- Real elements first: `<button>`, `<input>`, `<dialog>`. Fancy visuals go on top, not instead.
- Colour contrast of 4.5:1 for text, even on the loud colours.
- Touch targets of at least 44×44px.

**Motion**
- `prefers-reduced-motion`: keep the state change, drop the bounce. (`reduced` helper already exists.)
- Animation must explain what happened (opened, saved, deleted), not just decorate.
- Kill GSAP tweens, ScrollTriggers and Draggables on destroy; no leaks when the component is removed.
- Animate only `transform` and `opacity` where possible.

**Sound**
- Off by default or one global mute; never autoplay sound on page load.
- Map to the existing `yeet.sound` names (pop, thud, tick, chaching…).

**Mobile**
- Works at 360px wide with no horizontal scroll.
- Drag/swipe has a tap fallback; hover effects have a tap equivalent.

**API & docs**
- Works from plain HTML (`data-*` attributes) *and* JS (`yeet.select(el, opts)`).
- Emits events (`change`, `open`, `close`) so it works with any framework.
- Theming through the existing CSS tokens; dark mode tested.
- Registry entry with a live demo, copy-paste HTML, options table and keyboard table.

---

## Suggested next 5

1. **Select / Combobox (vending machine)** — biggest gap, every form needs it.
2. **Drawer** — needed by every mobile nav and template.
3. **Data Table (ledger)** — unlocks a "dashboard" template.
4. **OTP Input (safe dial)** — very shareable, small to build.
5. **Promote the `crazy.js` effects** — 6 components almost for free, and it's the stuff people screenshot.
