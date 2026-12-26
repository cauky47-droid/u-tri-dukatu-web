// Společné kusy HTML: rozvržení stránky, karta cesty, fotka, pruh sezóny, drobky.
import { znacka, kategorie } from '../config.mjs';
import { fotky, mesice } from '../data/katalog.mjs';

export const esc = s => String(s ?? '').replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
export const kc = n => `${String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}\u00a0Kč`;
export const pocet = (n, jeden, dva, pet) => `${n}\u00a0${n === 1 ? jeden : n > 1 && n < 5 ? dva : pet}`;
export const noci = n => pocet(n, 'noc', 'noci', 'nocí');
export const dny = n => pocet(n, 'den', 'dny', 'dní');
export const sirka = l => `${Math.abs(l).toFixed(1).replace('.', ',')}°\u00a0${l < 0 ? 'j.' : 's.'}\u00a0š.`;
export const datum = d => { const [r, m, x] = d.split('-').map(Number); return `${x}.\u00a0${m}.\u00a0${r}`; };

/** Pevné mezery za jednopísmennými předložkami a mezi číslem a jednotkou, jen v textu mimo skripty. */
const zpevni = t => t.replace(/(^|[\s(„])([kvszouaiKVSZOUAI]) (?=\S)/g, '$1$2\u00a0').replace(/(^|[\s(„])([kvszouaiKVSZOUAI]) (?=\S)/g, '$1$2\u00a0')
  .replace(/(\d) (?=\d{3}\b)/g, '$1\u00a0').replace(/(\d\.?) (?=(Kč|kg|km|h|min|m²|m|%|den|dny|dní|dnů|noc|noci|nocí|let|hodin|hodiny|minut|metrů|metrech|kilometrů|lidí|hostů|ledna|února|března|dubna|května|června|července|srpna|září|října|listopadu|prosince)(?![\p{L}]))/gu, '$1\u00a0');
export const mezery = html => html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>)/).map((x, i) => i % 2 ? x : zpevni(x)).join('');

const cary = {
  hledat: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  srdce: '<path d="M12 20.3 4.9 13.2a4.8 4.8 0 0 1 6.8-6.8l.3.3.3-.3a4.8 4.8 0 0 1 6.8 6.8Z"/>',
  kufr: '<path d="M4 8h16v12H4zM9 8V4.5h6V8M8 8v12M16 8v12"/>',
  osoba: '<circle cx="12" cy="8" r="3.7"/><path d="M4.5 20.5c.6-4.3 3.5-6.3 7.5-6.3s6.9 2 7.5 6.3"/>',
  menu: '<path d="M3.5 7h17M3.5 12h17M3.5 17h17"/>', krizek: '<path d="m5.5 5.5 13 13M18.5 5.5l-13 13"/>',
  vpravo: '<path d="M4 12h15.5M13.5 6l6 6-6 6"/>', vlevo: '<path d="M20 12H4.5M10.5 6l-6 6 6 6"/>', dolu: '<path d="m6 9.5 6 6 6-6"/>',
  ano: '<path d="m4.5 12.5 5 5 10-11"/>', ne: '<path d="M5.5 12h13"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  letadlo: '<path d="M10.3 13.7 3.5 11l1.4-1.4 7 .7 4.6-4.6c.9-.9 2.7-1.5 3.5-.7s.2 2.6-.7 3.5l-4.6 4.6.7 7-1.4 1.4-2.7-6.8-3.3 3.3.2 2-1 1-1.5-3.1-3.1-1.5 1-1 2 .2Z"/>',
  hodiny: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.3l3.5 2"/>', banka: '<path d="M3.5 9.5 12 4l8.5 5.5zM6 10v7M10 10v7M14 10v7M18 10v7M3.5 20h17"/>',
  karta: '<path d="M3 5.5h18v13H3zM3 10h18M6.5 15h4"/>', faktura: '<path d="M6 3.5h9l3.5 3.5v13.5H6zM9 11h6M9 14.5h6"/>',
  filtr: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  fotky: '<path d="M3.5 6.5h13v11h-13zM7 3.5h13.5v11M4 15l3.8-3.5 3 2.5 2-1.5 3.2 2.5"/>', telefon: '<path d="M6 3.5h3.5l1.5 4.3-2.2 1.7a13 13 0 0 0 5.7 5.7l1.7-2.2 4.3 1.5V18a2.5 2.5 0 0 1-2.5 2.5C10.5 20.5 3.5 13.5 3.5 6A2.5 2.5 0 0 1 6 3.5Z"/>',
  kos: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.5 10.5v6M13.5 10.5v6"/>',
};
export const ikona = (n, t = '') => { if (!cary[n]) throw new Error('Ikona ' + n); return `<svg class="ik" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"${t ? ` role="img" aria-label="${esc(t)}"` : ' aria-hidden="true"'}>${cary[n]}</svg>`; };

