# SquaredMc

The SquaredMc marketing site (squaredmc.com), rebuilt outside Framer as a
standalone Vite + React + TypeScript app so it can be worked on from anywhere —
including an iPad via Claude Code — with no dependency on the Framer editor.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with HMR |
| `npm run build` | Typecheck (`tsc -b`) then production build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run lint` | oxlint |

## Structure

```
src/
  App.tsx                          page composition, settled pane -> palette
  index.css                        reset, shared pane type, header nav
  components/
    SquaredMcIntroHero.tsx         animated hero (ported from Framer)
    HeroCopy.tsx                   opening marketing copy (first stage pane)
    ScrollHandoffSection.tsx       pinned stage, horizontal pane handoff
    WorkPane.tsx                   Selected work panes + What's next
    WorkPane.css                   their layout (desktop, mid, phone, reduced)
  lib/
    handoff.ts                     pure keyframe + settled-pane + anchor maths
    layout.ts                      SQUARES_SLICE, FOOTER_HEIGHT
    palette.ts                     SquarePalette, DEFAULT_PALETTE
    work.ts                        work pane content, palettes, rail
public/
  work/<app>/                      icon + three screens per app (WebP)
  shared/app-store-badge.svg       Apple's badge, used here and by nearempty/
  nearempty/, climber/             the apps' own static sites
```

### `SquaredMcIntroHero.tsx`

Ported directly out of Framer, where it was a Code Component. Changed in the
port: the `framer` import and the `addPropertyControls` block were removed, and
each property control became a normal React prop carrying the same default
value. **Every physics constant and animation timing is the tuned Framer
value** — they were arrived at through a lot of small iterations, so treat the
numbers in that file as deliberate.

It covers: the logo intro-draw (border wipe → letter-pixel cascade), the cursor
"liquid pixel-push" distortion on the logo letters *and* the logo border, the
72 floating background squares with cursor-push physics, and the scroll-driven
shrink of the logo into a sticky header mark.

It also takes a `palette` (see [Squares take on the app's
colours](#squares-take-on-the-apps-colours)): only the squares' border colours
follow it. No physics constant or animation timing changed for that.

Deliberate changes from the Framer source: the border is now made of pushable
blocks rather than a static path, both letters and border render on a finer
block grid, every block carries a bleed so the seams between blocks don't show,
and the logo's outer glow (a three-layer white `box-shadow`) has been removed —
see [The logo block grid](#the-logo-block-grid).

Two things worth knowing:

- **Filename.** In Framer this file existed under two spellings at different
  points — `SquaredMcIntroHero.tsx` and `SquareMcIntroHero.tsx` (missing the
  "d"). `SquaredMcIntroHero.tsx` is the single canonical name here.
- **Logo sizing is pure CSS** — `min(460px, 82vmin, 86vw)`. It used to be a JS
  `window.innerWidth` calculation, which rendered oversized on narrow
  viewports. Don't reintroduce that; verified at 375px wide, the logo lands at
  307.5px with no horizontal overflow.

The scroll-shrink reads `window.scrollY` directly and does nothing on its own —
it needs real content below it to scroll through. `HeroCopy` and
`ScrollHandoffSection` provide that.

### `ScrollHandoffSection.tsx`

The pinned content stage. **Every text block on the page lives in here and hands
off horizontally — nothing scrolls vertically past anything else.** `App.tsx`
passes it an ordered `panes` array of seven:

| # | pane | component | anchor |
| --- | --- | --- | --- |
| 0 | intro | `HeroCopy` | |
| 1 | What we do | `TextPane` | |
| 2 | NearEmpty | `WorkPane` | `#work` |
| 3 | Netti | `WorkPane` | `#work-netti` |
| 4 | Climber | `WorkPane` | `#work-climber` |
| 5 | What's next | `NextPane` | `#work-next` |
| 6 | Contact | `ContactPane` | `#contact` |

`TextPane` takes `label` and `paragraph` as optional, so passing `heading`
alone gives a heading-only pane in the identical type style as every other
section header. That type lives once, as classes in `index.css`
(`.pane-eyebrow`, `.pane-heading`, `.pane-paragraph`, `.pane-link`), shared by
`TextPane`, `ContactPane` and the work panes, which need media queries on top
of it.

