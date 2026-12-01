# Design

## Goal

A home page that feels human and playful in the first five seconds, still reads
well as a plain document, and works on a phone.

## Decisions

| Decision | Why |
|---|---|
| No libraries, no build | Matches the zero-dependency habit; Pages serves the folder as-is |
| Classic scripts, not modules | The page also works when opened from disk (`file://`) |
| One particle field for the whole page | A single idea ties the chapters together and costs one canvas |
| Content lives in HTML | Readable without JavaScript, indexable, easy to edit |
| No phone number or email on the page | It is public and crawlable; LinkedIn is the contact route |

## Files

| File | Role |
|---|---|
| `js/core.js` | namespace, the single animation loop, motion preference |
| `js/scene.js` | shapes, shaders, scroll-to-shape blending, drag and burst |
| `js/ui.js` | parallax, pinned stack, tilt, reveals, nav, live star counts |
| `js/art.js` | 2D canvas illustrations, drawn only while visible |
| `js/play.js` | toy agent (pure, tested), tool globe, terminal, easter eggs |

## Rendering

Each shape is a fixed array of points generated from a seeded random source. The
vertex shader receives two shapes and a blend factor. Each particle crosses over
at its own moment and arcs outward on the way. The section at the middle of the
viewport picks the pair; the distance to the next section sets the blend.

Every element with `data-shape="name"` needs a matching entry in both `shapes`
and `looks`. A test enforces this.

## Toy agent

It illustrates the idea, not any production system: regular expressions mask
values, cosine similarity over character trigrams ranks four made-up skills, and
a score below the threshold produces a refusal to guess. The page says so.

## Not covered

No automated linting or visual regression tests. Layout was checked in Chrome
and in the WebKit engine at phone, tablet and desktop sizes. WebKit's headless
screenshots do not draw 3D transforms, so the 3D effects still need a check in
real Safari. Firefox and physical devices have not been tested.
