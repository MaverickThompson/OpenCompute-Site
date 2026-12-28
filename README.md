# OpenCompute Lab website

The public landing page for OpenCompute Lab, built by Maverick Thompson at St. Thomas in Saint Paul to turn the computers already on campus into one lab: 28 hubs, most named after a St. Thomas major, and 60+ tools you run from a browser, free within your quota. It only describes the project and links to the lab at https://lab.opencomputelab.me; nothing here talks to the lab.

Live at https://opencomputelab.me (GitHub Pages, `main` branch, root folder).

No build step at serve time, no tracking, no cookies, no forms, and no outside requests: every file the page loads is in this repository.

## What's where

- `index.html`: the page. It loads three stylesheets and one module script (`js/main.js`); an import map points `three`, `three/addons/` and `lenis` at the files in `vendor/`.
- `css/tokens.css`: the colors and sizes (`--bg`, `--ink`, `--accent`, `--mute`, `--line`, `--fill`, `--dim`, `--gut`, `--r`, `--R`, `--disp`, `--out`).
- `css/fonts.css`: the two font families. `OC` is Inter (400, 500), `OCD` is Archivo SemiBold (600).
- `css/site.css`: everything else, section by section, including the phone, short-landscape and reduced-motion rules.
- `js/main.js`: starts each part in order, runs the frame loop, and loads the 3D scenes after first paint (the reel card and the hub GPUs only when their sections are about a screen and a half away; the reel, so close to the top, also waits for the first scroll). No recording or hub picture is fetched at load: the reel's clips come with the first scroll, each tile's clip and poster a screen before the tile, the hub pictures with the hub GPUs.
- `js/lenis.js`: smooth wheel scrolling (Lenis), with wheel steps capped at 200 px and passed through `window.__cap`.
- `js/base.js`: small helpers, the touch and reduced-motion flags, and the state the parts share.
- `js/resize.js`: `onWidthResize`, which on touch ignores the resizes the address bar fires while scrolling.
- `js/text.js`: the per-word headline and small-text animations, the loader, and reveals.
- `js/menu.js`: the menu, page links that jump, Escape.
- `js/tiles.js`: the four tool tiles that open from the middle, all one size (16:10, 9:16 phone clips under 760 px), staggered in height on wide screens.
- `js/extras.js`: the two marquees, the "How a run goes" words that light up as you read, the 28 / 60+ / $0 counters, and the footer letters and Saint Paul clock.
- `js/cables.js`: the two cable bundles (`#rib1` into the intro, `#rib2` falling into the hubs window).
- `js/reel.js`: the run card that opens from the small picture into the big run, its hold and the 1.3 s cap.
- `js/hubs.js`: the hub fall-in (hole, world, flash, halo), the eye's place in the scroll (`eyeAt`, 4.4 screens, 3.4 on touch, 0 with reduced motion), the list of 28 hubs with the pin and pictures.
- `js/scroll.js`: the scroll cap, auto-complete, the hub pull and snap, and the loop back to the top. On touch screens (`pointer: coarse`) none of it runs: native scrolling.
- `js/backdrop.js`, `js/scene/backdrop.js`: the drafting-paper backdrop behind the whole page. Its few marks (kept sparse on purpose) sit at three depths that scroll at different speeds (`DEPTHS`) and fade from one drawing to the next over 80 seconds (`FADE`); they step back from the words (`WORDS`, `BIG`). With reduced motion it is one still sheet that scrolls with the page. Without WebGL2 the page is plain `--bg`. Our own drawing, after a clip Maverick picked.
- `js/scene/eye.js`: the eye in the hubs window, one WebGL2 shader and no pictures: it looks out of the window, you fall in, it breaks into printed ornaments that merge down to one, and it blinks and opens onto the hubs. `eyeState()` holds the timing, step by step. Our own drawing, after the pacing of a clip Maverick picked.
- `js/scene/gpu.js`, `js/scene/reel3d.js`, `js/scene/hubs3d.js`: the three WebGL scenes (hero GPU and its cable, the reel shader card, the hub GPUs with name plates and wires); `js/scene/shared.js` holds what they share.
- `media/`: the recordings and posters (`media/phone/` for phones, `media/hubs/<slug>.jpg` for each hub).
- `fonts/`, `vendor/`: copied and bundled from npm by `npm run vendor` (below). Committed, so Pages needs no build.
- `scripts/stamp.mjs`: writes a fingerprint of each stylesheet and script into its address in `index.html`. Without it, a browser that visited before a change could show the old look for a while.
- `scripts/vendor.mjs`, `scripts/check.mjs`: the vendoring script and a check that needs no browser.
- `survey/`: the student survey (opencomputelab.me/survey), which the QR code opens. The previous homepage is no longer served; it stays in git history.
- `robots.txt`, `sitemap.xml`: tell search engines what to read. Add a page to the sitemap when the site gets one.
- `media/share.jpg`: the 1200 x 630 picture shown when someone shares the link (a screenshot of the top of the page).
- `CNAME`, `.nojekyll`, `favicon.svg`: for GitHub Pages and the tab icon.

