import { karta, foto, ikona, kc, noci, dny, pocet, esc, pas, srdce, prazdno } from '../lib/html.mjs';
import { mesice, fotky } from '../data/katalog.mjs';

const slovne = ['nedoporučujeme', 'jde to', 'nejlepší'];
const minus = t => t == null ? '' : String(t).replace('-', '−');

/** Sezóna: výška sloupce = denní teplota, barva = jak moc ten měsíc doporučujeme. */
function sezona(c) {
  const t = c.tepl.filter(x => x != null), min = Math.min(0, ...t), max = Math.max(...t, 10);
  return `<div class="sezona" id="sezona"><h2>Kdy jet</h2><p>Nejlepší období: <strong>${c.nej}</strong>. Číslo nad sloupcem je obvyklá denní teplota ve stupních.</p>
<table class="graf"><caption class="skryte">Sezóna a denní teploty, ${esc(c.nazev)}</caption><thead><tr>${mesice.map(m => `<th scope="col"><abbr title="${m}">${m.slice(0, 3).replace('čer', m === 'červen' ? 'čvn' : 'čvc')}</abbr></th>`).join('')}</tr></thead>
<tbody><tr>${c.sez.map((s, i) => `<td title="${mesice[i]}: ${slovne[s]}${c.tepl[i] == null ? '' : `, ${minus(c.tepl[i])} °C`}"><span>${c.tepl[i] == null ? '' : `${minus(c.tepl[i])}°`}</span><i class="s${s}" style="height:${c.tepl[i] == null ? 6 : Math.round(16 + (c.tepl[i] - min) / (max - min) * 84)}px"></i><em class="skryte">${slovne[s]}</em></td>`).join('')}</tr></tbody></table>
<ul class="graf-legenda"><li><i class="s2"></i>nejlepší</li><li><i class="s1"></i>jde to</li><li><i class="s0"></i>nedoporučujeme</li></ul></div>`;
}

const krok = (id, popis, max, hodnota, pod) => `<div class="krokovac"><label for="${id}">${popis}<small>${pod}</small></label><div><button type="button" data-krok="-1" data-pro="${id}" aria-label="${popis}: ubrat">−</button><input type="number" inputmode="numeric" id="${id}" name="${id}" min="${id === 'dosp' ? 1 : 0}" max="${max}" value="${hodnota}"><button type="button" data-krok="1" data-pro="${id}" aria-label="${popis}: přidat">+</button></div></div>`;

