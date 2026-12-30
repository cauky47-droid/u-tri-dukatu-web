// Detail spotřebiče: bílé rozvržení, volba varianty, množství, zvětšení fotky, parametry, spodní lišta.
import { esc, kc, pc, sZbozim, m, mc, popisZpusobu, obr, cena, karta, ikona, tx, splatka } from '../lib/html.mjs';
import { montaz } from '../config.mjs';

const N = '\u00a0';
const pole = x => (Array.isArray(x) ? x : []);
const bezDia = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const klic = v => bezDia(`${v.o1} ${v.o2}`).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const jeRozbalene = p => p.kat === 'rozbalene';

// ---------- stavy rozbalených ----------
const STAV = {
  'Rozbaleno': { veta: 'Nový kus z\u00a0rozbaleného balení, plně funkční.', body: ['Vrácené nebo přebalené zboží. Krabice byla otevřená nebo chybí originální fólie.', 'Spotřebič je nový a nepoužitý, jen ho neprodáváme jako zcela nerozbalený.'] },
  'Předváděcí kus': { veta: 'Stál na prodejně jako vzorek, funkčně v\u00a0pořádku.', body: ['Vystavený kus z\u00a0prodejny. Může mít drobné stopy po manipulaci nebo otisky.', 'Prošel kontrolou, všechno funguje. Cena je nižší za vzhled, ne za funkci.'] },
};
const stav = v => String(v.o1).split(' · ')[0];

// ---------- kousky stránky ----------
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
  if (jeRozbalene(p) && STAV[stav(v0)]) h += `<p class="v-stav"><span data-stav-veta>${tx(STAV[stav(v0)].veta)}</span> <a href="#stavy">Co stavy znamenají</a></p>`;
  if (o2.length > 1) h += `<fieldset class="v-o2"><legend>${esc(p.l2)}: <b data-nazev-o2>${tx(v0.o2)}</b></legend><div class="v-dlazdice">${o2.map(b => { const v = p.varianty.find(x => x.o1 === v0.o1 && x.o2 === b), w = v || p.varianty.find(x => x.o2 === b); return `<label${v ? '' : ' hidden'}><input type="radio" name="o2" value="${esc(b)}"${b === v0.o2 ? ' checked' : ''}${v ? '' : ' disabled'}><span class="v-dl"><img src="${obr(w.img)}" width="64" height="64" alt=""><span class="vh">${esc(b)}</span></span></label>`; }).join('')}</div></fieldset>`;
  const pevne = [[o1, p.l1], [o2, p.l2]].filter(([o]) => o.length === 1).map(([o, l]) => `${esc(l)}: <b>${tx(o[0])}</b>`);
  if (pevne.length) h += `<p class="v-pevne">${pevne.join('<br>')}</p>`;
  return h;
}
/** Měsíční splátka pod cenou, jen když jsou splátky zapnuté a cena dosáhne na limit. */
const naSplatky = (p, v0, cfg) => {
  const s = cfg.platba.find(x => x.id === 'splatky');
  if (!s || p.varianty.some(v => v.akce < s.od)) return '';
  const n = Math.max(...s.pocty);
  return m('splatky', `<p class="n-splatky" data-splatky="${n}">nebo ${n}${N}×${N}<b>${dvojiCena(v0, n)}</b> bez${N}navýšení, RPSN${N}0${N}%</p>`);
};
const enBadge = p => p.energie ? `<span class="n-en en-${String(p.energie)[0]}" title="Energetická třída">${esc(p.energie)}</span>` : '';
function nakup(p, v0, cfg) {
  return `<form class="nakup" id="nakup" onsubmit="return false">
${volby(p, v0)}
<div class="n-cena"><p class="n-castka" data-cena>${cena(v0, { velka: true })}</p>${enBadge(p)}<p class="stitek stitek-akce v-akci" data-sleva>−${pc(v0.id, 'sleva', p.sleva)}${N}%</p></div>
${naSplatky(p, v0, cfg)}<p class="n-30 v-akci" data-n30>Sleva se počítá z${N}běžné ceny <span data-cena30>${pc(v0.id, 'cena', v0.cena)}</span>${cfg.ukazka ? `. V${N}ukázkovém obchodě je orientační, <a href="vyprodej.html#jak-h">tady je vysvětlení</a>` : ''}. ${esc(cfg.akce.nazev)} trvá ${esc(cfg.akce.termin)}</p>
<div class="n-akce"><div class="ks" role="group" aria-label="Počet kusů"><button type="button" data-ks-min aria-label="Ubrat kus">${ikona('minus')}</button><input id="ks" type="number" inputmode="numeric" min="1" max="${Math.max(1, v0.sklad)}" value="1" aria-label="Počet kusů"><button type="button" data-ks-plus aria-label="Přidat kus">${ikona('plus')}</button></div>
<button type="button" class="tl n-koupit" data-koupit${v0.sklad ? '' : ' disabled'}><span data-koupit-text>Do košíku</span></button></div>
<p class="n-sklad" data-sklad role="status">${v0.sklad ? 'Skladem' : 'Tahle varianta teď skladem není.'}</p>
<div class="n-ulozit"><button type="button" data-oblibit="${p.slug}" aria-pressed="false">${ikona('srdce')}Uložit do oblíbených</button></div>
</form>`;
}
function doruceni(p, v0, cfg) {
  const zaMontaz = montaz[p.kat] || 0;
  return `<div class="n-info"><h2>Doručení, odvoz a${N}vrácení</h2><ul class="n-doprava">${dopravaRadky(v0, cfg)}</ul>
<div><p>Od ${mc('limit', cfg.dopravaZdarmaOd)} vozíme zdarma. Starý spotřebič <a href="odvoz.html">odvezeme zdarma</a> při dovozu nového.${zaMontaz ? ` Montáž a zapojení za ${kc(zaMontaz)}.` : ''} Na rozmyšlenou máte <a href="vraceni.html">${cfg.vraceniDnu}${N}dnů</a>, záruku a${N}opravy popisuje <a href="reklamace.html">reklamační stránka</a>.</p></div></div>`;
}
const foto = (p, v0) => `<button type="button" class="f-zvetsit" data-zvetsit aria-haspopup="dialog" aria-label="Zvětšit fotku"><img data-foto src="${obr(v0.img, 800)}" width="800" height="800" alt="${esc(p.nazev)}" fetchpriority="high"><span class="f-lupa">${ikona('lupa')}Zvětšit</span></button>`;

