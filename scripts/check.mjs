// npm run check: every file the page asks for exists, every module parses, every import resolves to a real export,
// and the three scene modules load against the vendored three.js. Needs no browser and no network.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { register } from 'node:module';
import { build } from 'esbuild';
import { stamp } from './stamp.mjs';

const root = new URL('..', import.meta.url).pathname;
let bad = 0;
const fail = msg => { bad++; console.log('FAIL', msg); };
const need = (f, why) => existsSync(root + f) || fail(`${f} is missing (${why})`);

// 1. what index.html and the CSS point at
const html = readFileSync(root + 'index.html', 'utf8');
for (const [, f] of html.matchAll(/(?:src|href|data-src)="(?!https?:|#|mailto:)([^"]+)"/g)) need(f.split('?')[0], 'index.html');
if (stamp(html, root) !== html) fail('index.html asks for an older version of a stylesheet or script: run npm run stamp');
// every link out of the page goes to the lab or a named profile, and a new tab never gets this page's window
for (const [, a] of html.matchAll(/<a ([^>]*)>/g)) {
  const href = a.match(/href="([^"]*)"/)?.[1] ?? '';
  if (/localhost|127\.0\.0\.1|claude\.ai/.test(href) || href === '#') fail(`index.html links to ${href}`);
  if (/target="_blank"/.test(a) && !/rel="noopener"/.test(a)) fail(`index.html opens ${href} in a new tab without rel="noopener"`);
  // the #lab-<id> rows are made by main.js from its rows list
  const onPage = href.startsWith('#lab-') ? readFileSync(root + 'js/main.js', 'utf8').includes(`['${href.slice(5)}', `) : html.includes(`id="${href.slice(1)}"`);
  if (href.startsWith('#') && !onPage) fail(`index.html links to ${href}, which is not on the page`);
}
// what search engines and link previews read
const SITE = 'https://opencomputelab.me/';
JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
if (!html.includes(`<link rel="canonical" href="${SITE}">`)) fail('index.html has no canonical link to the site');
need(html.match(/property="og:image" content="([^"]+)"/)[1].replace(SITE, ''), 'og:image');
if (!readFileSync(root + 'robots.txt', 'utf8').includes(`Sitemap: ${SITE}sitemap.xml`)) fail('robots.txt does not name the sitemap');
for (const [, u] of readFileSync(root + 'sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) need(u.replace(SITE, '') || 'index.html', 'sitemap.xml');
const map = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/s)[1]).imports;
for (const f of Object.values(map)) need(f.replace('./', '').split('?')[0], 'import map');
for (const css of ['css/fonts.css', 'css/site.css', 'css/tokens.css'])
  for (const [, f] of readFileSync(root + css, 'utf8').matchAll(/url\((?!data:)([^)]+)\)/g)) need('css/' + f, css);

// 2. the pictures and clips the scripts build names for
const js = f => readFileSync(root + 'js/' + f, 'utf8');
const clips = [...js('tiles.js').matchAll(/\['[^']+', '[^']+', '([a-z]+)'\]/g)].map(m => m[1]);
if (clips.length !== 4) fail(`tiles.js lists ${clips.length} tools, not 4`);
for (const m of clips)
  for (const dir of ['media/', 'media/phone/']) for (const ext of ['.mp4', '.jpg']) need(dir + m + ext, 'tiles.js');
const slugs = [...js('hubs.js').matchAll(/^ {2}\['([a-z-]+)', '/gm)].map(m => m[1]);
if (slugs.length !== 28) fail(`hubs.js lists ${slugs.length} hubs, not 28`);
for (const s of slugs) need(`media/hubs/${s}.jpg`, 'hubs.js');

// 3. every module parses
const mods = ['', 'scene/'].flatMap(d => readdirSync(root + 'js/' + d).filter(f => f.endsWith('.js')).map(f => 'js/' + d + f));
for (const f of mods) { const r = spawnSync(process.execPath, ['--check', root + f], { encoding: 'utf8' }); if (r.status) fail(`${f} does not parse\n${r.stderr}`); }

// 4. every import between the page's own modules names a real export (esbuild refuses a missing one)
try { await build({ entryPoints: [root + 'js/main.js'], bundle: true, write: false, logLevel: 'silent', format: 'esm', external: ['three', 'three/addons/*', 'lenis'] }); }
catch (e) { fail('js/main.js imports something that is not exported:\n' + e.errors.map(x => x.text).join('\n')); }

// 5. the scene modules against the vendored three.js, resolved through the page's import map
register('data:text/javascript,' + encodeURIComponent(`
  const map = ${JSON.stringify(map)}, base = ${JSON.stringify('file://' + root)};
  export async function resolve(s, c, next) {
    if (map[s]) return next(new URL(map[s], base).href, c);
    for (const k in map) if (k.endsWith('/') && s.startsWith(k)) return next(new URL(map[k] + s.slice(k.length), base).href, c);
    return next(s, c);
  }`));
for (const [f, fn] of [['gpu.js', 'OCGPU'], ['reel3d.js', 'OCREEL'], ['hubs3d.js', 'OCHUBS'], ['eye.js', 'OCEYE'], ['backdrop.js', 'OCBACKDROP']]) {
  try { const m = await import(root + 'js/scene/' + f); if (typeof m[fn] !== 'function') fail(`js/scene/${f} has no ${fn}`); }
  catch (e) { fail(`js/scene/${f} does not load: ${e.message}`); }
}

// 5b. the eye swaps its pupil for the hubs only while the lids are shut, and ends wide enough to clear the corners
{
  const { eyeState, HUBS_SEEN } = await import(root + 'js/scene/eye.js');
  for (const e of [HUBS_SEEN - .001, HUBS_SEEN]) if (eyeState(1, e, 3, 3.8).open > .02) fail(`the eye is open at ${e}, when the hubs appear in it`);
  if (eyeState(1, 1, 3, 3.8).zoom < 3.8 || eyeState(1, 1, 3, 3.8).hubs !== 1) fail('the iris does not cover the screen at the end');
  for (let e = 0; e <= 1; e += .001) for (const [k, v] of Object.entries(eyeState(1, e, 3, 3.8))) if ([v].flat().some(x => !Number.isFinite(x))) fail(`eyeState(${e.toFixed(3)}).${k} is not a number`);
}

// 6. a cable rewritten in place has the same vertices and normals as a new TubeGeometry along the same curve
try {
  const { CatmullRomCurve3, TubeGeometry, Vector3 } = await import('three');
  const { tubeGeometry, writeTube } = await import(root + 'js/scene/shared.js');
  const curve = k => new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(1, 2 + k, -1), new Vector3(3, 1, -2), new Vector3(4, 3, 1 - k)]);
  const g = tubeGeometry(40, .03, 8);
  for (const k of [0, .5]) {   // twice: the second write must replace the first everywhere
    writeTube(g, curve(k));
    const want = new TubeGeometry(curve(k), 40, .03, 8, false);
    for (const a of ['position', 'normal']) {
      const x = g.attributes[a].array, y = want.attributes[a].array;
      if (x.length !== y.length || x.some((v, i) => Math.abs(v - y[i]) > 1e-6)) fail(`writeTube's ${a}s differ from TubeGeometry's`);
    }
  }
} catch (e) { fail(`the tube check did not run: ${e.message}`); }

console.log(bad ? `${bad} problem(s)` : `ok: ${mods.length} modules, every referenced file present`);
process.exit(bad ? 1 : 0);
