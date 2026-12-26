// node build.mjs → vygeneruje statický web do složky web/
import { mkdirSync, writeFileSync, rmSync, cpSync, readdirSync } from 'node:fs';
import { layout, znak } from './src/lib/html.mjs';
import { cesty } from './src/data/katalog.mjs';
import clanky from './src/data/clanky.mjs';
import * as cfg from './src/config.mjs';

const out = new URL('./web/', import.meta.url), src = new URL('./src/', import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(new URL('assets/', out), { recursive: true });
for (const d of ['css', 'js', 'img', 'fonts']) cpSync(new URL(d + '/', src), new URL(`assets/${d}/`, out), { recursive: true });
writeFileSync(new URL('assets/img/znak.svg', out), znak.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));

// data pro prohlížeč: jen to, co potřebuje hledání, filtry a výpočet ceny
const lehke = cesty.map(({ slug, nazev, zeme, oblast, kat, claim, dny, noci, cena, business, single, hodin, pro, minVek, zona, sez, terminy, pokoje, url, celaLod, zastavky, poradi }) =>
  ({ slug, nazev, zeme, oblast, kat, claim, dny, noci, cena, business, single, hodin, pro, minVek, zona, sez, terminy, pokoje: pokoje.map(([n, , x]) => [n, x]), url, celaLod, mista: zastavky.map(z => z[0]).join(' '), poradi }));
const nast = { kategorie: Object.fromEntries(Object.entries(cfg.kategorie).map(([k, v]) => [k, { nazev: v.nazev, url: v.url }])), vhodne: cfg.vhodne, pojisteni: cfg.pojisteni, odvoz: cfg.odvozZDomu, letiste: cfg.letiste, dite: cfg.detskaSleva, zaloha: cfg.zaloha, platby: cfg.platby.map(({ id, nazev, minDnu, do: max, nula, firma }) => ({ id, nazev, minDnu, max, nula, firma })), clanky: clanky.map(({ url, nazev }) => ({ url, nazev })) };
writeFileSync(new URL('assets/js/data.js', out), `window.CESTY=${JSON.stringify(lehke)};\nwindow.NASTAVENI=${JSON.stringify(nast)};\n`);

const soubory = new Map(); let chyby = 0;
for (const f of readdirSync(new URL('pages/', src)).filter(f => f.endsWith('.mjs')).sort())
  for (const s of await (await import(new URL('pages/' + f, src))).default({ cesty, cfg })) {
    if (soubory.has(s.file)) { console.error(`DUPLICITA ${s.file} (${f})`); chyby++; }
    soubory.set(s.file, layout(s));
  }
for (const [f, html] of soubory) {
  writeFileSync(new URL(f, out), html);
  for (const m of html.matchAll(/undefined|>NaN|\[object/g)) { console.error(`PODEZŘELÉ ${f}: ${html.slice(Math.max(0, m.index - 60), m.index + 30)}`); chyby++; }
}
writeFileSync(new URL('robots.txt', out), 'User-agent: *\nDisallow: /\n');
writeFileSync(new URL('.htaccess', out), `Options -Indexes\nDirectoryIndex index.html\nErrorDocument 404 ${cfg.koren}nenalezeno.html\n` + 'AddType image/webp .webp\nAddType font/woff2 .woff2\n<IfModule mod_headers.c>\nHeader set X-Robots-Tag "noindex, nofollow"\n</IfModule>\n');

// kontrola interních odkazů, souborů a kotev
const mam = new Set([...soubory.keys(), ...['css', 'js', 'img', 'fonts'].flatMap(d => readdirSync(new URL(`assets/${d}/`, out)).map(x => `assets/${d}/${x}`))]);
const chybi = new Map();
for (const [f, html] of soubory) {
  const cile = [...html.matchAll(/(?:href|src)="([^"#?:]+)(#[^"]*)?"/g)].map(m => m[1]).concat([...html.matchAll(/srcset="([^"]+)"/g)].flatMap(m => m[1].split(', ').map(x => x.split(' ')[0])));
  for (const c of cile) if (!mam.has(c)) chybi.set(c, [...(chybi.get(c) || []), f]);
  const id = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]), dvakrat = id.filter((x, i) => id.indexOf(x) !== i);
  if (dvakrat.length) { console.error(`DVOJITÉ ID ${f}: ${dvakrat.join(', ')}`); chyby++; }
}
for (const [k, v] of chybi) { console.error(`CHYBÍ ${k} (z ${v.slice(0, 3).join(', ')})`); chyby++; }
console.log(`Hotovo: ${soubory.size} stránek, ${cesty.length} cest, chyb ${chyby}`);
process.exit(chyby ? 1 : 0);