const odst = t => pole(Array.isArray(t) ? t : String(t ?? '').split(/\n{2,}/)).filter(Boolean).map(x => `<p>${tx(x)}</p>`).join('');
const znak = (p, klic, html) => `<!--p:${p.slug}|${klic}-->${html}<!--/p-->`;
function texty(p) {
  const o = pole(p.odstavce).filter(x => x && x.t);
  if (!p.perex && !o.length && !p.proKoho) return '';
  const uvod = p.perex ? znak(p, 'perex', `<p class="perex">${tx(p.perex)}</p>`) : '';
  const telo = o.map(x => znak(p, pole(p.odstavce).indexOf(x), `${x.h ? `<h2>${tx(x.h)}</h2>` : ''}${odst(x.t)}`)).join('\n');
  const komu = p.proKoho ? znak(p, 'proKoho', `<div class="prokoho"><div><h2>Komu sedne</h2>${odst(p.proKoho)}</div></div>`) : '';
  return `<section class="cteni sekce cteni-pris"><div class="obal cteni-in"><div>${uvod}${komu}</div><div class="cteni-t">${telo}</div></div></section>`;
}
function parametry(p) {
  const g = pole(p.parametry).filter(x => Array.isArray(x) && pole(x[1]).length);
  if (!g.length) return '';
  return `<section class="sekce par" aria-labelledby="par-h"><div class="obal"><h2 id="par-h">Parametry</h2><div class="par-m${g.length > 1 ? ' par-dva' : ''}">${g.map(([n, r]) => `<div class="par-sk"><h3>${tx(n)}</h3><table><tbody>${r.map(([a, b]) => `<tr><th scope="row">${tx(a)}</th><td>${tx(b)}</td></tr>`).join('')}</tbody></table></div>`).join('')}</div></div></section>`;
}
function stavySekce(p) {
  if (!jeRozbalene(p)) return '';
  const s = [...new Set(p.varianty.map(stav))].filter(x => STAV[x]);
  if (!s.length) return '';
  return `<section class="stavy" id="stavy" aria-labelledby="stavy-h"><div class="obal"><div class="sekce-hl"><h2 id="stavy-h">Co znamená ${s.map(x => `„${tx(x)}“`).join(` a${N}`)}</h2></div>
<div class="stavy-t">${s.map(x => `<div data-stupen="${esc(x)}"><h3>${tx(x)}</h3><ul>${STAV[x].body.map(y => `<li>${tx(y)}</li>`).join('')}</ul></div>`).join('')}</div>
<p class="stavy-p">${tx('Funkčně je spotřebič v\u00a0pořádku, nižší cena je za vzhled nebo za otevřené balení. Záruka i\u00a0právo na vrácení platí stejně jako u\u00a0nového zboží.')}</p></div></section>`;
}
function souvisi(p, vse) {
  const zbytek = vse.filter(x => x !== p && x.kat === p.kat && !jeRozbalene(x));
  const i = vse.indexOf(p); zbytek.sort((a, b) => Math.abs(vse.indexOf(a) - i) - Math.abs(vse.indexOf(b) - i));
  const v = zbytek.slice(0, 4);
  return v.length ? `<section class="sekce"><div class="obal"><div class="sekce-hl"><h2>Podívejte se i na tyhle</h2></div><div class="mrizka">${v.map(x => karta(x)).join('')}</div></div></section>` : '';
}
/** Rozbalené bez vlastních parametrů si je půjčí od základního modelu. */
const sParametry = (p, vse) => {
  if (!jeRozbalene(p) || pole(p.parametry).length) return p;
  const z = vse.find(x => x.slug === p.zaklad) || {};
  return { ...p, parametry: z.parametry };
};
const vychozi = p => {
  const sklad = p.varianty.filter(v => v.sklad > 0);
  return [sklad.filter(v => v.img === p.foto), sklad, p.varianty].find(a => a.length).reduce((a, b) => (b.cena < a.cena ? b : a));
};
export default ({ produkty, cfg }) => produkty.map(p => {
  const q = sParametry(p, produkty), v0 = vychozi(p), k = cfg.kategorie[p.kat];
  const nadpis = `<p class="n-znacka">${esc(p.znacka)} · ${esc(p.typ)}</p><h1>${tx(p.nazev)}</h1><p class="n-claim" data-t="${p.slug}">${tx(p.claim)}</p>`;
  const html = `<div class="obal pris"><div class="p-foto">${foto(p, v0)}</div><div class="p-panel">${nadpis}${nakup(p, v0, cfg)}${doruceni(p, v0, cfg)}</div></div>
${stavySekce(p)}${texty(p)}
${parametry(q)}${souvisi(p, produkty)}
<div class="lista" id="lista"><p><span data-lista-text>${tx(v0.o1)}</span><strong data-lista-cena>${dvojiCena(v0)}</strong></p><button type="button" class="tl" data-koupit${v0.sklad ? '' : ' disabled'}><span data-koupit-text>Do košíku</span></button></div>
<dialog class="lupa" id="lupa" aria-label="Zvětšená fotka"><div class="lupa-hl"><p data-lupa-text></p><button type="button" data-lupa-zoom aria-pressed="false">${ikona('plus')}${ikona('minus')}<span>Přiblížit</span></button><button type="button" data-lupa-zavrit aria-label="Zavřít">${ikona('krizek')}</button></div><div class="lupa-pl" tabindex="0" role="group" aria-label="Fotka"><img data-lupa-foto alt="" width="800" height="800"></div></dialog>
<script type="application/json" id="produkt-data">${JSON.stringify({ slug: p.slug, v0: v0.id, tel: false, plochy: p.varianty.map(() => '#fff'), stavy: jeRozbalene(p) ? Object.fromEntries(Object.entries(STAV).map(([k, x]) => [k, x.veta])) : undefined })}</script>`;
  return {
    file: p.url, html, nav: k.url, css: ['produkt'], js: ['produkt'], body: 's-listou detail-pris',
    title: `${p.nazev} | ${cfg.znacka.nazev}`,
    desc: `${p.nazev}. ${p.claim} Vrácení do ${cfg.vraceniDnu} dnů.`,
    crumbs: [[k.nazev, k.url], [p.nazev]],
  };
});
