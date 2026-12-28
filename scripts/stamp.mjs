// npm run stamp: puts a short fingerprint of each stylesheet and script into its address in index.html (?v=...), so a
// browser that kept the old file fetches the new one on the next visit instead of mixing old and new for a while.
// Run it after any change in css/ or js/; npm run check fails when it was forgotten.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function stamp(html, root) {
  const v = f => `${f}?v=${createHash('sha256').update(readFileSync(root + f)).digest('hex').slice(0, 10)}`;
  const own = ['js/', 'js/scene/'].flatMap(d => readdirSync(root + d).filter(f => f.endsWith('.js')).sort().map(f => d + f));
  // the scripts import each other by plain name; the import map sends each name to its stamped address
  html = html.replace(/<script type="importmap">(.*?)<\/script>/s, (_, m) => {
    const imports = Object.fromEntries(Object.entries(JSON.parse(m).imports).filter(([k]) => !k.startsWith('./js/')));
    for (const f of own) imports['./' + f] = './' + v(f);
    return `<script type="importmap">${JSON.stringify({ imports })}</script>`;
  });
  return html.replace(/(href|src)="((?:css|js)\/[^"?]+)(?:\?v=\w+)?"/g, (_, a, f) => `${a}="${v(f)}"`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL('..', import.meta.url).pathname;
  writeFileSync(root + 'index.html', stamp(readFileSync(root + 'index.html', 'utf8'), root));
}
