import { karta, foto, kc, noci, sirka, esc } from '../lib/html.mjs';
import { mesice } from '../data/katalog.mjs';

/** Seznam cest podle zeměpisné šířky: vlevo osa s obratníky, čáry vedou ze skutečné šířky k řádku. */
function podleSirky(cesty) {
  const mista = { 'lofoty-reine': 'Lofoty', 'island-zimni': 'Island', 'toskansko-val-d-orcia': 'Toskánsko', 'amalfi-capri': 'Amalfi a Capri', 'kyklady-plachetnice': 'Kyklady', 'indie-radzasthan': 'Rádžasthán', 'egypt-dahabija-po-nilu': 'Nil', 'tanzanie-serengeti-zanzibar': 'Serengeti a Zanzibar', 'polynesie-tahiti-bora-bora': 'Tahiti a Bora Bora', 'botswana-okavango': 'Okavango', 'patagonie-torres-del-paine': 'Patagonie' };
  const vyrez = { 'egypt-dahabija-po-nilu': 78, 'maledivy-atol-baa': 12, 'seychely-tri-ostrovy': 72, 'botswana-okavango': 78, 'amalfi-capri': 70 }, prvni = 'japonsko-kjoto-naosima';   // které místo fotky zůstane ve výřezu na výšku (v %)
  const s = [...cesty].sort((a, b) => b.lat - a.lat), n = s.length, osa = l => (75 - l) / 150 * 100, rad = i => (i + .5) / n * 100;
  const cary = s.map((c, i) => `<path data-cara="${c.slug}" d="M0 ${osa(c.lat).toFixed(2)}H22L78 ${rad(i).toFixed(2)}H100"/>`).join('');
  const obr = [['Obratník Raka', '23° 26′ s. š.', 23.44], ['Rovník', '0°', 0], ['Obratník Kozoroha', '23° 26′ j. š.', -23.44]];
  return `<div class="sirky">
<div class="osa" aria-hidden="true"><div class="tropy" style="top:${osa(23.44).toFixed(2)}%;height:${(osa(-23.44) - osa(23.44)).toFixed(2)}%"></div>
${obr.map(([a, b, l]) => `<span style="top:${osa(l).toFixed(2)}%"><b>${a}</b>${b}</span>`).join('')}</div>
<svg class="vodici" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${cary}</svg>
<ol class="sirky-seznam">${s.map(c => `<li><a href="${c.url}" data-sirka="${c.slug}"${c.slug === prvni ? ' class="zde"' : ''}><span>${mista[c.slug] || c.zeme}</span><small>${sirka(c.lat)}</small></a></li>`).join('')}</ol>
<div class="sirky-foto" aria-hidden="true">${s.map(c => `<figure data-fig="${c.slug}"${c.slug === prvni ? ' class="zde"' : ''}${vyrez[c.slug] ? ` style="--x:${vyrez[c.slug]}%"` : ''}>${foto(`${c.slug}-1`, { alt: '', sizes: '(min-width:1000px) 460px, 1px' })}<figcaption><b>${esc(c.nazev)}</b><span>Nejlepší období: ${c.nej}</span><span>${noci(c.noci)}, od ${kc(c.od)}</span></figcaption></figure>`).join('')}</div>
</div>`;
}

