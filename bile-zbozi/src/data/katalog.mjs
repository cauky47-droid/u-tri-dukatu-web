// Sestaví katalog: zaklad.json (velké i malé spotřebiče) + rozbalene.json + ceny.json + texty.
import { readFileSync, existsSync } from 'node:fs';
import { akce } from '../config.mjs';
import { mezery } from '../lib/html.mjs';
const cti = f => { const u = new URL(f, import.meta.url); return existsSync(u) ? JSON.parse(readFileSync(u, 'utf8')) : {}; };
const zaklad = [...cti('zaklad.json'), ...(existsSync(new URL('rozbalene.json', import.meta.url)) ? cti('rozbalene.json') : [])];
const ceny = cti('ceny.json');                       // { "slug": { "Volně stojící": {cena, zdroj, overeno, datum} } }
const texty = await nacti('./texty-spotrebice.mjs');
async function nacti(f) { return existsSync(new URL(f, import.meta.url)) ? (await import(f)).default : {}; }
export const slevaPct = p => akce.produkty[p.slug] ?? akce.kategorie[p.kat] ?? 0;
/** Akční cena spotřebičů: dražší dolů na …90, levné na …9. */
export const akcni = (c, pct) => { const x = c * (1 - pct / 100); return c > 3000 ? Math.floor((x + 10) / 100) * 100 - 10 : Math.floor((x + 1) / 10) * 10 - 1; };
/** Jak se tomu říká doma. Hledání tyhle názvy zná, i když v názvu výrobku nejsou. */
const DOMA = { 'Chladnička s mrazničkou': 'lednice lednička ledničky', 'Mraznička': 'mrazák mrazáky šuplíkový', 'Mikrovlnná trouba': 'mikrovlnka mikrovlnky', 'Sporák': 'plynový elektrický šporák', 'Vestavná trouba': 'pečicí trouba', 'Sušička': 'na prádlo', 'Pračka': 'na praní', 'Myčka': 'na nádobí', 'Vestavná myčka': 'na nádobí vestavba' };
export const produkty = zaklad.map(p => {
  const sleva = slevaPct(p);
  const varianty = p.v.map((v, i) => {
    const c = ceny[p.slug]?.[v.o1]?.cena ?? v.cena;
    return { id: `${p.slug}~${i}`, o1: v.o1, o2: v.o2, hex: v.hex, img: v.img, cena: c, akce: akcni(c, sleva), sklad: v.sklad ?? 3 };
  });
  return {
    slug: p.slug, nazev: p.nazev, znacka: p.znacka, kat: p.kat, typ: p.typ, l1: p.l1, l2: p.l2,
    claim: mezery(p.claim), foto: p.foto || p.v[0].img, sleva, url: `${p.slug}.html`, varianty,
    energie: p.energie, hluk: p.hluk, rozmery: p.rozmery, naplni: p.naplni, objem: p.objem,
    sad: p.sad, sirka: p.sirka, vyska: p.vyska, otacky: p.otacky, vykon: p.vykon, zaklad: p._zaklad,
    ...(texty[p.slug] || {}),
    hledat: [texty[p.slug]?.hledat, DOMA[String(p.typ).replace(/\u00a0/g, ' ')]].filter(Boolean).join(' '),
  };
});
export const podle = slug => produkty.find(p => p.slug === slug);
export const vKategorii = k => produkty.filter(p => p.kat === k);
export { ceny };