The content panel clips **sideways only** (`overflow-x: clip`, `overflow-y:
visible`), so the parked panes at ±100% stay hidden. Nothing rises out of its
top edge any more: the squares draw over anything in the squares strip (see
the work panes' Layout), so the work panes' phones stay below it. `clip` rather
than `hidden` means the panel is never a scroll container, so focusing a link
in a parked pane can't scroll the panes sideways.

`onSettledPaneChange` reports which pane is settled (fully arrived and not yet
leaving), or `null` mid-handoff, using `settledPaneAt` in `handoff.ts`.
`onCurrentPaneChange` reports the pane on screen, never `null`: the leaving one
until it's gone at the handoff's midpoint, then the arriving one
(`currentPaneAt`). Both fire only on change, and never in the reduced-motion
branch.

`overlay` is a layer that stays put across a run of panes while they hand off
underneath it. It arrives exactly as its first pane does and leaves exactly as
its last does (`spanKeyframes`, which `paneKeyframes` is the one-pane case of),
is laid out like a pane, and lets pointer events through to the panes, so
anything clickable in it takes them back with `pointer-events: auto`. The work
panes' shared rail is the one user. It isn't rendered in the reduced-motion
branch.

#### The squares slice

The stage's content panel starts `squaresSlice` (default `0.3`) down the
viewport and the shell paints no background of its own, so the top 30% is never
covered and the hero's floating squares stay visible — and pushable — for the
whole page.

`src/lib/layout.ts` owns the fraction as a single `SQUARES_SLICE` constant, used
by **both** components: the stage won't paint over that strip, and the hero's
`squaresCompressTo` confines the squares to exactly it. They have to match, so
change it in one place.

The "scroll stops at 70vh" behaviour falls out of the sticky mechanics rather
than any scroll maths — the panel rides up with the page until the frame pins at
`top: 0`, at which point its top edge is at 30vh and it goes no further:

| scrollY | panel top |
| --- | --- |
| 0 | 130vh |
| 360 | 80vh |
| 720 | **30vh — pinned** |
| 2000 | 30vh |
| 3600 | 30vh |

#### Sequential handoff

This is the thing Framer's per-layer Scroll Animation panel couldn't do. There,
every layer's animation runs across the *entire* scroll range independently, so
outgoing and incoming content always moved together. Here every pane reads the
same `scrollYProgress` and maps it through its own keyframe window.

The timeline alternates **hold** and **handoff** phases, both measured in vh of
scroll:

```
hold 0 │ handoff 0 │ hold 1 │ handoff 1 │ hold 2
├──────┼───────────┼────────┼───────────┼──────┤
pane 0 │  0 ──► 1  │ pane 1 │  1 ──► 2  │ pane 2
```

Within one handoff the outgoing pane exits over `[0, handoffMidpoint]` and the
incoming one arrives over `[handoffMidpoint, paneSettledAt]`. Verified against
the real `paneKeyframes` output for the current 7 panes at the current pacing
(20,000 samples across the range): inputs are monotonic, **never more than one
pane is in motion** at any progress, and `settledPaneAt` returns a pane exactly
when that pane sits at 0% with nothing else moving, and `null` otherwise.

#### Every pane gets a real stop

Rests used to be derived from the tail of each handoff window — whatever was
left after `paneSettledAt`. That gave the first pane a decent hold but left the
middle ones with about 18vh, so they slid in and kept going and you could scroll
straight past them without the text ever settling.

`scrollPerHold` now buys each pane an explicit rest phase of its own:

| pane | rest |
| --- | --- |
| intro | 70vh |
| what we do | 80vh |
| NearEmpty, Netti, Climber | 80vh each |
| what's next | 80vh |
| contact | 80vh |

The middle and last panes get a little more than `scrollPerHold` because the
tail of the handoff that delivers them — the `1 - paneSettledAt` remainder,
10vh at the current 100vh handoff — is also time at rest. The first pane has
no arriving handoff, so it gets exactly its hold.

#### Pacing knobs

All props: `squaresSlice` (0.3), `scrollPerHandoff` (100vh), `scrollPerHold`
(70vh), `handoffMidpoint` (0.45), `paneSettledAt` (0.9), `ease`.

Total stage height is `100vh + (panes x scrollPerHold) + ((panes - 1) x
scrollPerHandoff)` — **1190dvh** for the current seven. Every pane costs
`scrollPerHold + scrollPerHandoff` = 170vh.

`scrollPerHandoff` was 180vh. That gave 920dvh for four panes, but 1670dvh for
seven, which was too long, so it dropped to 100vh: 29% shorter, and only 270dvh
more than the old four-pane page. Each pane slides out over 45vh and the next
slides in over 45vh. The holds are unchanged, so every pane still gets a real
stop.

#### Nav links and `paneAnchors`

The panes live inside a pinned frame, so a plain `#id` on a pane would jump to
the frame rather than to the scroll position where that pane is on screen.
`paneAnchors` takes an id per pane (index-aligned with `panes`) and drops a
zero-size anchor into the outer spacer at `paneRestStart(i)` =
`i * (scrollPerHold + scrollPerHandoff)`, the start of that pane's hold phase,
which is after it has finished arriving.

The runway is 1090dvh (1190 minus the 100dvh frame), and each unit is 170dvh:

| anchor | pane | offset | progress | settles from |
| --- | --- | --- | --- | --- |
| `#work` | 2 NearEmpty | 340dvh | 0.3119 | 330dvh |
| `#work-netti` | 3 Netti | 510dvh | 0.4679 | 500dvh |
| `#work-climber` | 4 Climber | 680dvh | 0.6239 | 670dvh |
| `#work-next` | 5 What's next | 850dvh | 0.7798 | 840dvh |
| `#contact` | 6 Contact | 1020dvh | 0.9358 | 1010dvh |

"Settles from" is `(i - 1) x 170 + 70 + 100 x 0.9`, where the arriving handoff
reaches `paneSettledAt`. Every anchor sits 10dvh after its pane settles, so
each one lands on a pane at exactly `0%`. Checked in the browser at 1440x900:
the nav's Contact link landed at 1020dvh (progress 0.9358), Work at 340dvh, and
the rail's Climber segment at 680dvh. The jump is instant rather than smooth,
because `index.css` deliberately keeps `scroll-behavior: auto`.

The nav is **Work, NearEmpty, Netti, Climber, Contact**. Work goes to `#work`
(the NearEmpty pane), Contact to `#contact`, and the three app links go to
their own sites, as before. Under 480px the tracking, gaps and the header's
right padding tighten (`.site-header` and `.header-nav` in `index.css`); at
375px the five need 266px of the 275px beside the mark. Under 375px the labels
drop from 11px to 10px. Past that, the nav scrolls sideways.

The **header logo mark** is a back-to-top link — click it from anywhere and you
return to the full-size logo at the top of the page. It's an `<a>` whose click
handler calls `preventDefault()` then `scrollTo({ top: 0 })`, so the `#` never
reaches the URL. Also instant: easing ~900vh back up would scrub the entire
pane handoff sequence in reverse on the way. Unlike the big hero logo — which
isn't clickable and uses the default cursor — this one gets `cursor: pointer`.

**On `ease`:** it defaults to linear on purpose. framer-motion applies easing
per keyframe *segment*, not across the whole range, so an aggressive ease-out
like `[0.16, 1, 0.3, 1]` is ~95% complete a fifth of the way through a cycle —
the outgoing pane visually finishes leaving long before the midpoint and the
rest of that window becomes dead scroll. Keep any easing gentle.

## Selected work

Panes 2-5 of the stage (`WorkPane.tsx`, content in `lib/work.ts`, layout in
`WorkPane.css`): one per app, then What's next.

### Layout

Desktop (max-width 1180): copy on the left, then the phone. All four panes,
What's next included, are one template: "Selected work · 01 / 04", the icon
(52px, radius 12) beside the name as the `h2`, the tagline, the description,
the action row, then the four-segment progress rail. Each rail segment links
to that pane's anchor; the lit one is `aria-current`. What's next has an
empty square in the icon's place (4px white border, square corners: the big
empty square's frame at icon size) and its email address as the action row.

Every row lands at the same height on every pane, so nothing moves from one
pane to the next:

- The text is anchored at the top, not centred, so it starts at the same
  place on every pane, and a longer row can only push down what's under it.
  It starts as if a 300px block (the template's height at 1440 wide; 220px
  under 740px tall) were centred above the rail, but never less than 24px
  under the squares strip. `.work-pane` is a size container so `100cqh` is
  its height.
- The rows whose content varies get a fixed height: the title row is the
  icon's 52px, the tagline one line (two between 700 and 759px, where
  Climber's needs two), the description two lines (three between 700 and
  959px), the action row the badge's 48px.
