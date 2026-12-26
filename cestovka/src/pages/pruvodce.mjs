import { foto, karta, esc } from '../lib/html.mjs';
import { podle, fotky } from '../data/katalog.mjs';
import clanky from '../data/clanky.mjs';

const blok = ([t, a, b]) => ({
  h: () => `<h2>${a}</h2>`, p: () => `<p>${a}</p>`, ul: () => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`,
  foto: () => `<figure>${foto(a, { sizes: '(min-width:800px) 720px, 100vw' })}<figcaption>${esc(fotky[a].popis)}</figcaption></figure>`,
  tab: () => `<table class="srovnani"><thead><tr>${a.map((x, i) => i ? `<th scope="col">${x}</th>` : '<td></td>').join('')}</tr></thead><tbody>${b.map(([h, ...r]) => `<tr><th scope="row">${h}</th>${r.map((x, i) => `<td data-l="${a[i + 1]}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
  vyska: () => `<ul class="vysky" aria-label="Nadmořské výšky v metrech">${a.map(([m, v]) => `<li><span>${m}</span><i style="width:${(v / 4335 * 100).toFixed(1)}%"></i><b>${String(v).replace(/\B(?=(\d{3})+$)/, '\u00a0')} m</b></li>`).join('')}</ul>`,
}[t]());

export default async ({ cesty }) => [
  { file: 'pruvodce.html', title: 'Průvodce', desc: 'Praktické články: kdy na Maledivy a na Seychely, co s sebou na safari, nadmořská výška v Peru, doklady a víza.', nav: 'pruvodce.html', css: ['clanek'], crumbs: [['Průvodce']],
    html: `<div class="obal uzky-uvod"><h1>Průvodce</h1><p>Odpovědi na otázky, které dostáváme po telefonu nejčastěji.</p></div><div class="obal pruvodce">${clanky.map(a => `<article class="clanek-karta">${foto(a.foto, { alt: '', sizes: '(min-width:900px) 600px, 100vw' })}<h2><a href="${a.url}">${a.nazev}</a></h2><p>${a.perex}</p><small>${a.cteni} minuty čtení</small></article>`).join('')}
<div class="pruvodce-odkazy"><h2>Praktické tabulky</h2><ul><li><a href="kdy-kam.html">Kdy kam jet</a> měsíc po měsíci pro všech osmnáct cest</li><li><a href="doklady-a-viza.html">Doklady a víza</a> co potřebujete do které země</li><li><a href="pojisteni.html">Pojištění</a> co kryje a kdy nestačí karta od banky</li></ul></div></div>` },
  ...clanky.map(a => ({ file: a.url, title: a.nazev, desc: a.perex, nav: 'pruvodce.html', css: ['karty', 'clanek'], crumbs: [['Průvodce', 'pruvodce.html'], [a.nazev]],
    html: `<article class="obal clanek"><header><h1>${a.nazev}</h1><p>${a.perex}</p></header><figure class="clanek-hlavni">${foto(a.foto, { hned: true, sizes: '(min-width:1100px) 1060px, 100vw' })}<figcaption>${esc(fotky[a.foto].popis)}</figcaption></figure><div class="clanek-text">${a.obsah.map(blok).join('\n')}</div></article>
<section class="obal sekce" aria-labelledby="n-k"><h2 id="n-k">${a.cesty.length > 1 ? 'Cesty z článku' : 'Cesta z článku'}</h2><div class="karty tri">${a.cesty.map(s => karta(podle(s))).join('')}</div></section>` })),
  { file: 'doklady-a-viza.html', title: 'Doklady a víza', desc: 'Co potřebují čeští občané ke vstupu do zemí, kam jezdíme.', nav: 'pruvodce.html', css: ['clanek'], crumbs: [['Průvodce', 'pruvodce.html'], ['Doklady a víza']],
    html: `<div class="obal uzky-uvod"><h1>Doklady a víza</h1><p>Platí pro české občany. Pravidla se mění, proto je před každou cestou ověřujeme znovu a vy byste měli taky, na webu ministerstva zahraničí.</p></div>
<div class="obal"><table class="srovnani doklady"><thead><tr><th scope="col">Země</th><th scope="col">Vstup</th><th scope="col">Očkování a zdraví</th></tr></thead><tbody>${[...cesty].sort((a, b) => a.zeme.localeCompare(b.zeme, 'cs')).filter((c, i, p) => p.findIndex(x => x.zeme === c.zeme) === i).map(c => `<tr><th scope="row"><a href="${c.url}">${c.zeme}</a></th><td data-l="Vstup">${c.dobre.vstup}</td><td data-l="Zdraví">${c.oblast === 'Evropa' ? 'Nic zvláštního.' : c.dobre.zdravi}</td></tr>`).join('')}</tbody></table>
<h2>Na co se zapomíná</h2><ul class="odrazky"><li>Mimo Evropu chce většina zemí pas platný ještě šest měsíců po návratu. Podívejte se na něj hned, vyřízení trvá i měsíc.</li><li>Dítě potřebuje vlastní doklad. Když cestuje jen s jedním rodičem, berte s sebou souhlas druhého v angličtině.</li><li>Jméno na letence musí být písmeno po písmenu stejné jako v pasu.</li><li>Aspoň dvě prázdné protilehlé strany v pasu chtějí hlavně země na jihu Afriky.</li></ul></div>` },
];
