// node build.mjs  → vygeneruje statický web do složky web/
import { mkdirSync, writeFileSync, rmSync, cpSync, readdirSync, readFileSync } from 'node:fs';
import { layout, logo } from './src/lib/html.mjs';
import { produkty } from './src/data/katalog.mjs';
import * as cfg from './src/config.mjs';
const out = new URL('./web/', import.meta.url), src = new URL('./src/', import.meta.url);
rmSync(out, { recursive: true, force: true }); mkdirSync(new URL('assets/', out), { recursive: true });
for (const d of ['css', 'js', 'img', 'fonts']) cpSync(new URL(d + '/', src), new URL(`assets/${d}/`, out), { recursive: true });
writeFileSync(new URL('assets/img/znacka.svg', out), logo.replace('<svg class="logo-zn"', '<svg xmlns="http://www.w3.org/2000/svg"').replace('class="l-telo"', 'fill="#5c0f22"').replace('class="l-stopka"', 'fill="none" stroke="#5c0f22" stroke-width="2.600" stroke-linecap="round"').replace('class="l-jadro"', 'fill="#d3ec4c"'));
const lite = produkty.map(({ slug, nazev, znacka, kat, l1, l2, claim, foto, sleva, url, varianty, hledat, srovnani }) => ({ slug, nazev, znacka, kat, l1, l2, claim, foto, sleva, url, varianty, hledat, srovnani }));
writeFileSync(new URL('assets/js/katalog.js', out), `window.KATALOG=${JSON.stringify(lite)};\nwindow.OBCHOD=${JSON.stringify({ akce: cfg.akce, doprava: cfg.doprava, platba: cfg.platba.map(({ zapnuto, ikona, kratce, veta, popis, skupina, ...p }) => p), dopravaZdarmaOd: cfg.dopravaZdarmaOd })};\n`);
const soubory = new Map(); let chyby = 0;
for (const f of readdirSync(new URL('pages/', src)).filter(f => f.endsWith('.mjs')).sort()) {
  const stranky = await (await import(new URL('pages/' + f, src))).default({ produkty, cfg });
  for (const s of stranky) { if (soubory.has(s.file)) { console.error(`DUPLICITA ${s.file}: ${f} a ${soubory.get(s.file).z}`); chyby++; } soubory.set(s.file, { z: f, html: layout(s) }); }
}
for (const [f, { html }] of soubory) writeFileSync(new URL(f, out), html);
cpSync(new URL('server/', src), out, { recursive: true });
writeFileSync(new URL('robots.txt', out), 'User-agent: *\nDisallow: /\n');
// kontrola interních odkazů a souborů
const mam = new Set([...soubory.keys(), ...['css', 'js', 'img', 'fonts'].flatMap(d => readdirSync(new URL(`assets/${d}/`, out)).map(x => `assets/${d}/${x}`))]);
const chybi = new Map();
for (const [f, { html }] of soubory) for (const m of html.matchAll(/(?:href|src)="([^"#?:]+)(#[^"]*)?"/g)) if (!mam.has(m[1])) chybi.set(m[1], [...(chybi.get(m[1]) || []), f]);
for (const [k, v] of chybi) console.warn(`CHYBÍ ${k} (z ${[...new Set(v)].slice(0, 3).join(', ')}${v.length > 3 ? '…' : ''})`);
console.log(`Hotovo: ${soubory.size} stránek, ${produkty.length} produktů, chybějících cílů ${chybi.size}`);
process.exit(chyby ? 1 : 0);
