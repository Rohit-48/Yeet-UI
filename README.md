# yeet/ui ✦

**Loud, GSAP-animated UI components for plain HTML. Copy, paste, ship. ⚡**

[![yeet/ui in action: keyboard, typing test, receipt machine, folder box and widgets](media/preview.gif)](media/yeet-ui-headliners.mp4)

▶ **[Watch the full demo with sound](media/yeet-ui-headliners.mp4)** (57 s): every click, thock and printer buzz is synthesized live by the library.

yeet/ui is our in-house component library: loud colors, chunky ink borders, hard offset shadows and smooth [GSAP](https://gsap.com) motion. It's plain HTML classes plus one `yeet.init()` call, so it drops into plain HTML, React, Vue, Astro, or anything else that renders HTML.

This repo contains the library and a five-page showcase site with live demos, copy-paste code, API tables, design tokens, a theme remixer and ⌘K search.

- **24 components**, from buttons and modals to a working tape recorder, a POS receipt machine and a mechanical keyboard
- **No build step required**: CSS classes, `data-*` attributes and one init call
- **Sounds built in**: every click, beep and printer buzz is synthesized with the Web Audio API, so there are no audio files to ship
- **Respects `prefers-reduced-motion`** everywhere

---

## Contents

- [Quick start](#quick-start)
- [Use it in your project](#use-it-in-your-project)
- [Components](#components)
- [The headliners](#the-headliners)
- [Theming](#theming)
- [Project structure](#project-structure)
- [Adding a component](#adding-a-component)
- [Accessibility](#accessibility)
- [Browser support](#browser-support)
- [Tech](#tech)

---

## Quick start

Requires Node 20.19+ or 22.12+ (Vite 8).

```bash
npm install
npm run dev       # showcase site at http://localhost:5173
npm run build     # production build → dist/
npm run preview   # serve the production build
```

## Use it in your project

### 1. Copy the files you need

The core is two stylesheets and one script. The rest is optional, so copy it only if you use those components.

| File | What it's for | Needed for |
|---|---|---|
| `src/styles/tokens.css` | colors, type, radius, shadows, easings | everything |
| `src/styles/components.css` | every core `.y-*` class | everything |
| `src/components.js` | behaviours + `yeet.init()` | everything |
| `src/sound.js` | synthesized sound kit | Folder Box, Recorder, Receipt Machine, Keyboard |
| `src/search.js` | ⌘K search palette | Search |
| `src/widgets.js` + `src/styles/widgets.css` | live clocks, weather, counters | Clocks, Weather, Widget Board |
| `src/recorder.js` + `src/styles/recorder.css` | tape recorder + blueprint sheet | Field Recorder |
| `src/pos.js` + `src/styles/pos.css` | POS terminal, receipts, shopping bag | Receipt Machine |
| `src/kbd.js` + `src/styles/kbd.css` | mechanical keyboard + typing test | Keyboard |

> `components.js` imports the optional modules. If you leave a module out, remove its `import` line and its `init()` call too.

### 2. Install GSAP and load the styles

```bash
npm i gsap
```

```html
<link rel="stylesheet" href="/ui/tokens.css" />
<link rel="stylesheet" href="/ui/components.css" />
```

Fonts are optional but part of the look: **Bricolage Grotesque**, **Space Grotesk** and **JetBrains Mono** from Google Fonts.

### 3. Initialise

```js
import { yeet } from "./ui/components.js";

yeet.init(); // wires up everything on the page

yeet.toast("Shipped! 🚀", { emoji: "✅", bg: "var(--y-lime)" });
```

Added markup after page load? Call `yeet.init(container)` on the new element.

### 4. Write markup

```html
<button class="y-btn y-btn--pink" data-toast="Shipped!">Ship it</button>
```

The docs page has copy-paste HTML and a full API table for every component.

## Components

| Category | Components |
|---|---|
| **Actions** | 🔘 Button |
| **Forms** | ⌨️ Input · 🎚️ Toggle · ✅ Checkbox · 🎛️ Slider |
| **Display** | 🏷️ Badge & Chip · 🃏 Card · 🪗 Accordion · 🧑‍🎤 Avatar · 🎞️ Marquee · 🗂️ Folder Box |
| **Navigation** | 📑 Tabs · 🔍 Search (⌘K) · 🧭 Navbar |
| **Overlays** | 🪟 Modal · 💬 Tooltip |
| **Feedback** | 🍞 Toast · ⏳ Progress |
| **Widgets** | 🕰️ Clocks · ⛅ Weather · 🧩 Widget Board · 📼 Field Recorder · 🧾 Receipt Machine · ⌨️ Keyboard |

## The headliners

These are the showpiece components. They're live and playable on the home page. Most of them are built by `yeet.init()` from a single empty element.

### ⌨️ Keyboard

A 65% mechanical keyboard. It mirrors your real keypresses, plays thock, clicky or creamy switch sounds, and shows your WPM on a small display. It has a volume knob and four themes (default, `retro`, `cyber`, `pastel`).

```html
<div class="y-kbd" data-kbd data-theme="cyber"></div>

<!-- on-screen keyboard for an input -->
<div class="y-kbd" data-kbd data-target="#search"></div>

<!-- typing test -->
<div class="y-kbd-test" data-kbd-test="#board"></div>
<div class="y-kbd" id="board" data-kbd></div>
```

### 🧾 Receipt Machine

A POS terminal for checkout pages. Items beep onto the screen and PAY runs a fingerprint scan. After a cha-ching, the receipt prints line by line with printer sounds, then tears off into a tray. It comes with an editable shopping bag (quantity steppers, remove) and four use-case presets.

```html
<div class="y-cart" data-bag="#pos">
  <button class="y-cart__item" data-name="Hoodie" data-price="48" data-emoji="🧥">…</button>
  <button class="y-btn" data-pos-checkout="#pos">Checkout →</button>
</div>
<div class="y-pos" id="pos" data-pos data-tray="#tray"></div>
<div class="y-receipt-tray" id="tray"></div>
```

| Preset | What it adds |
|---|---|
| `data-theme="cafe"` | on-screen tip prompt, kraft paper receipt |
| `data-theme="restaurant"` | tip prompt + split bill |
| `data-theme="grocery"` | unit prices, member deals (`data-was`), "you saved" |
| `data-theme="ticket"` | event stub with ADMIT n, seats, gate and a QR-style code |

Load your own products with `yeet.bag(el).setProducts([...])`. The machine fires `pos:add`, `pos:change`, `pos:checkout`, `pos:printed` and `pos:tear`.

### 📼 Field Recorder

A tape recorder that actually records from the mic. The reels spin at tape speed, the amber screen shows the live waveform, and ◀◀ rewinds. If the mic is blocked, it falls back to a demo tape. Includes a blueprint spec-sheet wrapper with callout lines that are drawn automatically.

```html
<div class="y-rec" data-recorder></div>
```

Listen for `recorder:saved` to get the recording as a `Blob`.

### 🗂️ Folder Box

A storage box of folder cards with a cat whose eyes follow the cursor. Tap a folder to open it as a two-page spread. "next →" shuffles the front folder to the back, and the box holds up to 12 folders. Anything in `[square brackets]` is highlighted as a fill-in slot.

### 🕰️ Clocks · ⛅ Weather · 🧩 Widget Board

Home-screen style widgets. Analog, world and digital clocks run live in any IANA time zone (`data-tz="Asia/Tokyo"`) from one shared ticker. There are weather cards, wind and sunrise cells, and counters that count up as they scroll into view. All of them scale from one variable, `--u`.

## Theming

Override tokens, not components. Paste a theme after `tokens.css`:

```css
:root {
  --y-lime: #3dffc5;   /* primary accent */
  --y-pink: #9b5cff;   /* pop color */
  --y-radius: 22px;
  --y-shadow: 7px 7px 0 var(--y-ink);
}
```

The **Usage → Theme remix** page builds this for you with live controls. The device components (keyboard, receipt machine, recorder) also expose their own variables, such as `--w` for size and `--accent`, `--alpha` or `--body` for colors. See each API table.

## Project structure

```
yeet-ui/
├─ index.html · components.html · docs.html · tokens.html · usage.html
├─ partials/             shared head, navbar, footer, overlays (injected at build time)
├─ public/               favicons, hero image
├─ src/
│  ├─ components.js      library core + yeet.init()
│  ├─ widgets.js         clocks, weather, counters
│  ├─ recorder.js        field recorder + blueprint
│  ├─ pos.js             receipt machine, receipts, shopping bag
│  ├─ kbd.js             keyboard + typing test
│  ├─ sound.js           Web Audio sound kit
│  ├─ search.js          ⌘K palette
│  ├─ registry.js        every component's demos, code and API (drives the docs)
│  ├─ render.js          tiles + doc sections built from the registry
│  ├─ shell.js           site shell: page transitions, loader, cursor, footer, search index
│  ├─ pages/             one script per page
│  └─ styles/            tokens, components, widgets, recorder, pos, kbd, site, pages
└─ vite.config.js        multi-page build + the partials plugin
```

## Adding a component

1. Write the styles in `src/styles/components.css` (or a new stylesheet imported from `src/shell.js`) and any behaviour in `src/components.js`, hooked into `init()`.
2. Add an entry to the `components` array in `src/registry.js`:

```js
{
  id: "sticker", name: "Sticker", emoji: "🌟", category: "Display", color: "pink",
  desc: "What it is, in one or two sentences.",
  mini: `<span class="y-sticker">wow</span>`,             // tile preview
  groups: [{ label: "Default", html: `<span class="y-sticker">wow</span>` }],
  api: [[".y-sticker", "class", "What this class does."]],
}
```

It then shows up in the Components grid, the Docs page and sidebar, and ⌘K search.

## Analytics (showcase site only)

The showcase site can send product analytics to [PostHog](https://posthog.com). The library files never include tracking: `src/analytics.js` is part of the site and only listens to the events the components already fire.

- **Off by default.** Copy `.env.example` to `.env` and set `VITE_POSTHOG_KEY` and `VITE_POSTHOG_HOST` to turn it on.
- **Lazy-loaded.** `posthog-js` loads after the page goes idle, and only when the keys are set.
- **Stores nothing in the browser** by default. For unique-visitor counts without cookies, enable *Cookieless tracking* in your PostHog project settings, then set `VITE_POSTHOG_COOKIELESS=true`.
- **Events:** `search_result_selected`, `typing_test_completed`, `recording_saved` (real mic recordings only), `demo_checkout_completed`, plus pageviews and unhandled errors. No typed text, audio or product names are sent.

## Accessibility

- Native inputs sit under the custom toggles and checkboxes, and all interactive parts are real `<button>`s.
- Tabs, accordion, modal, search, the folder view, the recorder and the keyboard have ARIA roles and labels. The modal and folder view trap focus.
- Full keyboard support: tabs, search, the folder box (← → Enter), the receipt machine keypad, and the keyboard's volume knob (arrow keys).
- Every animation respects `prefers-reduced-motion`.
- Sounds start only after a user gesture, and the components that make sound have a mute or volume control.

## Browser support

Current Chrome, Edge, Firefox and Safari. Some components rely on container query units (`cqw`), `color-mix()` and `@property`. The Field Recorder needs `MediaRecorder` and microphone permission to record; without them it falls back to a demo tape.

## Tech

[GSAP](https://gsap.com) 3 (ScrollTrigger, Flip, Draggable, Inertia) · [Vite](https://vite.dev) 8 · vanilla JS · CSS custom properties · Web Audio API

---

made with 💖 + GSAP
