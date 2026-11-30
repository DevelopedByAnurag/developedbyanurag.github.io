# developedbyanurag.github.io

> My home page: one particle object that reshapes itself as you scroll, layered
> 3D parallax, and a few toys to play with. Hand-written HTML, CSS and WebGL
> with **zero libraries** and **no build step**.

[![Runtime deps: 0](https://img.shields.io/badge/runtime%20deps-0-4c1)](LICENSES.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![WebGL](https://img.shields.io/badge/WebGL-hand--rolled-990000?logo=webgl&logoColor=white)](js/scene.js)

## What's inside

| Chapter | Particle shape | Interaction |
|---|---|---|
| Hello | wrinkled "mind" with orbits | drag to spin, tap to scatter |
| Story | double helix | count-up stats, tilt cards |
| How I think | agent graph | pinned 3D stack that opens on scroll |
| Toy agent | agent graph | PII masking and trigram routing, in the browser |
| Career log | tunnel | git-style timeline |
| Side quests | nested cubes | live canvas illustrations, swipe deck on phones |
| Trophies | torus knot | flip cards |
| Toolbox | galaxy | draggable 3D tool globe with filters |
| Terminal | dot-matrix wave | real commands, a few hidden ones |
| Say hi | "hi :)" | |

## Run it locally

Open `index.html` in a browser. Or serve it:

```bash
python3 -m http.server 8000     # then open http://localhost:8000
```

## Test

```bash
node --test test/*.test.js      # Node 20+, no install needed
```

## Publish

GitHub Pages serves this repository from the `master` branch, root folder. A push
to `master` updates the site:

```bash
git push origin master
```

One-time setup, if Pages is not on yet: make the repository public, then in
**Settings → Pages** choose *Deploy from a branch*, `master`, `/ (root)`.

## Make it yours

| To change | Edit |
|---|---|
| Text, jobs, projects, awards | `index.html` |
| Tools on the globe, terminal commands | `js/play.js` |
| Particle shapes, colours, positions | `shapes` and `looks` in `js/scene.js` |
| Project illustrations | `js/art.js` |
| Colours and layout | tokens at the top of `css/style.css` |

## Accessibility and performance

- Follows **reduce motion**, and has a visible motion toggle.
- Falls back to a static gradient when WebGL is unavailable.
- Draws fewer particles on phones, and sheds more if frames run slow.
- Pauses rendering in hidden tabs.

## Privacy

No analytics, cookies or trackers. The browser makes two kinds of outside
request: fonts from Google Fonts, and one unauthenticated call to the GitHub API
for current star counts. The page keeps one preference (motion on/off) in
`localStorage`.

See [docs/DESIGN.md](docs/DESIGN.md) for how it works.
