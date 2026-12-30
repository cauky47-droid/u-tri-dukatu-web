// Detail každého produktu. Telefony (i zánovní) mají plochu v barvě přístroje a vínový nákupní panel,
// příslušenství jednodušší bílé rozvržení. Texty z texty-*.mjs jsou nepovinné, chybějící části se vynechají.
import { esc, kc, pc, sZbozim, m, mc, popisZpusobu, obr, cena, karta, ikona, tx, splatka } from '../lib/html.mjs';

const N = '\u00a0';
const pole = x => (Array.isArray(x) ? x : []);
const bezDia = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Čitelný klíč varianty do adresy: produkt.html#256-gb-cerna (stejně ho počítá produkt.js). */
const klic = v => bezDia(`${v.o1} ${v.o2}`).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const jeTelefon = p => p.kat === 'iphony' || p.kat === 'zanovni';
const model = p => (p.nazev.match(/iPhone (?:SE|Air|\d+e?)(?: (?:Pro Max|Pro|Plus|mini))?/) || [p.nazev])[0];

// Plocha pod telefonem: světlý plný odstín barvy přístroje, u světlých barev o něco tmavší než telefon.
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function plocha(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return '#ddd0d2';
  const c = rgb(hex), l = (c[0] * .299 + c[1] * .587 + c[2] * .114) / 255;
  const [zaklad, podil] = l > .78 ? [rgb('#c9b9bc'), .3] : [l < .25 ? rgb('#efe2e4') : [255, 255, 255], l < .25 ? .2 : .42];
  return '#' + c.map((x, i) => Math.round(x * podil + zaklad[i] * (1 - podil)).toString(16).padStart(2, '0')).join('');
}

// ---------- Co na který telefon opravdu sedí ----------
const lightning = p => { const m = model(p); const c = Number((m.match(/\d+/) || [])[0]); return /SE/.test(m) || (c > 0 && c < 15); };
const bezMagsafe = p => { const m = model(p); const c = Number((m.match(/\d+/) || [])[0]); return /SE/.test(m) || /16e/.test(m) || (c > 0 && c < 12); };
const naModel = d => /model/i.test(d.l1 || '');
/** Varianty doplňku, které jdou na daný telefon; prázdné pole = nesedí. */
export function sediVarianty(doplnek, tel) {
  const s = pole(doplnek.sedi);
  // seznam z textů má přednost, zánovní v něm být nemusí
  if (s.length && !s.includes(tel.slug) && (tel.kat === 'iphony' || s.some(x => x.startsWith('zanovni')))) return [];
  if (naModel(doplnek)) {
    // sediPodle: { 'iPhone 17 Pro': ['iphone-17-pro', 'iphone-18-pro'] } – sklo, které výrobce uvádí i pro další model
    const podle = doplnek.sediPodle, zaklad = tel.slug.replace(/^zanovni-/, '');
    return doplnek.varianty.filter(v => (podle ? pole(podle[v.o1]).includes(zaklad) : v.o1 === model(tel)));
  }
  if (/magsafe|magpower/i.test(`${doplnek.slug} ${doplnek.nazev}`) && bezMagsafe(tel)) return [];
  if (/usb-c-kabel/.test(doplnek.slug) && lightning(tel)) return [];
  return doplnek.varianty;
}
const poradi = ['apple-silikonovy-kryt-magsafe-17', 'apple-kryt-iphone-air-magsafe', 'fixed-full-cover-sklo', 'panzerglass-ceramic-ii', 'apple-20w-usb-c-adapter', 'apple-magsafe-nabijecka', 'apple-pruhledny-kryt-magsafe-17', 'apple-magsafe-baterie-iphone-air', 'fixed-magpure-kryt', 'apple-finewoven-penezenka-magsafe', 'apple-airtag-2', 'fixed-magpowerstation-3v1', 'apple-usb-c-kabel-opleteny'];
/** Nejdřív to, co k telefonu doporučují texty, pak pevné pořadí. */
const vaha = (d, tel) => { const s = pole(tel.souvisi).indexOf(d.slug), i = poradi.indexOf(d.slug); return s >= 0 ? s - 100 : i < 0 ? 99 : i; };
const nabidka = (p, vse) => vse.filter(x => x.kat === 'prislusenstvi').map(d => ({ d, v: sediVarianty(d, p) })).filter(x => x.v.length).sort((a, b) => vaha(a.d, p) - vaha(b.d, p)).slice(0, 6);
const proc = {
  'apple-20w-usb-c-adapter': 'V krabici s telefonem adaptér není.',
  'fixed-full-cover-sklo': 'V balení jsou dvě skla a aplikátor.',
  'panzerglass-ceramic-ii': 'Rámeček v balení ho posadí rovně.',
  'apple-35w-dual-usb-c-adapter': 'Dva porty: telefon a k němu sluchátka.',
  '3mk-safecell-magsafe-powerbanka': 'Drží na zádech magnetem.',
  'apple-magsafe-nabijecka': 'Do zásuvky potřebuje USB-C adaptér.',
  'apple-usb-c-kabel-opleteny': 'Druhý kabel do auta nebo do práce.',
  'apple-airtag-2': 'Na klíče. Telefon mu pomůže hledat.',
};

