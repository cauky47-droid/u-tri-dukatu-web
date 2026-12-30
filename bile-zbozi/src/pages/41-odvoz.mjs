// Doprava, montáž a odvoz starého spotřebiče. Informační stránka, čísla bere z configu.
import { esc, kc, ikona, m, mc } from '../lib/html.mjs';
import { nb } from './40-poradna.mjs';
import { doprava, montaz, dopravaZdarmaOd, vraceniDnu, kategorie } from '../config.mjs';

const N = '\u00a0';
const sluzba = (ik, h, t) => `<article class="od-sluzba"><span class="od-ik">${ikona(ik)}</span><div><h3>${h}</h3><p>${t}</p></div></article>`;

export default ({ cfg }) => {
  const mont = Object.entries(montaz).filter(([, c]) => c > 0).map(([k, c]) => [kategorie[k]?.nazev || k, c]);
  const html = `<section class="od-hero plocha-sv"><div class="obal od-hero-in"><div><h1>Doprava, montáž a${N}odvoz</h1><p>Velký spotřebič nevozíme jako balík. Dovezeme ho až k${N}vám, zapojíme a${N}starý odvezeme. Tady je, jak to funguje a${N}co co stojí.</p></div><span class="od-hero-ik" aria-hidden="true">${ikona('odvoz')}</span></div></section>

<section class="obal sekce"><div class="sekce-hl"><h2>Tři kroky, jeden termín</h2></div><div class="od-sluzby">
${sluzba('odvoz', 'Dovoz až domů', `Vybereme den, pošleme SMS s${N}hodinovým oknem. Do${N}3${N}pracovních dnů, u${N}skladových kusů i${N}dřív. S${N}vynosem doneseme spotřebič až na místo, i${N}do${N}patra.`)}
${sluzba('sporak', 'Montáž a zapojení', `Pračku, myčku i${N}troubu připojíme a${N}vyzkoušíme. Spotřebič po nás zůstane funkční a${N}uklizený. Volně stojící lednici a${N}mikrovlnku stačí zapojit do${N}zásuvky, ty montáž nepotřebují.`)}
${sluzba('odvoz', 'Odvoz starého', `Starý spotřebič naložíme a${N}odvezeme k${N}ekologické likvidaci. Zdarma a${N}rovnou při dovozu nového, jen ho před námi odpojte a${N}vyprázdněte.`)}
</div></section>

<section class="obal sekce"><div class="sekce-hl"><h2>Co co stojí</h2><p>Od ${mc('limit', dopravaZdarmaOd)} vozíme zdarma, většina velkých spotřebičů tím projde. O${N}montáž si napište do${N}poznámky v${N}objednávce, cenu vám potvrdíme předem.</p></div>
<div class="tab"><table><thead><tr><th scope="col">Služba</th><th scope="col">Cena</th></tr></thead><tbody>
${doprava.map(d => m(d.id, `<tr><th scope="row">${esc(d.nazev)}<small>${esc(d.popis)}</small></th><td>${mc(d.id, d.cena)}${d.cena ? `<small>zdarma od ${mc('limit', dopravaZdarmaOd)}</small>` : ''}</td></tr>`)).join('')}
${mont.map(([n, c]) => `<tr><th scope="row">Montáž a zapojení<small>${esc(n)}</small></th><td>${kc(c)}</td></tr>`).join('')}
<tr><th scope="row">Odvoz a ekolikvidace starého<small>při dovozu nového</small></th><td>zdarma</td></tr>
</tbody></table></div>
<p class="poznamka">${cfg.ukazka ? 'Ceny jsou orientační, ukázkový obchod nic nedoručí ani nemontuje.' : 'Cenu dopravy uvidíte v košíku, cenu montáže potvrdíme dřív, než přijedeme.'}</p></section>

<section class="plocha-sv od-priprava"><div class="obal"><h2>Než dorazíme</h2><div class="proza">
<ul>
<li><strong>Změřte dveře a${N}cestu.</strong> Lednice ani pračka nejsou úzké. Ověřte si šířku dveří, zatáček a${N}výtahu.</li>
<li><strong>Uvolněte místo.</strong> Starý spotřebič odpojte, vyprázdněte a${N}rozmrazte. Lednici nechte den předem vypnutou, ať neteče.</li>
<li><strong>Přívody.</strong> U${N}pračky a${N}myčky je potřeba přívod vody, odpad a${N}zásuvka do${N}dosahu. U${N}sporáku pozor na${N}plyn, ten připojuje jen revizní technik.</li>
</ul>
<p>Spotřebič po dovozu nechte před zapnutím pár hodin stát, hlavně lednici po převozu naležato. Na${N}rozmyšlenou máte ${vraceniDnu}${N}dnů, viz ${'<a href="vraceni.html">vrácení zboží</a>'}.</p>
</div></div></section>

<section class="obal od-konec"><h2>Kam dál</h2><ul class="od-odkazy">
<li><a href="doprava-a-platba.html">Doprava a${N}platba podrobně${ikona('sipka')}</a></li>
<li><a href="pracky.html">Vybrat pračku${ikona('sipka')}</a></li>
<li><a href="caste-dotazy.html">Časté dotazy${ikona('sipka')}</a></li>
</ul></section>`;
  return [{ file: 'odvoz.html', title: `Doprava, montáž a odvoz starého spotřebiče | ${cfg.znacka.nazev}`, desc: 'Jak dovážíme velké spotřebiče, co obnáší montáž a zapojení a jak zdarma odvezeme starý kus. Ceny a příprava před dovozem.', css: ['poradna', 'odvoz'], body: 'str-odvoz', crumbs: [['Doprava, montáž a odvoz']], html: nb(html) }];
};
