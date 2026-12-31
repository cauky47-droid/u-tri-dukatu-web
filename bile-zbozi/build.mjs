// node build.mjs  → vygeneruje statický web do složky web/
import { mkdirSync, writeFileSync, rmSync, cpSync, readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { layout, logo } from './src/lib/html.mjs';
import { produkty } from './src/data/katalog.mjs';
import { parametry } from './src/data/feed.mjs';
import * as cfg from './src/config.mjs';
const out = new URL('./web/', import.meta.url), src = new URL('./src/', import.meta.url);
const OSTRE = !cfg.ukazka;   // druhý průchod: stejné stránky bez zmínek o ukázce do web/ostre/, vydává je brana.php
if (OSTRE) mkdirSync(new URL('ostre/', out), { recursive: true });
else {
rmSync(out, { recursive: true, force: true }); mkdirSync(new URL('assets/', out), { recursive: true });
for (const d of ['css', 'js', 'img', 'fonts', 'email']) cpSync(new URL(d + '/', src), new URL(`assets/${d}/`, out), { recursive: true });
writeFileSync(new URL('assets/img/znacka.svg', out), logo.replace('<svg class="logo-zn"', '<svg xmlns="http://www.w3.org/2000/svg"').replaceAll('class="l-telo"', 'fill="#15466b"').replaceAll('class="l-stopka"', 'fill="none" stroke="#15466b" stroke-width="2.600"').replaceAll('class="l-jadro"', 'fill="#46b35a"'));
}
const lite = produkty.map(({ slug, nazev, znacka, kat, l1, l2, claim, foto, sleva, url, varianty, hledat, srovnani }) => ({ slug, nazev, znacka, kat, l1, l2, claim, foto, sleva, url, varianty, hledat, srovnani }));
const obchod = `window.OBCHOD=${JSON.stringify({ ...(OSTRE ? { ostry: true } : { kod: cfg.slevovyKod }), akce: OSTRE ? undefined : cfg.akce, doprava: cfg.doprava, platba: cfg.platba.map(({ zapnuto, ostre, ikona, kratce, veta, popis, skupina, potom, ...p }) => (OSTRE ? p : { ...p, potom, brana: !ostre })), dopravaZdarmaOd: cfg.dopravaZdarmaOd, otevreni: cfg.vykup.od })};\n`;
if (OSTRE) {
  writeFileSync(new URL('ostre/obchod.js', out), obchod);
  // původní texty pro formulář ve správě
  writeFileSync(new URL('ostre/popisy.json', out), JSON.stringify(Object.fromEntries(produkty.map(p => [p.slug, { perex: p.perex || '', proKoho: p.proKoho || '', odstavce: (p.odstavce || []).map(o => (p.kat === 'zanovni' && /prodáváme\s+dva\s+stupně/i.test(o.t) ? null : [o.h || '', o.t || ''])) }]))));
  // typ a technické údaje pro XML feed, viz feed.php
  writeFileSync(new URL('ostre/feed.json', out), JSON.stringify(Object.fromEntries(produkty.map(p => [p.slug, { typ: p.typ, par: parametry(p) }]))));
}
else writeFileSync(new URL('assets/js/katalog.js', out), `window.KATALOG=${JSON.stringify(lite)};\n${obchod}`);
const soubory = new Map(); let chyby = 0;
for (const f of OSTRE ? [] : readdirSync(new URL('js/', src))) if (spawnSync(process.execPath, ['--check', fileURLToPath(new URL(`js/${f}`, src))], { stdio: ['ignore', 'ignore', 'inherit'] }).status) { console.error(`SYNTAXE ${f}`); chyby++; }
for (const f of readdirSync(new URL('pages/', src)).filter(f => f.endsWith('.mjs')).sort()) {
  const stranky = await (await import(new URL('pages/' + f, src))).default({ produkty, cfg });
  for (const s of stranky) { if (soubory.has(s.file)) { console.error(`DUPLICITA ${s.file}: ${f} a ${soubory.get(s.file).z}`); chyby++; } soubory.set(s.file, { z: f, html: layout(s) }); }
}
/** V ostrém obchodě výprodej neběží, jeho ceny proto nepatří ani do zdrojového kódu. */
const bezVyprodeje = html => {
  for (let m; (m = /<(\w+)(?=[^>]*\sclass="[^"]*\bv-akci\b)[^>]*>/.exec(html));) {
    const z = new RegExp(`<(/?)${m[1]}\\b[^>]*>`, 'g'); z.lastIndex = m.index;
    let h = 0, x; do { x = z.exec(html); h += x[1] ? -1 : 1; } while (h);
    html = html.slice(0, m.index) + html.slice(z.lastIndex);
  }
  return html;
};
if (OSTRE) for (const s of soubory.values()) s.html = bezVyprodeje(s.html);
for (const [f, { html }] of soubory) writeFileSync(new URL((OSTRE ? 'ostre/' : '') + f, out), html);
if (OSTRE) {
  // v ostrém obchodě nesmí zbýt zmínka o ukázce ani smyšlené údaje
  const nesmi = /ukázk|ukázkov|smyšlen|vymyšlen|\bdemo|\bdemu\b|\.example|ostr(ý|ém|ého) (obchod|provoz)|skutečn(ý|ém|ého) obchod|neexistuj|UKAZKA|undefined|>NaN\b|\b0{8}\b/gi;
  for (const [f, { html }] of soubory) for (const m of html.matchAll(nesmi)) { console.error(`OSTRÝ ${f}: …${html.slice(Math.max(0, m.index - 50), m.index + 40).replace(/\s+/g, ' ')}`); chyby++; }
  console.log(`Ostrá podoba: ${soubory.size} stránek, zbylých zmínek ${chyby}`);
  process.exit(chyby ? 1 : 0);
}
cpSync(new URL('server/', src), out, { recursive: true });
writeFileSync(new URL('robots.txt', out), 'User-agent: *\nDisallow: /\n');
// kontrola interních odkazů a souborů
const mam = new Set([...soubory.keys(), ...['css', 'js', 'img', 'fonts'].flatMap(d => readdirSync(new URL(`assets/${d}/`, out)).map(x => `assets/${d}/${x}`))]);
const chybi = new Map();
for (const [f, { html }] of soubory) for (const m of html.matchAll(/(?:href|src)="([^"#?:]+)(#[^"]*)?"/g)) if (!mam.has(m[1])) chybi.set(m[1], [...(chybi.get(m[1]) || []), f]);
for (const [k, v] of chybi) console.warn(`CHYBÍ ${k} (z ${[...new Set(v)].slice(0, 3).join(', ')}${v.length > 3 ? '…' : ''})`);
console.log(`Hotovo: ${soubory.size} stránek, ${produkty.length} produktů, chybějících cílů ${chybi.size}`);
chyby += spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, OSTRE: '1' }, stdio: 'inherit' }).status ? 1 : 0;
process.exit(chyby ? 1 : 0);