// ---------- S čím počítat ----------
const VADA_ZANOVNI = 'Vadu můžete vytknout do 12 měsíců od převzetí.';
function vyhrady(p) {
  const v = p.kat === 'zanovni' ? [`${VADA_ZANOVNI} U nového zboží jsou to 2 roky.`] : [];
  if (pole(p.vyhrady).length) return [...p.vyhrady, ...v];
  if (jeTelefon(p)) v.push('Napájecí adaptér v krabici není. Stačí jakýkoli s USB-C, silnější nabíjí rychleji.');
  if (p.kat === 'zanovni') v.push('Na fotce je model a barva, ne konkrétní kus. Stopy používání se kus od kusu liší v mezích uvedeného stupně.');
  else if (p.varianty.length > 1 && p.l2 === 'Barva' && new Set(p.varianty.map(x => x.o2)).size > 1) v.push('Fotky jsou od výrobce. Odstín se na každém monitoru zobrazí trochu jinak.');
  return v;
}

// ---------- Kousky stránky ----------
const dvojiCena = (v, n = 1) => { const [c, a] = [v.cena, v.akce].map(x => splatka(x, n)), d = n > 1 ? ':' + n : ''; return `<span class="v-akci">${pc(v.id, 'akce' + d, a)}</span><span class="bez-akce">${pc(v.id, 'cena' + d, c)}</span>`; };
function dopravaRadky(v, cfg) {
  const kolik = (d, co) => `<data data-m="${d.id}@${v.id}@${co}|zdarma">${!d.cena || v[co] >= cfg.dopravaZdarmaOd ? 'zdarma' : kc(d.cena)}</data>`;
  return cfg.doprava.map(d => m(d.id, `<li><span>${tx(d.nazev)}<small>${popisZpusobu(d)}</small></span><b data-doprava="${d.id}"><span class="v-akci">${kolik(d, 'akce')}</span><span class="bez-akce">${kolik(d, 'cena')}</span></b></li>`)).join('');
}
function volby(p, v0) {
  const o1 = [...new Set(p.varianty.map(v => v.o1))], o2 = [...new Set(p.varianty.map(v => v.o2))];
  const ruzneCeny = new Set(o1.map(o => p.varianty.find(v => v.o1 === o).cena)).size > 1;
  let h = '';
  if (o1.length > 1) h += `<fieldset class="v-o1"><legend>${esc(p.l1)}</legend><div class="v-radky${ruzneCeny ? ' v-ceny' : ''}">${o1.map(o => { const v = p.varianty.find(x => x.o1 === o); return `<label><input type="radio" name="o1" value="${esc(o)}"${o === v0.o1 ? ' checked' : ''}><span class="v-radek"><b>${tx(o)}</b><span data-cena-o1${ruzneCeny ? '' : ' hidden'}>${dvojiCena(v)}</span></span></label>`; }).join('')}</div></fieldset>`;
  if (p.kat === 'zanovni' && stupne[stupen(v0)]) h += `<p class="v-stav"><span data-stav-veta>${tx(stupne[stupen(v0)].veta)}</span> <a href="#stavy">Co přesně stavy znamenají</a></p>`;
  if (o2.length > 1) h += `<fieldset class="v-o2"><legend>${esc(p.l2)}: <b data-nazev-o2>${tx(v0.o2)}</b></legend><div class="v-dlazdice">${o2.map(b => { const v = p.varianty.find(x => x.o1 === v0.o1 && x.o2 === b), w = v || p.varianty.find(x => x.o2 === b); return `<label${v ? '' : ' hidden'}><input type="radio" name="o2" value="${esc(b)}"${b === v0.o2 ? ' checked' : ''}${v ? '' : ' disabled'}><span class="v-dl" style="--pl:${jeTelefon(p) ? plocha(w.hex) : 'var(--duzina)'}"><img src="${obr(w.img)}" width="64" height="72" alt=""><span class="vh">${esc(b)}</span></span></label>`; }).join('')}</div></fieldset>`;
  const pevne = [[o1, p.l1], [o2, p.l2]].filter(([o]) => o.length === 1 && !/^standard$/i.test(o[0])).map(([o, l]) => `${esc(l)}: <b>${tx(o[0])}</b>`);
  if (pevne.length) h += `<p class="v-pevne">${pevne.join('<br>')}</p>`;
  return h;
}
/** Měsíční splátka pod cenou telefonu, jen když jsou splátky v configu zapnuté a všechny varianty dosáhnou na limit. */
const naSplatky = (p, v0, cfg) => {
  const s = cfg.platba.find(x => x.id === 'splatky');
  if (!s || !jeTelefon(p) || p.varianty.some(v => v.akce < s.od)) return '';
  const n = Math.max(...s.pocty);
  return m('splatky', `<p class="n-splatky" data-splatky="${n}">nebo ${n}${N}×${N}<b>${dvojiCena(v0, n)}</b> bez${N}navýšení, RPSN${N}0${N}%</p>`);
};
function nakup(p, v0, cfg) {
  const tel = jeTelefon(p);
  return `<form class="nakup" id="nakup" onsubmit="return false">
${volby(p, v0)}
<div class="n-cena"><p class="${tel ? 'cenovka' : 'n-castka'}" data-cena>${cena(v0, { velka: true })}</p><p class="stitek stitek-akce v-akci" data-sleva>−${pc(v0.id, 'sleva', p.sleva)}${N}%</p></div>
${naSplatky(p, v0, cfg)}<p class="n-30 v-akci" data-n30>Sleva se počítá z${N}běžné ceny <span data-cena30>${pc(v0.id, 'cena', v0.cena)}</span>${cfg.ukazka ? `. V${N}ukázkovém obchodě je orientační, <a href="vyprodej.html#jak-h">tady je vysvětlení</a>` : ''}. ${esc(cfg.akce.nazev)} trvá ${esc(cfg.akce.termin)}</p>
<div class="n-akce"><div class="ks" role="group" aria-label="Počet kusů"><button type="button" data-ks-min aria-label="Ubrat kus">${ikona('minus')}</button><input id="ks" type="number" inputmode="numeric" min="1" max="${Math.max(1, v0.sklad)}" value="1" aria-label="Počet kusů"><button type="button" data-ks-plus aria-label="Přidat kus">${ikona('plus')}</button></div>
<button type="button" class="tl${tel ? ' tl-lim' : ''} n-koupit" data-koupit${v0.sklad ? '' : ' disabled'}><span data-koupit-text>Do košíku</span></button></div>
<p class="n-sklad" data-sklad role="status">${v0.sklad ? 'Skladem' : 'Tahle varianta teď skladem není.'}</p>
<div class="n-ulozit"><button type="button" data-oblibit="${p.slug}" aria-pressed="false">${ikona('srdce')}Uložit do oblíbených</button>${tel ? `<button type="button" data-srovnat="${p.slug}" aria-pressed="false">${ikona('vahy')}Přidat do porovnání</button>` : ''}</div>
</form>`;
}
/** U telefonů samostatný pruh pod úvodem, u příslušenství pod tlačítkem. */
function doruceni(p, v0, cfg) {
  const tel = jeTelefon(p);
  const obaly = (id, html) => `<!--m:${id}@${p.slug}-->${html}<!--/m-->`;
  const bezne = `<div class="n-info${tel ? ' obal n-pruh' : ''}"><h2>Doručení a${N}vrácení</h2><ul class="n-doprava">${dopravaRadky(v0, cfg)}</ul>
<div><p>Od ${mc('limit', cfg.dopravaZdarmaOd)} vozíme zdarma. Na rozmyšlenou máte <a href="vraceni.html">${cfg.vraceniDnu}${N}dnů</a>, záruku a${N}opravy popisuje <a href="reklamace.html">reklamační stránka</a>.</p></div></div>`;
  if (!tel) return bezne;
  // telefon nad limitem v každé variantě: stačí názvy a lhůty, cena dopravy je vždy nula. Která podoba platí, vybere server podle cen ze správy.
  const zdarma = `<div class="n-info obal n-pruh"><h2>Doprava zdarma, ${cfg.vraceniDnu}${N}dní na vrácení</h2>
<ul class="n-doprava">${cfg.doprava.map(x => m(x.id, `<li><b>${tx(x.nazev)}</b><span>${popisZpusobu(x)}</span></li>`)).join('')}</ul>
<p class="n-odkazy"><a href="vraceni.html">Jak zboží vrátit</a><a href="${p.kat === 'zanovni' ? 'reklamace.html#doba' : 'reklamace.html'}">Záruka ${p.kat === 'zanovni' ? `12${N}měsíců` : `2${N}roky`}</a><a href="vykup.html">Výkup starého telefonu</a></p></div>`;
  return obaly('zdarma', zdarma) + obaly('placena', bezne);
}
const foto = (p, v0) => `<button type="button" class="f-zvetsit" data-zvetsit aria-haspopup="dialog" aria-label="Zvětšit fotku"><img data-foto src="${obr(v0.img, 800)}" width="800" height="${jeTelefon(p) ? 970 : 800}" alt="${esc(p.nazev)}, ${esc(v0.o2.toLowerCase())}" fetchpriority="high"><span class="f-lupa">${ikona('lupa')}Zvětšit</span></button>`;

