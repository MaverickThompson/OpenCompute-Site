// npm run vendor: refresh vendor/ and fonts/ from node_modules (run `npm ci` first).
// The output is committed, so GitHub Pages serves the site with no build step.
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('..', import.meta.url).pathname;
const nm = p => root + 'node_modules/' + p;
const version = p => JSON.parse(readFileSync(nm(p + '/package.json'))).version;

rmSync(root + 'vendor', { recursive: true, force: true });
mkdirSync(root + 'vendor/three-addons/environments', { recursive: true });
mkdirSync(root + 'vendor/three-addons/geometries', { recursive: true });
mkdirSync(root + 'fonts', { recursive: true });

// three ships its own minified ES module with the MIT header at the top
copyFileSync(nm('three/build/three.module.min.js'), root + 'vendor/three.module.min.js');

const opts = { bundle: true, minify: true, format: 'esm', legalComments: 'inline', target: 'es2020', logLevel: 'warning' };
const mit = (name, v, who) => `/**\n * @license\n * ${name} ${v}, Copyright ${who}, MIT License\n */`;
const three = version('three');
for (const [from, to] of [
  ['environments/RoomEnvironment.js', 'environments/RoomEnvironment.js'],
  ['geometries/RoundedBoxGeometry.js', 'geometries/RoundedBoxGeometry.js'],
]) {
  // the addons import 'three'; it stays external so the page has one copy of three
  await build({ ...opts, entryPoints: [nm('three/examples/jsm/' + from)], outfile: root + 'vendor/three-addons/' + to, external: ['three'], banner: { js: mit('three.js addon', three, '2010-2024 three.js authors') } });
}
await build({ ...opts, entryPoints: [nm('lenis/dist/lenis.mjs')], outfile: root + 'vendor/lenis.min.js', banner: { js: mit('Lenis', version('lenis'), '(c) 2024 darkroom.engineering') } });

const fonts = [
  ['@fontsource/inter', 'inter-latin-400-normal.woff2', 'LICENSE-Inter.txt'],
  ['@fontsource/inter', 'inter-latin-500-normal.woff2', 'LICENSE-Inter.txt'],
  ['@fontsource/archivo', 'archivo-latin-600-normal.woff2', 'LICENSE-Archivo.txt'],
];
for (const [pkg, file, lic] of fonts) {
  copyFileSync(nm(`${pkg}/files/${file}`), root + 'fonts/' + file);
  copyFileSync(nm(`${pkg}/LICENSE`), root + 'fonts/' + lic);
}

const out = ['vendor/three.module.min.js', 'vendor/three-addons/environments/RoomEnvironment.js', 'vendor/three-addons/geometries/RoundedBoxGeometry.js', 'vendor/lenis.min.js', ...fonts.map(f => 'fonts/' + f[1])];
for (const f of out) console.log(createHash('sha256').update(readFileSync(root + f)).digest('hex'), f);
console.log(`three ${three}, lenis ${version('lenis')}, @fontsource/inter ${version('@fontsource/inter')}, @fontsource/archivo ${version('@fontsource/archivo')}`);