function rezervace(c, cfg) {
  return `<aside class="panel" id="rezervace" aria-labelledby="panel-n"><form id="panel" novalidate>
<h2 id="panel-n" class="skryte">Termín a cena</h2>
<p class="panel-od"><span>od</span> <strong data-od="${c.slug}">${kc(c.od)}</strong> <span>za osobu</span></p>
<fieldset class="p-terminy"><legend>Termín</legend><div id="terminy">${c.seznamTerminu.map((t, i) => `<label class="termin" data-datum="${t.datum}"><input type="radio" name="termin" id="t-${t.datum}" value="${t.datum}"${i ? '' : ' checked'}><span class="t-datum">${t.datum.split('-').reverse().map(Number).slice(0, 2).join('. ')}. ${t.datum.slice(0, 4)}</span><span class="t-cena">${t.akce ? `<s>${kc(t.bezna)}</s> ` : ''}${kc(t.cena)}</span><small>${t.mist < 5 ? `${t.mist === 1 ? 'zbývá 1 místo' : `zbývají ${t.mist} místa`}` : `${t.mist} volných míst`}</small></label>`).join('')}</div>
<p id="bez-terminu" hidden>Všechny vypsané termíny už odletěly. Další chystáme, <a href="na-miru.html">napište nám, kdy byste chtěli jet</a>.</p></fieldset>
<div class="p-osoby">${krok('dosp', 'Dospělí', 8, 2, 'od 12 let')}${c.minVek < 12 ? krok('deti', 'Děti', 6, 0, `${c.minVek ? `${c.minVek} až 11 let` : 'do 11 let'}, −${cfg.detskaSleva * 100} %`) : `<p class="p-vek">Na tuhle cestu bereme cestující od ${c.minVek} let.</p>`}</div>
<p class="chyba" id="osoby-chyba" role="alert" hidden></p>
<fieldset><legend>${c.celaLod ? 'Loď' : c.kat.includes('plavby') ? 'Kajuta' : 'Ubytování'}</legend>${c.pokoje.map(([n, p, x], i) => `<label class="pokoj"><input type="radio" name="pokoj" id="pokoj-${i}" value="${i}"${i ? '' : ' checked'}><span><b>${n}</b><small>${p}</small></span><em>${x ? `+${kc(x)}` : 'v ceně'}</em></label>`).join('')}</fieldset>
<div class="pole"><label for="letiste">Odlet</label><select id="letiste" name="letiste">${cfg.letiste.map(l => `<option value="${l.id}">${l.nazev}${l.pripl ? ` (−${kc(-l.pripl)} za osobu)` : ''}</option>`).join('')}</select></div>
<fieldset class="p-navic"><legend>Navíc</legend>
${c.business ? `<label class="volba"><input type="checkbox" id="business"><span>Business class</span><small>+${kc(c.business)} za osobu</small></label>` : ''}
<label class="volba"><input type="checkbox" id="pojisteni"><span>Pojištění na cestu i storno</span><small>+${kc(cfg.pojisteni[c.zona])} za osobu</small></label>
<label class="volba"><input type="checkbox" id="odvoz"><span>Odvoz z domu na letiště a zpět</span><small>+${kc(cfg.odvozZDomu)}</small></label></fieldset>
<div class="p-soucet" id="soucet" aria-live="polite"></div>
<button class="tl tl-sirsi" type="submit" id="pridat">Vybrat tuhle cestu</button>
<p class="panel-pod">Ještě nic neplatíte. <a href="na-miru.html" id="dotaz">Zeptat se nebo upravit trasu</a></p>
</form></aside>`;
}

const pasNoci = c => `<div class="noci" role="list" aria-label="Kde se spí">${c.zastavky.map(([m, n, p]) => `<div role="listitem" style="--n:${n}"><b>${esc(m)}</b><span>${noci(n)}</span><p>${esc(p)}</p></div>`).join('')}</div>`;