function doplnky(p, vse) {
  const n = nabidka(p, vse); if (!n.length) return '';
  return `<section class="dop plocha-sv" aria-labelledby="dop-h"><div class="obal dop-in">
<div class="dop-l"><h2 id="dop-h">Co k${N}němu sedí</h2><p>Vybrali jsme jen kousky, které na ${tx(model(p))} pasují. Zaškrtněte, co chcete, a${N}do košíku půjde všechno najednou.</p>
<div class="dop-soucet"><p><span data-sada-text>Zatím jen telefon</span><strong data-sada-cena></strong></p><button type="button" class="tl" data-koupit><span data-koupit-text>Do košíku</span></button></div></div>
<ul class="dop-seznam">${n.map(({ d, v }) => {
    const l = new Set(v.map(x => x.o2)).size > 1 ? 'o2' : 'o1', vic = v.length > 1;
    const idc = `dop-${d.slug}`, jiny = naModel(d) && v[0].o1 !== model(p);
    const pozn = jiny ? `Prodává se jako sklo pro ${v[0].o1}, podle výrobce sedí i sem.` : proc[d.slug] || '';
    return sZbozim(d.slug, `<li><input type="checkbox" id="${idc}" data-doplnek="${esc(v[0].id)}"><label class="dop-foto" for="${idc}" aria-hidden="true"><img src="${obr(v[0].img)}" width="72" height="72" alt="" loading="lazy"></label><label class="dop-nazev" for="${idc}">${tx(d.nazev)}</label><p class="dop-cena" data-dop-cena>${cena(v[0])}</p>
<div class="dop-pod">${vic ? `<label class="dop-sel"><span class="vh">${esc(l === 'o2' ? d.l2 : d.l1)}, ${esc(d.nazev)}</span><select>${v.map(x => `<option value="${esc(x.id)}">${tx(x[l])}</option>`).join('')}</select></label>` : ''}${pozn ? `<span class="dop-pozn">${tx(pozn)}</span>` : ''}<a href="${d.url}#${klic(v[0])}">Detail<span class="vh">, ${esc(d.nazev)}</span></a></div></li>`);
  }).join('')}</ul></div></section>`;
}
const odst = t => pole(Array.isArray(t) ? t : String(t ?? '').split(/\n{2,}/)).filter(Boolean).map(x => `<p>${tx(x)}</p>`).join('');
/** Text, který jde přepsat ve správě. Značky server při vydání odstraní. */
const znak = (p, klic, html) => `<!--p:${p.slug}|${klic}-->${html}<!--/p-->`;
function texty(p, v0) {
  const ne = pole(p.odstavce).find(x => x && x.t && /nedoporučili/i.test(x.h || ''));
  // Popis stupňů stavu u zánovních ukazuje samostatná sekce, dvakrát to číst nikdo nechce
  const o = pole(p.odstavce).filter(x => x && x.t && x !== ne && !(p.kat === 'zanovni' && /prodáváme\s+dva\s+stupně/i.test(x.t)));
  if (!p.perex && !o.length) return '';
  const uvod = p.perex ? znak(p, 'perex', `<p class="perex">${tx(p.perex)}</p>`) : '', telo = o.map(x => znak(p, pole(p.odstavce).indexOf(x), `${x.h ? `<h2>${tx(x.h)}</h2>` : ''}${odst(x.t)}`)).join('\n');
  const komu = p.proKoho || ne ? `<div class="prokoho">${p.proKoho ? znak(p, 'proKoho', `<div><h2>Komu sedne</h2>${odst(p.proKoho)}</div>`) : ''}${ne ? znak(p, pole(p.odstavce).indexOf(ne), `<div><h2>${tx(ne.h)}</h2>${odst(ne.t)}</div>`) : ''}</div>` : '';
  return `<section class="cteni sekce${jeTelefon(p) ? ' cteni-tel' : ' cteni-pris'}"><div class="obal cteni-in">${jeTelefon(p) ? `<div class="cteni-t">${uvod}${telo}${komu}</div>` : `<div>${uvod}${komu}</div><div class="cteni-t">${telo}</div>`}</div>
${jeTelefon(p) ? `<div class="cteni-f" data-pl style="--pl:${plocha(v0.hex)}" aria-hidden="true"><img data-foto src="${obr(v0.img, 800)}" width="800" height="970" alt="" loading="lazy"></div>` : ''}</section>`;
}
function parametry(p) {
  const g = pole(p.parametry).filter(x => Array.isArray(x) && pole(x[1]).length);
  if (!g.length) return '';
  return `<section class="sekce par" aria-labelledby="par-h"><div class="obal"><h2 id="par-h">Parametry</h2><div class="par-m${g.length > 3 ? ' par-dva' : ''}">${g.map(([n, r]) => `<div class="par-sk"><h3>${tx(n)}</h3><table><tbody>${r.map(([a, b]) => `<tr><th scope="row">${tx(a)}</th><td>${tx(b)}</td></tr>`).join('')}</tbody></table></div>`).join('')}</div></div></section>`;
}
function baleni(p) {
  const neni = /^není v balení:?\s*/i, velke = t => t.charAt(0).toUpperCase() + t.slice(1);
  const b = pole(p.baleni).filter(x => !neni.test(x)), ne = pole(p.baleni).filter(x => neni.test(x)).map(x => velke(x.replace(neni, ''))), v = vyhrady(p);
  if (!b.length && !ne.length && !v.length) return '';
  const sez = (h, x, c = '') => (x.length ? `<div${c}><h2>${h}</h2><ul>${x.map(y => `<li>${tx(y)}</li>`).join('')}</ul></div>` : '');
  return `<section class="sekce bal"><div class="obal bal-in">${sez('V krabici najdete', b)}${ne.length ? `<div><h2>V${N}krabici není</h2><p>${ne.map(tx).join('. ')}.</p></div>` : ''}${sez('S čím počítat', v)}</div></section>`;
}
function sediNa(p, vse) {
  const t = vse.filter(x => jeTelefon(x) && sediVarianty(p, x).length);
  if (!t.length) return '';
  const nove = t.filter(x => x.kat === 'iphony'), zan = t.filter(x => x.kat === 'zanovni');
  return `<section class="sedi plocha-sv" aria-labelledby="sedi-h"><div class="obal"><h2 id="sedi-h">${naModel(p) ? 'Na který telefon sedí' : 'S čím funguje'}</h2>
${nove.length ? `<ul class="sedi-s">${nove.map(x => `<li><a href="${x.url}"><img src="${obr(x.foto)}" width="96" height="116" alt="" loading="lazy">${tx(x.nazev)}</a></li>`).join('')}</ul>` : ''}
${zan.length ? `<p>Ze zánovních: ${zan.map(x => `<a href="${x.url}">${tx(model(x))}</a>`).filter((x, i, a) => a.indexOf(x) === i).join(', ')}.</p>` : ''}
${naModel(p) ? '<p class="poznamka">Na telefony mimo tenhle seznam nesedí, liší se výřezem fotoaparátu nebo velikostí displeje. Svůj model najdete v Nastavení pod Obecné a Informace.</p>' : ''}</div></section>`;
}
// Zánovní: první část o1 je stupeň stavu („Jako nový · 256 GB“).
const stupne = {
  'Jako nový': { veta: 'Bez stop, které byste při držení v ruce viděli.', body: ['Na displeji ani na těle nevidíte při běžném držení v ruce žádné stopy.', 'Berte ho, když nosíte telefon bez krytu nebo ho kupujete jako dárek.'] },
  'Běžné stopy': { veta: 'Vlasové škrábance na rámu nebo na zádech, jinak stejný.', body: ['Vlasové škrábance na rámu nebo na zádech, případně oděrka kolem konektoru.', 'Berte ho, když stejně nasadíte kryt. Pod ním stopy neuvidíte.'] },
};
const stupen = v => String(v.o1).split(' · ')[0];
function stavy(p) {
  const s = [...new Set(p.varianty.map(stupen))].filter(x => stupne[x]);
  if (!s.length) return '';
  return `<section class="stavy" id="stavy" aria-labelledby="stavy-h"><div class="obal"><div class="sekce-hl"><h2 id="stavy-h">Co znamená ${s.map(x => `„${tx(x)}“`).join(` a${N}`)}</h2></div>
<div class="stavy-t">${s.map(x => `<div data-stupen="${esc(x)}"><h3>${tx(x)}</h3><ul>${stupne[x].body.map(y => `<li>${tx(y)}</li>`).join('')}</ul></div>`).join('')}</div>
<p class="stavy-p">${tx('Funkčně jsou oba stupně stejné, rozdíl v ceně je jen za vzhled. Prasklé sklo, promáčknutý rám ani vadný displej neprodáváme v žádném z nich. Kapacitu baterie měříme u každého kusu a číslo dostanete napsané v protokolu.')}</p></div></section>`;
}