/** Kotouč se dvěma obratníky, mezi nimi tropický pás. */
export const znak = '<svg class="znak" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#5a1828"/><path fill="#f4e04d" d="M2.34 13H37.66A19 19 0 0 1 37.66 27H2.34A19 19 0 0 1 2.34 13Z"/><path fill="#5a1828" d="M1 19.3h38v1.4H1z"/></svg>';
export const logo = `${znak}<span>${znacka.nazev}</span>`;

export function foto(jmeno, { alt, sizes = '100vw', hned = false, trida = '' } = {}) {
  const f = fotky[jmeno]; if (!f) throw new Error('Fotka ' + jmeno);
  const m = f.w >= f.h ? 720 : 540;
  return `<img${trida ? ` class="${trida}"` : ''} src="assets/img/${jmeno}-720.webp" srcset="assets/img/${jmeno}-720.webp ${m}w, assets/img/${jmeno}-1600.webp ${f.w}w" sizes="${sizes}" width="${f.w}" height="${f.h}" alt="${esc(alt ?? f.popis)}"${hned ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
}

const slovne = ['nedoporučujeme', 'jde to', 'nejlepší'];
export const pas = c => `<span class="pas" role="img" aria-label="Nejlepší období: ${c.nej}">${c.sez.map((s, i) => `<i class="s${s}" title="${mesice[i]}: ${slovne[s]}"></i>`).join('')}</span>`;
export const srdce = c => `<button class="srdce" type="button" data-oblibit="${c.slug}" aria-pressed="false" aria-label="Uložit ${esc(c.nazev)} do oblíbených">${ikona('srdce')}</button>`;

export function karta(c, { sizes = '(min-width:1100px) 400px, (min-width:640px) 50vw, 100vw', h = 'h3', hned = false } = {}) {
  const sleva = c.seznamTerminu.some(t => t.akce);
  return `<article class="karta" data-slug="${c.slug}">
<div class="karta-foto">${foto(`${c.slug}-1`, { sizes, alt: '', hned })}${sleva ? '<span class="stitek" data-stitek>Termín se slevou</span>' : ''}</div>
<div class="karta-text"><p class="zeme">${esc(c.zeme)}</p><${h}><a href="${c.url}">${esc(c.nazev)}</a></${h}>
<p class="karta-claim">${esc(c.claim)}</p>
<div class="karta-sez">${pas(c)}<span>${c.nej}</span></div>
<p class="karta-cena"><span>${noci(c.noci)} s letenkou</span><strong>od <span data-od>${kc(c.od)}</span></strong></p></div>
${srdce(c)}</article>`;
}

export const drobky = (cesta = []) => `<nav class="drobky" aria-label="Drobečková navigace"><ol><li><a href="index.html">Úvod</a></li>${cesta.map(([n, u]) => `<li>${u ? `<a href="${u}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`}</li>`).join('')}</ol></nav>`;
export const prazdno = (nadpis, text, tl = '') => `<div class="prazdno"><h2>${nadpis}</h2><p>${text}</p>${tl}</div>`;

const hlavni = [['cesty.html', 'Cesty'], ['kdy-kam.html', 'Kdy kam'], ['posledni-mista.html', 'Poslední místa'], ['na-miru.html', 'Na míru'], ['pruvodce.html', 'Průvodce'], ['kontakt.html', 'Kontakt']];
const paticka = [
  ['Cesty', [...Object.values(kategorie).map(k => [k.url, k.nazev]), ['posledni-mista.html', 'Poslední místa']]],
  ['Než pojedete', [['kdy-kam.html', 'Kdy kam jet'], ['doklady-a-viza.html', 'Doklady a víza'], ['pojisteni.html', 'Pojištění'], ['pruvodce.html', 'Průvodce']]],
  ['Rezervace', [['platba-a-storno.html', 'Platba a storno'], ['caste-dotazy.html', 'Časté dotazy'], ['na-miru.html', 'Cesta na míru'], ['ucet.html', 'Moje cesty']]],
  ['Obratník', [['o-nas.html', 'O nás'], ['kontakt.html', 'Kontakt'], ['podminky.html', 'Smluvní podmínky'], ['osobni-udaje.html', 'Osobní údaje'], ['zdroje-fotografii.html', 'Autoři fotografií']]],
];

export function layout({ file, title, desc, css = [], js = [], html, crumbs, nav, body = '', ld, search }) {
  const uvod = file === 'index.html';
  const t = uvod ? title : `${title} | ${znacka.nazev}`;
  const odk = ([u, n]) => `<a href="${u}"${u === file ? ' aria-current="page"' : u === nav ? ' class="zde"' : ''}>${n}</a>`;
  return `<!DOCTYPE html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>${search ? `\n<meta name="claude:search" content="${esc(search)}">` : ''}
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#ffffff">
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:locale" content="cs_CZ">
<link rel="icon" href="assets/img/znak.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/bona-nova-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/hanken-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/css/zaklad.css">
${css.map(c => `<link rel="stylesheet" href="assets/css/${c}.css">\n`).join('')}${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body${body ? ` class="${body}"` : ''}>
<a class="skok" href="#obsah">Přejít na obsah</a>
<div class="ukazka-lista" role="region" aria-label="Upozornění">Ukázkový web. Místa a trasy jsou skutečné, firma, ceny a termíny smyšlené.</div>
<header class="hlavicka" id="hlavicka"><div class="obal">
<a class="logo" href="index.html" aria-label="${znacka.nazev}, úvodní stránka">${logo}</a>
<nav class="nav" id="nav" aria-label="Hlavní"><div class="nav-hlava"><span>Nabídka</span><button type="button" class="ikona-tl" data-nav-zavri aria-label="Zavřít nabídku">${ikona('krizek')}</button></div>
${hlavni.map(odk).join('\n')}
<div class="nav-kat">${Object.values(kategorie).map(k => `<a href="${k.url}">${k.nazev}</a>`).join('')}</div></nav>
<div class="nastroje">
<button type="button" class="ikona-tl" id="hledat-otevri" aria-label="Hledat cestu">${ikona('hledat')}</button>
<a class="ikona-tl jen-siroke" href="ucet.html" aria-label="Moje cesty">${ikona('osoba')}</a>
<a class="ikona-tl" href="oblibene.html">${ikona('srdce')}<span class="skryte">Oblíbené</span><b class="pocet" data-pocet="oblibene" hidden></b></a>
<a class="ikona-tl" href="vyber.html">${ikona('kufr')}<span class="skryte">Vybrané cesty</span><b class="pocet" data-pocet="vyber" hidden></b></a>
<button type="button" class="ikona-tl jen-uzke" id="nav-otevri" aria-expanded="false" aria-controls="nav" aria-label="Otevřít nabídku">${ikona('menu')}</button>
</div></div></header>
<main id="obsah" tabindex="-1">
${crumbs ? `<div class="obal">${drobky(crumbs)}</div>` : ''}${mezery(html)}
</main>
<footer class="paticka"><div class="obal">
<div class="pat-firma"><a class="logo" href="index.html" aria-label="${znacka.nazev}, úvodní stránka">${logo}</a>
<p>${znacka.telefon}<br>${znacka.email}<br>${znacka.hodiny}</p></div>
${paticka.map(([n, o]) => `<nav aria-label="${n}"><h2>${n}</h2><ul>${o.map(([u, x]) => `<li><a href="${u}">${x}</a></li>`).join('')}</ul></nav>`).join('\n')}
<p class="pat-konec">Tohle je ukázka webu, ne skutečná cestovní kancelář. Nic si tu nejde koupit a formuláře nic neodesílají. Fotografie jsou z Wikimedia Commons, <a href="zdroje-fotografii.html">jejich autoři</a>.</p>
</div></footer>
<dialog class="hledani" id="hledani" aria-label="Hledání"><form id="hledani-form" role="search"><label for="hledani-pole">Kam to bude?</label><div class="hledani-radek">${ikona('hledat')}<input id="hledani-pole" type="text" inputmode="search" placeholder="Země, místo nebo zvíře" autocomplete="off" enterkeyhint="search"><button type="button" class="ikona-tl" data-zavri aria-label="Zavřít hledání">${ikona('krizek')}</button></div></form><div id="hledani-vysledky" aria-live="polite"></div></dialog>
<div class="hlaska" id="hlaska" role="status" aria-live="polite"></div>
<script src="assets/js/data.js"></script>
<script src="assets/js/app.js"></script>
${js.map(j => `<script src="assets/js/${j}.js"></script>\n`).join('')}</body>
</html>
`;
}
