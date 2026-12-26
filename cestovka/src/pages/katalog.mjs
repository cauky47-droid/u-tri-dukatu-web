import { karta, ikona, esc, prazdno } from '../lib/html.mjs';
import { mesice } from '../data/katalog.mjs';

const zaskrt = (skupina, polozky) => polozky.map(([v, n, p]) => `<label class="volba"><input type="checkbox" id="f-${skupina}-${v.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '')}" name="${skupina}" value="${esc(v)}"><span>${n}</span><small data-kolik="${skupina}|${esc(v)}">${p}</small></label>`).join('');
const jedna = (skupina, polozky) => polozky.map(([v, n], i) => `<label class="volba"><input type="radio" id="f-${skupina}-${v || 'vse'}" name="${skupina}" value="${v}"${i ? '' : ' checked'}><span>${n}</span></label>`).join('');
const skupina = (n, x, otevrena = true) => `<details class="f-skupina"${otevrena ? ' open' : ''}><summary>${n}${ikona('dolu')}</summary><div>${x}</div></details>`;

export function katalog(cesty, cfg, { h1, perex, kat }) {
  const oblasti = [...new Set(cesty.map(c => c.oblast))].sort((a, b) => a.localeCompare(b, 'cs'));
  const n = f => cesty.filter(f).length;
  return `<div class="obal katalog-hlava"><h1>${h1}</h1><p>${perex}</p></div>
<div class="obal katalog" data-katalog${kat ? ` data-kat="${kat}"` : ''}>
<form class="filtry" id="filtry" aria-label="Filtry"><div class="filtry-hlava"><h2>Filtry</h2><button type="button" class="ikona-tl" data-filtry-zavri aria-label="Zavřít filtry">${ikona('krizek')}</button></div>
${skupina('Kdy chcete jet', `<div class="f-mesice" role="group" aria-label="Měsíc">${mesice.map((m, i) => `<label title="${m}"><input type="checkbox" id="f-mesic-${i}" name="mesic" value="${i}" aria-label="${m}"><span aria-hidden="true">${m.slice(0, 3).replace('čer', i === 5 ? 'čvn' : 'čvc')}</span></label>`).join('')}</div><p class="f-pozn">Ukážou se cesty, které jsou v těch měsících nejlepší.</p>`)}
${kat ? '' : skupina('Co vás láká', zaskrt('kat', Object.entries(cfg.kategorie).map(([k, v]) => [k, v.nazev, n(c => c.kat.includes(k))])))}
${oblasti.length > 1 ? skupina('Oblast', zaskrt('oblast', oblasti.map(o => [o, o, n(c => c.oblast === o)]))) : ''}
${skupina('Délka', zaskrt('delka', [['t', 'Do týdne', n(c => c.dny <= 7)], ['d', '8 až 11 dní', n(c => c.dny > 7 && c.dny < 12)], ['v', '12 dní a víc', n(c => c.dny >= 12)]].filter(x => x[2])))}
${skupina('Cena za osobu', jedna('cena', [['', 'Bez omezení'], ['100', 'Do 100 000 Kč'], ['200', 'Do 200 000 Kč'], ['300', 'Do 300 000 Kč']]))}
${skupina('Vhodné', zaskrt('pro', Object.entries(cfg.vhodne).map(([k, v]) => [k, v, n(c => c.pro.includes(k))]).filter(x => x[2])), false)}
${skupina('Délka letu', jedna('let', [['', 'Nezáleží'], ['4', 'Do 4 hodin'], ['9', 'Do 9 hodin'], ['15', 'Do 15 hodin']]), false)}
<div class="filtry-pata"><button type="reset" class="tl tl-obrys">Zrušit filtry</button><button type="button" class="tl" data-filtry-zavri><span data-ukazat>Ukázat ${cesty.length} cest</span></button></div>
</form>
<div class="vysledky"><div class="lista"><p id="kolik" role="status">${cesty.length} ${cesty.length < 5 ? 'cesty' : 'cest'}</p>
<button type="button" class="tl tl-obrys filtry-otevri" id="filtry-otevri" aria-expanded="false" aria-controls="filtry">${ikona('filtr')}Filtry<b id="filtru" hidden></b></button>
<div class="razeni"><label for="razeni">Seřadit</label><select id="razeni"><option value="">Doporučené</option><option value="cena">Od nejlevnější</option><option value="cena-">Od nejdražší</option><option value="let">Od nejkratšího letu</option><option value="odlet">Podle nejbližšího odletu</option></select></div></div>
<div class="cipy" id="cipy" hidden></div>
<div class="karty dva" id="karty">${cesty.map((c, i) => karta(c, { h: 'h2', hned: i < 2, sizes: '(min-width:1100px) 440px, (min-width:640px) 50vw, 100vw' })).join('\n')}</div>
<div id="nic" hidden>${prazdno('Takhle přesně nic nemáme', 'Zkuste ubrat některý filtr. Nebo nám napište, co hledáte, a trasu poskládáme.', '<p class="tlacitka"><button type="button" class="tl" data-zrus-filtry>Zrušit filtry</button><a class="tl tl-obrys" href="na-miru.html">Cesta na míru</a></p>')}</div>
</div></div>`;
}

export default async ({ cesty, cfg }) => [
  { file: 'cesty.html', title: 'Všechny cesty', desc: 'Osmnáct cest s letenkou a průvodcem. Filtrujte podle měsíce, druhu, oblasti, délky a ceny.', nav: 'cesty.html', css: ['karty', 'katalog'], js: ['katalog'], crumbs: [['Cesty']],
    html: katalog(cesty, cfg, { h1: 'Všechny cesty', perex: 'Pruh pod fotkou ukazuje dvanáct měsíců. Tmavé dílky jsou měsíce, kdy bychom tam jeli sami.' }) },
  ...Object.entries(cfg.kategorie).map(([k, v]) => ({ file: v.url, title: v.h1, desc: v.perex, nav: 'cesty.html', css: ['karty', 'katalog'], js: ['katalog'], crumbs: [['Cesty', 'cesty.html'], [v.nazev]],
    html: katalog(cesty.filter(c => c.kat.includes(k)), cfg, { h1: v.h1, perex: v.perex, kat: k }) })),
];
