import { ukazka, platba, znacka, akce, dopravaZdarmaOd, vraceniDnu } from '../config.mjs';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const kc = n => Number(n).toLocaleString('cs-CZ').replace(/\s/g, '\u00a0') + '\u00a0Kč';
/** Pevné mezery: jednopísmenné předložky a číslo s jednotkou. */
export const mezery = s => String(s ?? '')
  .replace(/(^|[\s(„])([kKsSvVzZoOuUaAiI]) (?=\S)/g, '$1$2\u00a0').replace(/(^|[\s(„])([kKsSvVzZoOuUaAiI]) (?=\S)/g, '$1$2\u00a0')
  .replace(/(\d) (?=(?:kg|g|l|ml|W|Wh|kWh|mm|cm|m|dB|Hz|ks|sad|ot|hodin|hodiny|minut|pracovních|dnů|dní|let|roky|roků|%|x|×|\d{3})(?![\p{L}\d]))/gu, '$1\u00a0');
export const tx = s => esc(mezery(s));
export const obr = (img, v = 400) => `assets/img/${img}-${v}.webp`;

/**
 * Cena výrobku, kterou server přepíše podle správy (brana.php). Kde = slug (nejlevnější varianta), id varianty,
 * @kategorie (nejlevnější v ní) nebo id^id (rozdíl). Co = cena, akce, puvodni, uspora, sleva, nebo cena:10 pro desetinu.
 */
export const pc = (kde, co, n) => `<data data-c="${kde}|${co}">${co === 'sleva' ? n : kc(n)}</data>`;
/** Kus stránky, který server vynechá, když je zboží ve správě skryté. Víc slugů se spojuje plusem a stačí, aby bylo skryté jedno. */
export const sZbozim = (slug, html) => `<!--z:${slug}-->${html}<!--/z-->`;
/** Kus stránky, který server vynechá, když v kategorii nic na prodej není. */
export const sKategorii = (kat, html) => `<!--k:${kat}-->${html}<!--/k-->`;
/** Odvoz starého spotřebiče běží pořád; ponecháno kvůli starším textům: vrací druhou (běžící) variantu. */
export const sVykup = (_stoji, bezi) => bezi;
/** Kus stránky, který server nechá, jen když je zapnutá aspoň jedna z doprav nebo plateb (id oddělená čárkou). */
export const m = (id, html) => `<!--m:${id}-->${html}<!--/m-->`;
/** Částka ze správy: id dopravy nebo platby, limit (od kolika je doprava zdarma), podlimit, dobirkado, nejmin (nejlevnější doručení). */
export const mc = (id, n, nula = 'zdarma') => `<data data-m="${id}|${nula}">${n ? kc(n) : nula}</data>`;
/** Příplatek ve větě. Ukáže se, jen když ho správa nastaví nad nulu; platby přes bránu žádný nemají. */
export const priplatek = (p, veta) => (p.ostre ? m(`priplatek@${p.id}`, veta(mc(p.id, p.cena))) : '');
/** Výčet, ze kterého server vynechá vypnuté způsoby a znovu ho spojí. polozky = [[id, html]] */
export const mVycet = (polozky, spojka = ' a ') => `<!--s:${spojka}-->${polozky.map(([id, h], i) => `${i ? (i === polozky.length - 1 ? spojka : ', ') : ''}<!--i:${id}-->${h}<!--/i-->`).join('')}<!--/s-->`;
/** Popis dopravy nebo platby. Co čeká na otevření prodejny, má do té doby vlastní text. */
export const popisZpusobu = x => (x.stoji ? sVykup(tx(x.stoji), tx(x.popis)) : tx(x.popis) + (!ukazka && x.veze ? '. Doručuje ⟦veze:' + x.id + '⟧.' : ''));
/** Platba na prodejně jde až po jejím otevření, v ostrém obchodě to výčty plateb musí říct. */
export const odKdy = x => (!ukazka && x.stoji ? sVykup(` (od ${vykup.odSlovy})`, '') : '');
/** Cena, kterou CSS přepíná podle html[data-akce]. od=true přidá „od“, min=true drží nejnižší cenu výrobku, nebo variant v kde (id oddělená čárkou). */
export function cena(v, { od = false, velka = false, min = false, kde = min ? v.id.split('~')[0] : v.id } = {}) {
  const p = m => (min ? `<small data-od="${kde}|${m}">${od ? 'od ' : ''}</small>` : od ? '<small>od</small> ' : '');
  return `<span class="cena${velka ? ' cena-velka' : ''}"><span class="v-akci"><strong>${p('akce')}${pc(kde, 'akce', v.akce)}</strong> <s><span class="vh">běžná cena </span>${pc(kde, 'puvodni', v.cena)}</s></span><span class="bez-akce"><strong>${p('cena')}${pc(kde, 'cena', v.cena)}</strong></span></span>`;
}
const I = {
  kosik: '<path d="M4 7h16l-1.4 12.2a2 2 0 0 1-2 1.8H7.4a2 2 0 0 1-2-1.8L4 7Z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/>',
  srdce: '<path d="M12 20.3 4.6 13a4.7 4.7 0 0 1 6.6-6.7l.8.8.8-.8a4.7 4.7 0 0 1 6.6 6.7L12 20.3Z"/>',
  lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  menu: '<path d="M3 7h18M3 12h18M3 17h18"/>', krizek: '<path d="m5 5 14 14M19 5 5 19"/>',
  sipka: '<path d="M4 12h16m-6-6 6 6-6 6"/>', fajfka: '<path d="m4 12.5 5 5L20 6.5"/>',
  zpet: '<path d="M4 9h10a6 6 0 0 1 0 12H8"/><path d="m8 5-4 4 4 4"/>',
  stit: '<path d="M12 3 4.5 6v6c0 4.5 3.2 7.6 7.5 9 4.3-1.4 7.5-4.5 7.5-9V6L12 3Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  obchod: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z"/><path d="M10 20v-5h4v5"/>',
  osoba: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c.8-4 4-6 8-6s7.2 2 8 6"/>',
  karta: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 9.5h19M6 15h4"/>',
  telefon: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 5h3"/>',
  banka: '<path d="M3 9.5 12 4l9 5.5H3ZM5.5 10v7M10 10v7M14 10v7M18.5 10v7M3 20h18"/>',
  qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM20 14v2.5M14 20h2.5M19 20h1"/>',
  kalendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 2.5V7M16 2.5V7"/>',
  faktura: '<path d="M5.5 2.5h9l4 4v15h-13zM14.5 2.5v4h4M9 11.5h6M9 15.5h6"/>',
  hotovost: '<rect x="2.5" y="6.5" width="19" height="11" rx="1.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  pracka: '<rect x="4.5" y="2.5" width="15" height="19" rx="2.5"/><circle cx="12" cy="13" r="5.5"/><path d="M4.5 6.5h15M8 4.8h.01M15 4.8h2"/>',
  chlazeni: '<rect x="5.5" y="2.5" width="13" height="19" rx="2.5"/><path d="M5.5 10h13M9 5.5v2M9 12.5v3"/>',
  mycka: '<rect x="4.5" y="2.5" width="15" height="19" rx="2.5"/><path d="M4.5 7h15M8 4.7h5"/><path d="M9 11c1.5 1 1.5 2.5 0 3.5M12 11c1.5 1 1.5 2.5 0 3.5M15 11c1.5 1 1.5 2.5 0 3.5"/>',
  sporak: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.7"/><circle cx="15.5" cy="8.5" r="1.7"/><rect x="7" y="13" width="10" height="5" rx="1"/>',
  mikrovlnka: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><rect x="5" y="7.5" width="9" height="9" rx="1"/><path d="M17.5 9v6"/>',
  odvoz: '<path d="M2 7h11v9H2zM13 10h4l3 3v3h-7z"/><circle cx="6" cy="18" r="1.8"/><circle cx="16.5" cy="18" r="1.8"/><path d="m7 4 2-1.5L11 4"/>',
  blesk: '<path d="M13 2 4 13h6l-1 9 9-12h-6z"/>', kos: '<path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', tichy: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 8a6 6 0 0 1 0 8"/>',
};
/** Výše jedné splátky bez navýšení. Zaokrouhluje nahoru, poslední splátka bývá o pár korun nižší. */
export const splatka = (c, n) => Math.ceil(c / n);
export const ikona = (n, t = '') => `<svg class="ik" viewBox="0 0 24 24" ${t ? `role="img" aria-label="${esc(t)}"` : 'aria-hidden="true"'}>${I[n] || ''}</svg>`;
/** Značka: čelo spotřebiče s kulatým bubnem. */
export const logo = `<svg class="logo-zn" viewBox="0 0 36 40" aria-hidden="true"><rect class="l-telo" x="3" y="3" width="30" height="34" rx="7"/><circle class="l-jadro" cx="18" cy="23" r="10"/><circle class="l-stopka" cx="18" cy="23" r="5.4"/><circle class="l-jadro" cx="27.5" cy="9" r="2.1"/><circle class="l-jadro" cx="9" cy="9" r="2.1"/></svg>`;

/** Karta produktu – stejná na úvodu, v katalogu i u souvisejících. */
export function karta(p, { h = 'h3' } = {}) {
  const v = p.varianty.reduce((a, b) => (b.cena < a.cena ? b : a));
  const barvy = [...new Map(p.varianty.map(x => [x.o2, x.hex])).entries()];
  const vic = new Set(p.varianty.map(x => x.cena)).size > 1;
  const znak = p.energie ? `<span class="karta-en en-${String(p.energie)[0]}">${esc(p.energie)}</span>` : '';
  return `<article class="karta" data-slug="${p.slug}">
  <a class="karta-foto" href="${p.url}" tabindex="-1" aria-hidden="true"><img src="${obr(p.foto)}" width="400" height="400" alt="" loading="lazy" decoding="async"></a>
  <span class="stitek stitek-akce v-akci">−${pc(p.slug, 'sleva', p.sleva)}\u00a0%</span>
  <button class="karta-srdce" type="button" data-oblibit="${p.slug}" aria-pressed="false" aria-label="Uložit ${esc(p.nazev)} do oblíbených">${ikona('srdce')}</button>
  <div class="karta-text"><p class="karta-zn">${esc(p.znacka)}${znak}</p><${h} class="karta-nazev"><a href="${p.url}">${esc(p.nazev)}</a></${h}>
  <p class="karta-claim" data-t="${p.slug}">${tx(p.claim)}</p>
  ${barvy.length > 1 ? `<p class="tecky" role="img" aria-label="Barvy: ${esc(barvy.map(b => b[0]).join(', '))}">${barvy.slice(0, 6).map(b => `<i style="--b:${b[1]}"></i>`).join('')}</p>` : ''}
  <p class="karta-cena">${cena(v, { od: vic, min: true })}</p></div>
</article>`;
}
export function drobky(c) {
  return `<nav class="drobky obal" aria-label="Drobečková navigace"><ol><li><a href="index.html">Úvod</a></li>${c.map(([t, u]) => `<li>${u ? `<a href="${u}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`}</li>`).join('')}</ol></nav>`;
}
/** Odkaz na výprodej je v menu i v patičce jen v době akce. */
const jenAkce = u => (u === 'vyprodej.html' ? ' class="v-akci"' : '');
const nav = [['pracky.html', 'Pračky'], ['chlazeni.html', 'Chlazení'], ['mycky.html', 'Myčky'], ['vareni.html', 'Sporáky'], ['male.html', 'Mikrovlnky'], ['vyprodej.html', 'Výprodej'], ['poradna.html', 'Poradna']];
const pata = [
  ['Nakupujte', [['pracky.html', 'Pračky a sušičky'], ['chlazeni.html', 'Chladničky a mrazáky'], ['mycky.html', 'Myčky nádobí'], ['vareni.html', 'Sporáky a trouby'], ['male.html', 'Mikrovlnky a ostatní'], ['rozbalene.html', 'Rozbalené a předváděcí'], ['vyprodej.html', 'Povánoční výprodej']]],
  ['Kolem nákupu', [...(ukazka ? [['ucet.html', 'Můj účet']] : []), ['doprava-a-platba.html', 'Doprava a platba'], ['odvoz.html', 'Doprava, montáž a odvoz'], ['vraceni.html', 'Vrácení zboží'], ['reklamace.html', 'Reklamace a záruka'], ['caste-dotazy.html', 'Časté dotazy']]],
  [znacka.nazev, [['o-nas.html', 'O obchodu'], ['kontakt.html', 'Prodejna a kontakt'], ['poradna.html', 'Poradna'], ['obchodni-podminky.html', 'Obchodní podmínky'], ['osobni-udaje.html', 'Osobní údaje a cookies']]],
];
export function layout(s) {
  const akt = s.nav || s.file;
  return `<!doctype html>
<html lang="cs" data-akce="on">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(s.title)}</title>
${ukazka && s.file === 'index.html' ? `<meta name="claude:search" content="Ukázkový e-shop s velkými i malými spotřebiči do domácnosti v češtině: pračky, sušičky, chladničky, mrazáky, myčky, sporáky, trouby a mikrovlnky. Dá se v něm hledat, filtrovat podle značky, energetické třídy a parametrů, procházet detail s galerií a projít košík až k odeslání objednávky, kde demo končí. Také: demo e-shop s bílým zbožím, spotřebiče eshop.">\n` : ''}<meta name="description" content="${esc(s.desc)}">
<meta name="robots" content="${ukazka ? 'noindex, nofollow' : 'index, follow'}">
<meta name="theme-color" content="#15466b">
<meta property="og:title" content="${esc(s.title)}"><meta property="og:description" content="${esc(s.desc)}"><meta property="og:type" content="website"><meta property="og:locale" content="cs_CZ">
<link rel="icon" href="assets/img/znacka.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/css/base.css">
${(s.css || []).map(c => `<link rel="stylesheet" href="assets/css/${c}.css">\n`).join('')}<script>
${ukazka ? `/* stav akce musí být znám před vykreslením, jinak by ceny probliknul */
(function(d){var r='auto';try{r=sessionStorage.getItem('bilezbozi.akce')||'auto'}catch(e){}
var t=Date.now();
d.dataset.akce=r==='auto'?(t>=Date.parse('${akce.od}')&&t<=Date.parse('${akce.do}')?'on':'off'):r})(document.documentElement)` : "document.documentElement.dataset.akce='off'"}
</script>
</head>
<body class="${esc(s.body || '')}">
<a class="preskocit" href="#obsah">Přeskočit na obsah</a>
${ukazka ? `<div class="demo-lista" role="note"><div class="obal"><p><strong>Ukázkový web.</strong> ${esc(znacka.nazev)} není skutečný obchod, objednávku nejde odeslat.</p>
<label for="nahled-cen">Náhled cen <select id="nahled-cen" autocomplete="off"><option value="auto">podle data</option><option value="on">během výprodeje</option><option value="off">mimo výprodej</option></select></label></div></div>
` : ''}<header class="hlavicka"><div class="obal hlavicka-in">
<a class="logo" href="index.html" aria-label="${esc(znacka.nazev)}, úvodní stránka">${logo}<span>${esc(znacka.nazev)}</span></a>
<nav class="nav" id="nav" aria-label="Hlavní"><ul>${nav.map(([u, t]) => `<li${jenAkce(u)}><a href="${u}"${akt === u ? ' aria-current="page"' : ''}${u === 'vyprodej.html' ? ' class="nav-akce"' : ''}>${t}</a></li>`).join('')}<li class="jen-mobil"><a href="rozbalene.html">Rozbalené</a></li></ul></nav>
<div class="hlavicka-ak">
<button type="button" class="ib" data-hledat aria-haspopup="dialog" aria-label="Hledat">${ikona('lupa')}</button>
${ukazka ? `<a class="ib ib-ucet" href="ucet.html" aria-label="Můj účet">${ikona('osoba')}</a>
` : ''}<a class="ib" href="oblibene.html" aria-label="Oblíbené">${ikona('srdce')}<b data-pocet="oblibene" hidden></b></a>
<a class="ib ib-kosik" href="kosik.html" aria-label="Košík">${ikona('kosik')}<b data-pocet="kosik" hidden></b></a>
<button type="button" class="ib ib-menu" data-menu aria-expanded="false" aria-controls="nav" aria-label="Menu">${ikona('menu')}</button>
</div></div></header>
<dialog class="hledani" id="hledani" aria-label="Hledání v obchodě"><form method="dialog" role="search"><label class="vh" for="hledani-q">Co hledáte</label>${ikona('lupa')}<input id="hledani-q" type="search" autocomplete="off" placeholder="pračka, lednice Bosch, myčka 45…"><button class="ib" value="zavrit" aria-label="Zavřít hledání">${ikona('krizek')}</button></form><p class="vh" id="hledani-stav" role="status"></p><div id="hledani-v" class="hledani-v"></div></dialog>
<main id="obsah">
${s.crumbs ? drobky(s.crumbs) : ''}${s.html}
</main>
<footer class="pata"><div class="obal pata-in">
<div class="pata-zn"><p class="logo logo-pata">${logo}<span>${esc(znacka.nazev)}</span></p><p>${esc(znacka.podtitul)}. Doprava zdarma od ${mc('limit', dopravaZdarmaOd)}, vrácení do ${vraceniDnu} dnů.</p><p><a href="tel:${znacka.telefon.replace(/\s/g, '')}">${esc(znacka.telefon)}</a><br><a href="mailto:${znacka.email}">${esc(znacka.email)}</a><br>${esc(znacka.hodiny)}</p></div>
${pata.map(([h, l]) => `<nav aria-label="${esc(h)}"><h2>${esc(h)}</h2><ul>${l.map(([u, t]) => `<li${jenAkce(u)}><a href="${u}">${t}</a></li>`).join('')}</ul></nav>`).join('\n')}
</div><div class="obal pata-dole"><ul class="pata-platby" aria-label="Způsoby platby">${platba.map(p => m(p.id, `<li>${ikona(p.ikona)}${esc(p.kratce)}</li>`)).join('')}</ul><p>${esc(znacka.firma)}, ${esc(znacka.ulice)}, ${esc(znacka.psc)} ${esc(znacka.mesto)}, IČO ${esc(znacka.ico)}${ukazka ? '. Firma, adresa i telefon jsou smyšlené, ceny orientační' : '⟦, dic⟧. ⟦zapis⟧'}.</p><p>Názvy značek a modelů patří jejich výrobcům. ${esc(znacka.nazev)} je nezávislý prodejce a s výrobci spotřebičů není nijak spojen.</p></div></footer>
<div class="hlaska" id="hlaska"></div><p class="vh" id="hlaska-hlas" role="status"></p>
<script src="assets/js/katalog.js"></script>
<script src="assets/js/app.js"></script>
${(s.js || []).map(j => `<script src="assets/js/${j}.js"></script>`).join('\n')}
</body>
</html>`;
}