export default async ({ cesty, cfg }) => cesty.map(c => {
  const podobne = cesty.filter(x => x !== c).map(x => [x, x.kat.filter(k => c.kat.includes(k)).length * 3 + (x.kat[0] === c.kat[0] ? 2 : 0) + (x.oblast === c.oblast ? 1 : 0) + (Math.abs(x.od - c.od) < 60000 ? 1 : 0) - x.poradi / 100]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
  const f = i => `${c.slug}-${i}`, kat = cfg.kategorie[c.kat[0]];
  const html = `<div class="obal cesta-hlava"><div><h1>${esc(c.nazev)}</h1><p>${esc(c.claim)}</p></div>${srdce(c)}</div>
<div class="obal"><div class="galerie">${[1, 2, 3].map(i => `<button type="button" data-foto="${i - 1}" aria-label="Zvětšit: ${esc(fotky[f(i)].popis)}">${foto(f(i), { hned: i === 1, sizes: i === 1 ? '(min-width:900px) 800px, 100vw' : '(min-width:900px) 400px, 50vw' })}</button>`).join('')}<button type="button" class="tl galerie-vse" data-foto="0">${ikona('fotky')}Všech ${c.foto.length} fotek</button></div></div>
<div class="obal cesta-telo"><div class="cesta-obsah">
<p class="perex">${esc(c.perex)}</p>
<dl class="udaje"><div><dt>Délka</dt><dd>${dny(c.dny)}, ${noci(c.noci)}</dd></div><div><dt>Let</dt><dd>${esc(c.let)}</dd></div><div><dt>Časový posun</dt><dd>${esc(c.posun)}</dd></div><div><dt>Kdo s vámi jede</dt><dd>${esc(c.skupina)}</dd></div><div><dt>Děti</dt><dd>${c.minVek ? `od ${c.minVek} let` : 'od narození'}</dd></div><div><dt>Hodí se</dt><dd>${c.pro.map(p => cfg.vhodne[p].toLowerCase()).join(', ')}</dd></div></dl>
<section><h2>Kde se spí</h2>${pasNoci(c)}</section>
<section><h2>Program</h2><ol class="program">${c.program.map(([d, n, t]) => `<li><span>${esc(d)}</span><div><h3>${esc(n)}</h3><p>${esc(t)}</p></div></li>`).join('')}</ol>
<p class="drobne">Pořadí dnů se může změnit podle počasí. Hotely jmenovitě uvádíme až v nabídce, protože se liší podle termínu.</p></section>
<figure class="foto-mezi">${foto(f(4), { sizes: '(min-width:900px) 760px, 100vw' })}<figcaption>${esc(fotky[f(4)].popis)}</figcaption></figure>
<section class="dva-seznamy"><div><h2>V ceně</h2><ul>${c.vcene.map(x => `<li>${ikona('ano')}${esc(x)}</li>`).join('')}</ul></div><div><h2>Není v ceně</h2><ul>${c.necene.map(x => `<li>${ikona('ne')}${esc(x)}</li>`).join('')}</ul></div></section>
${sezona(c)}
<section><h2>Dobré vědět</h2><dl class="fakta-radky"><div><dt>Doklady</dt><dd>${esc(c.dobre.vstup)}</dd></div><div><dt>Zdraví</dt><dd>${esc(c.dobre.zdravi)}</dd></div><div><dt>Peníze</dt><dd>${esc(c.dobre.penize)}</dd></div></dl>
<p class="drobne">Údaje o vstupu platí pro české občany. Před odjezdem je ověřujeme znovu, pravidla se mění.</p></section>
</div>
${rezervace(c, cfg)}</div>
<section class="obal sekce" aria-labelledby="n-pod"><h2 id="n-pod">Podobné cesty</h2><div class="karty tri">${podobne.map(x => karta(x)).join('')}</div></section>
<div class="spodni-lista" id="spodni-lista"><p><strong data-lista-cena>${kc(c.od)}</strong><small data-lista-pozn>od, za osobu</small></p><a class="tl" href="#rezervace">Termín a cena</a></div>
<dialog class="prohlizec" id="prohlizec" aria-label="Fotografie: ${esc(c.nazev)}"><button type="button" class="ikona-tl" data-zavri aria-label="Zavřít fotografie">${ikona('krizek')}</button><div class="prohlizec-pas" tabindex="0">${c.foto.map((x, i) => `<figure>${foto(f(i + 1), { sizes: '100vw' })}<figcaption>${esc(fotky[f(i + 1)].popis)}<small>Foto: ${esc(fotky[f(i + 1)].aut)}, ${esc(fotky[f(i + 1)].lic)}</small></figcaption></figure>`).join('')}</div><div class="prohlizec-sipky"><button type="button" class="ikona-tl" data-posun="-1" aria-label="Předchozí fotka">${ikona('vlevo')}</button><span data-kde>1 / ${c.foto.length}</span><button type="button" class="ikona-tl" data-posun="1" aria-label="Další fotka">${ikona('vpravo')}</button></div></dialog>`;
  return { file: c.url, title: c.nazev, desc: `${c.claim}. ${noci(c.noci)} s letenkou od ${kc(c.od)}. Nejlepší období: ${c.nej}.`.replace(/\u00a0/g, ' '), nav: 'cesty.html', body: 'str-cesta', css: ['karty', 'cesta'], js: ['cesta'],
    crumbs: [['Cesty', 'cesty.html'], [kat.nazev, kat.url], [c.nazev]], html,
    ld: { '@context': 'https://schema.org', '@type': 'TouristTrip', name: c.nazev, description: c.perex, itinerary: { '@type': 'ItemList', itemListElement: c.zastavky.map(([m], i) => ({ '@type': 'ListItem', position: i + 1, name: m })) }, offers: { '@type': 'AggregateOffer', priceCurrency: 'CZK', lowPrice: c.od, offerCount: c.seznamTerminu.length } } };
});