- The copy is written to fit those rows. NearEmpty's description was cut from
  three lines to two for it; a new description should stay within two lines
  at 1440 wide (about 125 characters).
- The rail is pinned 24px above the footer, level with the phone's bottom
  edge.

Under 740px tall the description drops out of every pane so the text fits
above the rail. The one row that can still differ is the action row, last
before the rail: Netti's badge, Android marker and Visit wrap to two lines
between 700 and 959px, which moves nothing.

The rail doesn't travel with the panes either. With motion there is one rail,
`WorkRail`, in a layer over the panes (the stage's `overlay`), and it stays
still while they hand off underneath it: it arrives with NearEmpty, holds
through Netti and Climber, and leaves with What's next, and only its lit
segment changes, as each next pane starts arriving. `WorkRail` is an otherwise
empty work pane, so the same CSS puts it exactly where each pane's own rail
sat. The panes keep their own rails for reduced motion and hide them
otherwise; on phones they keep the rail's place as top padding instead.

Nothing goes above the panel's top edge. The hero's squares layer
(`z-index: 2`) paints over the whole stage, because the stage's sticky frame is
a stacking context at `z-index: auto`, so the panel's `z-index: 30` only counts
inside it. Anything poking into the squares strip gets drawn under the squares.
The phone used to rise 54px into it, and the squares crossed its top.

The phone (up to 300px wide, 1px `rgba(255,255,255,0.24)` border, radius 46,
9px padding, screen radius 37) is positioned against the whole pane, not the
copy. Its column runs from 24px below the panel's top to 24px above the
footer, and the phone sits at the bottom of it. The phone is never cropped:
it is 300px wide when the height allows and shrinks to fit when it doesn't. It
used to stay 300px and run behind the footer, which hid its bottom: 28px at
900px tall, 99px at 760px.

The column is a CSS size container (`container-type: size`), so `100cqh` is
the height the phone may fill and its width is
`min(--phone-w, (100cqh - 2 * padding - 2px) * 1206 / 2622 + 2 * padding + 2px)`.

| window | phone width | rail top (all four panes) |
| --- | --- | --- |
| 1920x1080 | 300px | 956px |
| 1440x900 | 253px | 776px |
| 1440x740 | 201px | 616px |
| 1280x720 | 195px | 596px |
| 1024x600 | 156px | 476px |

What's next shows an empty square with a 10px white border instead, 300px or
the pane's height if that's less, centred in the visible pane.

Between 700 and 959px the phone is up to 250px and the rail shows numbers only.

Phones (under 700px): the rail moves to the top as numbers, so it's in the
same place on every pane; the description drops out of every pane, What's
next's included; the name is 32px with a 40px icon; the tagline is 17px.
Under the copy a phone had only about 190px of height at 375x812 (the footer
hid 250px of a 440px phone), so the phone sits beside the copy instead. The
rail, eyebrow and title keep the full width. The tagline and action row take
the left column (at least 150px; the markers wrap there and the badge is 40px
tall, Apple's minimum). Every tagline gets three lines there, the most
Climber's needs, so the action rows all start at the same height. The phone
takes the right column, from the tagline to 16px above the footer, with the
screen buttons in a row under it. `.work-copy` is `display: contents` so its
children sit on the pane's grid. What's next stays one column (its email
address wouldn't fit the narrow one), its square filling whatever height is
left under the copy.

| window | phone width |
| --- | --- |
| 430x932 | 183px |
| 375x812 | 144px |
| 360x740 | 121px |
| 393x660 (Safari, toolbars showing) | 95px |

Checked at each size in both tables: nothing overflows, nothing reaches into
the squares strip, and every phone clears the footer.

### Action row

Apple's badge, unmodified, 48px tall (`public/shared/`), linking to the store;
then "Visit <App>" in the `.pane-link` style (relative for on-site pages,
absolute for netti-app.com). Netti adds a
"Coming soon to Android" marker beside the badge. Climber isn't released, so
it has a "Coming soon" tag beside its name (1px `#FFCE3A`) and a "Coming soon
to the App Store" marker in the badge's place, carrying
`data-go-live="app-store-badge"`. Markers are plain text, not links.

The copy column is 640px rather than the paragraph's 600 so Netti's row
(badge, marker, Visit) has room on one line at full width.

### The screens

Three per app, played like a short clip: a 500ms cross-fade every 2.6s
(`SCREEN_HOLD_MS`). The incoming screen fades in over the outgoing one, which
stays fully visible underneath until it's covered, so there's no grey dip
halfway. Only the settled pane plays (`active`, from `onSettledPaneChange`), so
nothing cycles mid-handoff or off screen. Hovering the phone with a mouse
pauses it (pointer type is checked: a tap fires `pointerenter` with no
reliable `pointerleave`, which would pause a phone for good). Clicking
advances. The three 10px square buttons (44px hit targets) jump to a screen
and restart its 2.6s. With `prefers-reduced-motion` nothing autoplays.

| app | screens (in order) | source |
| --- | --- | --- |
| NearEmpty | car setup, prices, map | NearEmpty repo `docs/screenshots/website/` (05, 06, 09), iPhone 18 Pro, 17 Nov |
| Netti | salary, take home, breakdown | Netti 3.2.1 native, Screenshots scheme run of 19 Nov (dark): `firstrun-1-1`, `takehome-1`, `takehome-2` |
| Climber | home, forest with the Gloop, results | Climber `main` at `a92b55e`, 29 Nov, at 786x1704: `tools/capture_home.gd` (`home-open`) and `tools/capture_screens.gd` (`forest`, `results`) |

NearEmpty and Netti are 1206x2622 captures resized to 560px wide (2x the
280px screen), WebP q82. Climber's are 786x1704 (2x) captures resized the same
way, WebP q90. Icons are 128px WebP from each app's 1024px icon.

Climber's tools save at 393x852 and crop to that width, so the 2x captures came
from a scratch copy of the repo with the crop in both tools' `_save()` changed
to 786x1704 and `OUT` pointed elsewhere; the repo itself is untouched. Each
tool then runs with `--resolution 786x1704` (on a 2x Mac screen the window is
393x852 points). They need a window, not `--headless`.

The copies in `public/nearempty/assets/screenshots/` (13 Nov) and
`public/climber/assets/screenshots/` (22 Nov) are older and untouched; they
belong to those sites. Netti's raw captures sit uncommitted in the Netti repo's
`ios-native/design/screenshots/` (only the overview sheets are committed);
`tools/screenshots.sh` there makes them again.

### Squares take on the app's colours

`ScrollHandoffSection` reports the settled pane; `App.tsx` keeps the last
settled one and hands the hero its palette, so the squares don't flash back to
white between two apps:

| pane | accents | |
| --- | --- | --- |
| NearEmpty | `62,227,107` `255,181,71` | plus white |
| Netti | `38,212,235` | plus white — AccentColor's dark value in the Netti repo; the light value is navy and vanishes on black |
| Climber | `255,107,139` `255,206,58` `76,141,255` | plus white |
| everything else, What's next included | RGB primaries | plus white (today's look) |

Each square has three stable random draws made once at generation: `hue`
picks its accent, `tintPick` decides whether a white square joins the tint
(`whiteShare`, 0.4 for app palettes), and its opacity keeps its place within
the range when the ceiling moves. App palettes raise the ceiling from 0.28 to
0.8. That looks high, but the hero has faded the whole squares layer to half
opacity by the time the stage is on screen (`1 - shrink * 0.5`), so tinted
squares land at about 0.4 on screen; at a 0.5 ceiling the tint barely read.
Tuned by eye at 1440x900. The colour cross-fades over 800ms
(`SQUARE_TINT_MS`); position, size, stroke and physics never change. Under
`DEFAULT_PALETTE` every square gets exactly its original colour and opacity.

## The fixed footer

The footer is page chrome, not the end of the document: `position: fixed` to
the bottom, on screen for every section including the hero. It's opaque `#000`
at `z-index: 40`, above the stage's content panel (`z-index: 30`), so pane
content slides **behind** it rather than over it — verified by hit-testing the
footer band, which returns the footer while the pane underneath still extends
to the full viewport height.

Panes carry `FOOTER_HEIGHT` as bottom padding so their text centres in the
visible area instead of disappearing under the bar. The pane itself is not
shortened; only its content is inset.

It was slimmed from ~108px to `FOOTER_HEIGHT` (56px) when it became persistent
— the old height was fine for a block at the end of a scrolling page, but eats
too much viewport as a permanent bar. It now sits close to the 64px header.

## Touch and mobile

Touch originally did **nothing** here. Only `mousemove`, `mouseenter` and
`mouseleave` were bound, and mobile browsers don't fire `mousemove` during a
drag, so neither the logo distortion nor the square push ever ran on a phone.

Both now work from one code path:

- **Drag** — `touchstart` / `touchmove` are registered **passive**, which is
  what makes this work: passive listeners keep firing while the browser scrolls
  the page, so the squares part around your finger as you scroll. Pointer
  Events would not do this — the browser fires `pointercancel` the moment it
  claims the gesture for scrolling.
- **Tap** — sets `impulse`, giving one frame at `TAP_IMPULSE` (6x) the normal
  force, so a stationary tap still shoves things. A hovering cursor pushes
  every frame and accumulates velocity; a tap gets one frame, so it has to be
  worth several.
- **Lift** — `touchend` / `touchcancel` clear the pointer so everything springs
  back.

Touch has no enter/leave, so `isOverLogo` is hit-tested against the logo rect
on every move. Mouse goes through the same path rather than keeping two ways of
deciding the same thing.

### The parked-cursor bug this fixed

`cursorX` / `cursorY` start at `0, 0` and the square push was gated only on
`!isOverLogo`. That meant the physics treated the **viewport's top-left corner
as a permanently parked cursor**, shoving every square within `PUSH_RADIUS`
(160px) of it away — forever. A first mouse move hid it on desktop; on touch
nothing ever corrected it, and it carved a visible hole out of the corner. It
got worse once the squares compressed into the top 30%, because the corner sits
inside that slice.

`hasPointer` now gates the push, so nothing moves until a real pointer has
actually been seen.

### `dvh`, not `vh`

The hero, the pinned frame, the stage container and the anchor offsets are all
in `dvh`. On iOS Safari `100vh` is the URL-bar-*hidden* height, so a vh-sized
pinned frame runs past the fold while the bar is showing.

All four have to use the **same** unit. Mixing them would leave the real runway
different from the one the anchor offsets were computed against, and the nav
anchors would stop landing on a settled pane. Verified at 375x812 after the
pacing change: `#work` landed at 3573px, i.e. 812px of hero plus 340dvh
(2760.8px). The stage is 1190dvh (9662.8px at that height).

## Reduced motion

`prefers-reduced-motion: reduce` is respected throughout:

- The hero skips the boot sequence and renders the fully-revealed end state,
  with no RAF loop running (no cursor physics, no drift).
- The handoff section drops the pinning and scrubbing entirely. All seven panes
  stack as ordinary sections, each carrying its anchor id.
- The work panes' phones join the flow, uncropped: beside the copy on
  desktop, under it on phones, where the description comes back because a
  stacked page has no panel height to save. No screen autoplays (clicks and
  the screen buttons still work), and the squares keep the default palette
  because the stage never reports a settled pane in this branch. There's no
  shared rail: each work pane shows its own, under its copy.
- `index.css` clamps any remaining animation/transition durations.

## Deployment

The site is served from **https://squaredmc.com/**, redeployed on every push to
`main` via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

`squaredmc.github.io/SquaredMc-website/` is the fallback URL. Once the custom
domain is active GitHub redirects it there, but the build works at either
address — see Base path below.

### Custom domain

Two pieces have to agree:

1. **`public/CNAME`** contains `squaredmc.com`. Vite copies it into `dist/`, so
   it rides along in the published artifact. For an Actions-based Pages deploy
   the file has to be *in the artifact* — otherwise GitHub drops the custom
   domain on every deploy.
2. **DNS** on squaredmc.com, which is managed at the registrar, not here.

DNS records (from GitHub's docs):

| Type | Name | Value |
| --- | --- | --- |
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `squaredmc.github.io` |

Optional IPv6, as AAAA records on `@`: `2606:50c0:8000::153`,
`2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`.

The `www` CNAME points at `squaredmc.github.io` — **without** the repository
name. Once DNS resolves, turn on *Enforce HTTPS* in the repo's Pages settings;
GitHub provisions the certificate, which can take up to an hour.

### App pages in `public/`

Each app's site is a folder of plain HTML that Vite copies into `dist/` as is:
`public/nearempty/` (built in its own repo, Refuelr-website, and copied in) and
`public/climber/` (converted from the Claude Design canvas "Climber website";
its homepage's opening comment covers the name and going live). GitHub Pages
serves only the root `404.html`, which hands a miss under an app's folder to
that app's own `404.html`: an app with a 404 page goes in its `apps` list.

Apple's App Store badge now lives at `public/shared/app-store-badge.svg`,
shared by NearEmpty's page and the home page's work panes; NearEmpty's
`index.html` points at `../shared/app-store-badge.svg`. A fresh copy from
Refuelr-website brings its own `assets/icons/` badge back, which also works,
but keep the shared path if you can so there's one copy.

`public/climber/privacy.html` is the address the game and App Store Connect
link to, so it must not move. Its wording is the policy; change it only as a
policy change, with a new "Last updated" date.

### Base path

`vite.config.ts` uses `base: './'` — relative asset URLs, so one build serves
correctly from both `squaredmc.com/` and
`squaredmc.github.io/SquaredMc-website/`.

It used to be an absolute base fed by a `VITE_BASE` env var in the workflow,
which pinned the build to one URL shape and had to change in lockstep with the
domain. Relative is safe here because the site is a single page with no
client-side router — nested routes are where `./` bites, and there aren't any.

### Pages vs Vercel

Vercel was the original preference, but linking a project needs an interactive
OAuth login or a token that wasn't available at setup. Pages was wireable
end-to-end from the repo alone.

> **Note:** Pages doesn't serve private repos on GitHub's free plan, so this
> repo is **public**. Making it private again means moving to Vercel or paying
> for the org — Pages will stop serving it.

| | GitHub Pages | Vercel |
| --- | --- | --- |
| Setup | Already done, no external account | Needs a Vercel account linked to the repo |
| Preview deploys per PR | No | Yes, automatic |
| Custom domain | Supported (CNAME file + DNS) | Supported, simpler |
| Build config | The workflow file | Zero-config, detects Vite |

**To switch to Vercel later:** import the repo at vercel.com/new — it detects
Vite with no configuration. Then delete `.github/workflows/deploy.yml` and move
the domain's DNS to Vercel. `base: './'` needs no change.

## Open TODOs

- **When Climber ships:** add `storeUrl` to its entry in `src/lib/work.ts`.
  The "Coming soon" tag and marker disappear and the badge appears. The marker
  carries `data-go-live="app-store-badge"`, like the Climber site, so a search
  finds every place to change.
- **About is parked.** The nav has Work and Contact (both via `paneAnchors`)
  plus the three app links. Add About to `navItems` in `App.tsx` once there's
  content behind it.
- **All three spec/source discrepancies are now resolved in favour of the
  spec.** The border is pushable blocks rather than a static shape (see below),
  the background squares share one opacity range (`SQUARE_OPACITY_MIN/MAX`,
  `0.04–0.28`, previously white `0.04–0.35` and colored `0.04–0.52`), and the
  letter cascade is a fixed reading-order sweep rather than a random scatter
  (see below).

## The letter cascade

The letters reveal in reading order of the 3x3 grid — **S Q U / A R E / D M C**
— not the authoring order `LETTER_DATA` happens to be in (S E R C M D A U Q).
Each letter is looked up by id via `LETTER_READING_ORDER`.

| | value |
| --- | --- |
| Stagger between letter starts | `LETTER_STAGGER` = 100ms |
| Reveal window per letter | `LETTER_REVEAL` = 250ms |
| Per-block snap | `BLOCK_DUR` = 90ms |
| Total span | 1.05s |

Consecutive letters overlap, since each takes 250ms but starts only 100ms after
the last. Within a letter the pixels snap on one after another across the 250ms
window in raster order (top row first, left to right) — that is the "pixel-block
wipe, not a smooth fade" the spec asks for. Keep `BLOCK_DUR` well under
`LETTER_REVEAL`, or the blocks overlap so heavily the wipe reads as a fade again.

The whole thing is deterministic now. It used to be
`LETTERS_START + random(1.1) + random(0.45)` per pixel, which scattered the
letters in randomly with no reading order at all.

### The anchor

`LETTERS_START` is the one place this departs from the spec's literal numbers.
The spec says letter *n* starts at `600 + n*100`ms, but 600ms is its assumed
border-draw duration — it means "letters start once the border has finished".
The border here takes `BDR` (3.2s), so the anchor tracks `BDR` and the cascade
structure is unchanged; the last letter finishes 1.05s later, exactly as the
spec's 1650ms figure implies. Two one-line alternatives are noted in the source:

- `0.6` — the spec's literal absolute times, letters start mid-draw
- `BDR * 0.56` — the previous behaviour, letters overlap the border draw

## The logo block grid

Both the letter glyphs and the border frame were authored on a **10-unit grid**
(the glyph inset percentages step in 3.33% of the 300-unit viewBox, and the
frame is a 300x300 square minus a 280x280 one). They're rendered at
`BLOCK_UNIT`, currently **5**, which splits every authored block into a 2x2
cluster:

| | authored (10 units) | rendered (`BLOCK_UNIT` = 5) |
| --- | --- | --- |
| Letters | 100 blocks | 400 blocks |
| Border | 116 blocks | 464 blocks |
| **Total** | **216** | **864** |

The logo is pixel-identical at rest — the subdivision only buys finer-grained
cursor distortion. Note this is a 2D subdivision: halving `BLOCK_UNIT`
**quadruples** the block count, it doesn't double it. Measured cost of writing
all 864 transforms is ~0.5ms per frame, well inside a 16ms budget, but that
scaling is worth remembering before going to 2.5.

### Cursor interaction

The border was a single static SVG fill path in the Framer source, so the
cursor passed straight through it while the letters reacted. Letters and border
blocks now share one physics list (`PHYS_LIST`), one offsets array and one
integration loop, so they're pushed and spring back identically — same
`PIX_PUSH_RADIUS` / `PIX_PUSH_FORCE` / `PIX_SPRING_K` / `PIX_DAMP` constants,
no separate tuning.

### Seams

Every block is drawn `BLOCK_BLEED` (0.25 units) larger than its cell in every
direction, so neighbours overlap by 0.5 units at rest. Without it, abutting
rects show faint antialiasing seams — a grid of thin dark lines across the
letters and border where solid white is intended. The bleed is symmetric, so
block centres, and therefore the physics, are unaffected.

### Boot sequence

Unchanged by any of the above. The clockwise draw-in wipe is still the stroked
paths (`_bm_` / `_bfl*_`); only the solid fill was replaced, and the border
blocks fade in on exactly the `_bfill_` timing that path used.

The letter cascade animates per **authored** pixel, not per sub-block — each
block carries a `parent` index and looks up its delay from that, so all four
pieces of an authored pixel still appear together. Subdividing therefore
doesn't change how the letters read as they draw in.

The small 44px header mark still uses the static `BORDER_PATH`; it isn't
interactive and doesn't need 864 nodes.