export default async ({ cesty, cfg }) => {
  const kat = Object.entries(cfg.kategorie);
  const katFoto = { ostrovy: 'polynesie-tahiti-bora-bora-1', divocina: 'botswana-okavango-3', kultura: 'maroko-marrakes-sahara-2', sever: 'patagonie-torres-del-paine-3', plavby: 'kyklady-plachetnice-2', blizko: 'toskansko-val-d-orcia-1' };
  const akce = cesty.flatMap(c => c.seznamTerminu.filter(t => t.akce).map(t => ({ c, t }))).sort((a, b) => a.t.datum < b.t.datum ? -1 : 1);
  const oblasti = [...new Set(cesty.map(c => c.oblast))].sort((a, b) => a.localeCompare(b, 'cs'));
  const clanky = (await import('../data/clanky.mjs')).default;
  const html = `
<section class="uvod">
<div class="uvod-foto">${foto('maroko-marrakes-sahara-1', { hned: true, sizes: '100vw' })}</div>
<div class="obal uvod-text"><h1>Osmnáct cest od Lofot po Antarktidu</h1>
<p>Letenky, dobré hotely a průvodce, který tam bydlí. Jezdíte sami nebo v malé skupině, vždycky v měsíci, kdy je tam hezky.</p></div>
<div class="obal"><form class="hledac" id="hledac" action="cesty.html" method="get">
<div class="pole"><label for="h-kam">Kam</label><select id="h-kam" name="kam"><option value="">Kamkoli</option><optgroup label="Podle druhu">${kat.map(([k, v]) => `<option value="k:${k}">${v.nazev}</option>`).join('')}</optgroup><optgroup label="Podle oblasti">${oblasti.map(o => `<option value="o:${o}">${o}</option>`).join('')}</optgroup></select></div>
<div class="pole"><label for="h-kdy">Kdy</label><select id="h-kdy" name="mesic"><option value="">Kdykoli</option>${mesice.map((m, i) => `<option value="${i}">${m[0].toUpperCase() + m.slice(1)}</option>`).join('')}</select></div>
<div class="pole"><label for="h-dny">Na jak dlouho</label><select id="h-dny" name="delka"><option value="">Libovolně</option><option value="t">Do týdne</option><option value="d">8 až 11 dní</option><option value="v">12 dní a víc</option></select></div>
<button class="tl" type="submit"><span id="hledac-tl">Ukázat všech 18 cest</span></button>
</form></div>
</section>

<section class="obal sekce" aria-labelledby="n-kat"><h2 id="n-kat">Podle toho, co vás táhne</h2>
<ul class="druhy">${kat.map(([k, v]) => `<li><a href="${v.url}">${foto(katFoto[k], { alt: '', sizes: '(min-width:1000px) 200px, 45vw' })}<b>${v.nazev}</b><span>${cesty.filter(c => c.kat.includes(k)).length} cest</span></a></li>`.replace(/>([234]) cest</, '>$1 cesty<')).join('')}</ul></section>

<section class="obal sekce" aria-labelledby="n-mes" id="mesicni"><div class="sekce-hlava"><h2 id="n-mes">Kde je nejlépe <span id="mes-slovo">v březnu</span></h2><a class="odkaz" href="kdy-kam.html">Celý rok v jedné tabulce</a></div>
<div class="mesice" role="group" aria-label="Měsíc">${mesice.map((m, i) => `<button type="button" data-mesic="${i}" aria-pressed="${i === 2}">${m}</button>`).join('')}</div>
<div class="karty tri" id="mes-karty">${cesty.map(c => karta(c).replace('<article class="karta"', `<article class="karta" data-sez="${c.sez.join('')}"${[0, 5, 6].includes(c.poradi) ? '' : ' hidden'}`)).join('\n')}</div>
<p class="za-kartami"><a class="tl tl-obrys" id="mes-vic" href="cesty.html">Všechny cesty</a></p></section>

<section class="pas-nebe" aria-labelledby="n-sir"><div class="obal"><div class="sirky-hlava"><h2 id="n-sir">Všechny cesty od severu k jihu</h2><p>Mezi obratníky je teplo celý rok a rozhodují deště. Za nimi rozhoduje roční období, na jihu obrácené.</p></div>
${podleSirky(cesty)}</div></section>

<section class="obal sekce" aria-labelledby="n-pos"><div class="sekce-hlava"><h2 id="n-pos">Poslední místa se slevou</h2><a class="odkaz" href="posledni-mista.html">Všechny zlevněné termíny</a></div>
<ul class="terminy-seznam" data-terminy data-nejvic="5">${akce.map(({ c, t }) => radekTerminu(c, t)).join('')}</ul></section>

<section class="obal sekce dvojice" aria-labelledby="n-cen"><div class="dvojice-foto">${foto('botswana-okavango-1', { sizes: '(min-width:900px) 50vw, 100vw' })}</div>
<div><h2 id="n-cen">Co je v ceně a co se platí zvlášť</h2>
<p>U každé cesty najdete dva seznamy: co v ceně je a co není. Cena se počítá na stránce hned, jak změníte pokoj, letiště nebo počet lidí.</p>
<dl class="fakta-radky"><div><dt>Vždycky v ceně</dt><dd>Letenky s velkým zavazadlem, ubytování, přesuny a pobytové taxy.</dd></div>
<div><dt>Volitelně</dt><dd>Business class, lepší pokoj, pojištění a odvoz z domu na letiště.</dd></div>
<div><dt>Placení</dt><dd>${cfg.zaloha.pct} % při podpisu smlouvy, zbytek ${cfg.zaloha.doplatekDnu} dnů před odletem.</dd></div>
<div><dt>Na cestě</dt><dd>Jedno telefonní číslo, na kterém je v noci i o víkendu někdo z Prahy.</dd></div></dl>
<a class="odkaz" href="platba-a-storno.html">Platba a storno podrobně</a></div></section>

<section class="obal sekce" aria-labelledby="n-pru"><div class="sekce-hlava"><h2 id="n-pru">Než si vyberete</h2><a class="odkaz" href="pruvodce.html">Celý průvodce</a></div>
<div class="clanky">${clanky.slice(0, 3).map(a => `<article class="clanek-karta">${foto(a.foto, { alt: '', sizes: '(min-width:900px) 400px, 100vw' })}<h3><a href="${a.url}">${a.nazev}</a></h3><p>${a.perex}</p></article>`).join('')}</div></section>`;
  return [{ file: 'index.html', title: 'Obratník, cestovní kancelář pro dlouhé dovolené', nav: '', body: 'str-uvod', css: ['karty', 'uvod', 'terminy'], js: ['uvod', 'terminy'],
    desc: 'Osmnáct cest s letenkou a průvodcem: Maledivy, Bora Bora, safari v Tanzanii a Botswaně, Japonsko, Patagonie, Antarktida, Lofoty i Toskánsko. Vyberte si podle měsíce.',
    search: 'Ukázkový web cestovní kanceláře s 18 luxusnějšími dovolenými. Cesty jde filtrovat podle druhu, oblasti, měsíce, délky a ceny, na detailu se počítá cena podle termínu, pokoje a letiště a rezervace projde třemi kroky bez odeslání. Bílá, bordó a světle modrá, velké fotografie, seznam cest podle zeměpisné šířky. Travel agency, e-shop, zájezdy, dovolená, safari, plavby.', html }];
};

export const radekTerminu = (c, t) => {
  const [r, m, d] = t.datum.split('-').map(Number);
  return `<li data-termin="${t.datum}"><a href="${c.url}" data-termin-cil="${c.slug}|${t.datum}">${foto(`${c.slug}-1`, { alt: '', sizes: '120px' })}<span class="t-kdy"><time datetime="${t.datum}">${d}. ${m}. ${r}</time><small>${noci(c.noci)}</small></span><span class="t-co"><b>${esc(c.nazev)}</b><small>${esc(c.zeme)}</small></span><span class="t-mist">${t.mist < 5 ? `zbývají ${t.mist} místa`.replace('zbývají 1 místa', 'zbývá 1 místo') : `${t.mist} míst`}</span><span class="t-cena"><s>${kc(t.bezna)}</s><strong>${kc(t.cena)}</strong></span></a></li>`;
};