## Run it on your own computer

The page uses ES modules, so open it through a local web server, not as a file:

```
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open http://127.0.0.1:8000.

## Update the vendored files

The versions are pinned exactly in `package.json` and `package-lock.json`.

```
npm ci
npm run vendor   # rewrites vendor/ and fonts/, and prints each file's SHA-256
npm run stamp    # after any change in css/ or js/: new addresses, so browsers don't keep the old files
npm run check    # every referenced file exists, every module parses and loads
```

Commit the changed files in `vendor/` and `fonts/` and update the table below.

| File | From | SHA-256 |
|---|---|---|
| `vendor/three.module.min.js` | three 0.170.0 (`build/three.module.min.js`, copied as is) | `08fd7545d13d2c7fb65ab691530a802dafefd638596501854f267d0fb13c39e7` |
| `vendor/three-addons/environments/RoomEnvironment.js` | three 0.170.0 addon, minified with esbuild 0.28.2 | `6caf3774368900919570baa377bfe2797a5915bb43951e8c2612055d7695ef37` |
| `vendor/three-addons/geometries/RoundedBoxGeometry.js` | three 0.170.0 addon, minified with esbuild 0.28.2 | `cd66f7a9ae5ac75bb5fb3c9943bac373189f604db106b0c8fc17b08e0a379b7d` |
| `vendor/lenis.min.js` | lenis 1.1.20 (`dist/lenis.mjs`), minified with esbuild 0.28.2 | `ddf713430ba2d02331d49d97054f0dfc65c484cc31cb4897556981a43448ce51` |
| `fonts/inter-latin-400-normal.woff2` | @fontsource/inter 5.3.2 | `8909904ab6c872eb994093482a88a28eca2cd95912d7b6fecd72103b0dc07edc` |
| `fonts/inter-latin-500-normal.woff2` | @fontsource/inter 5.3.2 | `f3779f1efccc4bdcdf9c0a02ab95bf6bd092ed09c48c08cedc725889edd1d19f` |
| `fonts/archivo-latin-600-normal.woff2` | @fontsource/archivo 5.3.0 | `d9e8c29fdd348edde2a4f9aae438e569dd165bbbdebda78495824a2d9aaa67e8` |

## Publish

GitHub Pages serves the `main` branch from the root folder (Settings > Pages > Deploy from a branch).

## Credits

- [three.js](https://threejs.org) (MIT License), the 3D scenes.
- [Lenis](https://github.com/darkroomengineering/lenis) (MIT License), smooth scrolling.
- [Inter](https://rsms.me/inter/) and [Archivo](https://github.com/Omnibus-Type/Archivo) (SIL Open Font License 1.1; licenses in `fonts/`), through Fontsource.