function souvisi(p, vse) {
  const s = pole(p.souvisi).map(x => vse.find(y => y.slug === x)).filter(x => x && x !== p && (!jeTelefon(p) || jeTelefon(x))); // příslušenství k telefonu už je v nabídce výš
  const zbytek = vse.filter(x => x !== p && !s.includes(x) && (jeTelefon(p) ? x.kat === p.kat || (p.kat === 'zanovni' && x.nazev === model(p)) : x.kat === 'prislusenstvi'));
  const i = vse.indexOf(p); zbytek.sort((a, b) => Math.abs(vse.indexOf(a) - i) - Math.abs(vse.indexOf(b) - i));
  const v = [...new Set([...s, ...zbytek])].slice(0, 4);
  return v.length ? `<section class="sekce"><div class="obal"><div class="sekce-hl"><h2>${jeTelefon(p) ? 'Podívejte se i na tyhle' : 'Z příslušenství ještě'}</h2></div><div class="mrizka">${v.map(x => karta(x)).join('')}</div></div></section>` : '';
}

/** Zánovní bez vlastních textů si parametry půjčí od stejného nového modelu, telefon je to tentýž. */
const sParametry = (p, vse) => {
  if (p.kat !== 'zanovni') return p;
  const novy = vse.find(x => x.kat === 'iphony' && x.nazev === model(p)) || {};
  return { ...p, parametry: pole(p.parametry).length ? p.parametry : novy.parametry, baleni: pole(p.baleni).length ? p.baleni : ['Telefon', 'Kabel USB-C'] };
};
/** Detail začíná nejlevnější skladovou variantou (nejraději té barvy, co je na kartě), aby cena seděla s kartou. */
const vychozi = p => {
  const sklad = p.varianty.filter(v => v.sklad > 0);
  return [sklad.filter(v => v.img === p.foto), sklad, p.varianty].find(a => a.length).reduce((a, b) => (b.cena < a.cena ? b : a));
};
export default ({ produkty, cfg }) => produkty.map(p => {
  const tel = jeTelefon(p), q = sParametry(p, produkty), v0 = vychozi(p), k = cfg.kategorie[p.kat];
  const nadpis = `<h1>${tx(p.nazev)}</h1><p class="n-claim" data-t="${p.slug}">${tx(p.claim)}</p>`;
  const html = `${tel
    ? `<div class="hrdina"><div class="h-plocha" data-pl style="--pl:${plocha(v0.hex)}">${foto(p, v0)}</div><div class="h-panel plocha">${nadpis}${nakup(p, v0, cfg)}</div></div>${doruceni(p, v0, cfg)}`
    : `<div class="obal pris"><div class="p-foto">${foto(p, v0)}</div><div class="p-panel">${nadpis}${nakup(p, v0, cfg)}${doruceni(p, v0, cfg)}</div></div>`}
${p.kat === 'zanovni' ? stavy(p) : ''}${tel ? texty(p, v0) + doplnky(p, produkty) : texty(p, v0) + sediNa(p, produkty)}
${parametry(q)}${baleni(q)}${souvisi(p, produkty)}
<div class="lista" id="lista"><p><span data-lista-text>${tx(v0.o1)}</span><strong data-lista-cena>${dvojiCena(v0)}</strong></p><button type="button" class="tl" data-koupit${v0.sklad ? '' : ' disabled'}><span data-koupit-text>Do košíku</span></button></div>
<dialog class="lupa" id="lupa" aria-label="Zvětšená fotka"><div class="lupa-hl"><p data-lupa-text></p><button type="button" data-lupa-krok="-1" aria-label="Předchozí barva">${ikona('sipka')}</button><button type="button" data-lupa-krok="1" aria-label="Další barva">${ikona('sipka')}</button><button type="button" data-lupa-zoom aria-pressed="false">${ikona('plus')}${ikona('minus')}<span>Přiblížit</span></button><button type="button" data-lupa-zavrit aria-label="Zavřít">${ikona('krizek')}</button></div><div class="lupa-pl" tabindex="0" role="group" aria-label="Fotka, posouvá se šipkami"><img data-lupa-foto alt="" width="800" height="970"></div></dialog>
<script type="application/json" id="produkt-data">${JSON.stringify({ slug: p.slug, v0: v0.id, tel, plochy: p.varianty.map(v => plocha(v.hex)), stavy: p.kat === 'zanovni' ? Object.fromEntries(Object.entries(stupne).map(([k, x]) => [k, x.veta])) : undefined })}</script>`;
  return {
    file: p.url, html, nav: k.url, css: ['produkt'], js: ['produkt'], body: `s-listou ${tel ? 'detail-tel' : 'detail-pris'}`,
    title: `${p.nazev}${p.kat === 'zanovni' && !/zánovní/i.test(p.nazev) ? ' zánovní' : ''} | ${cfg.znacka.nazev}`,
    desc: `${p.nazev}. ${p.claim} Vrácení do ${cfg.vraceniDnu} dnů.`,
    crumbs: [[k.nazev, k.url], [p.nazev]],
  };
});
