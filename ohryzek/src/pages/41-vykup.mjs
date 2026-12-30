// Výkup: kalkulačka orientační ceny. Sazby jsou jen tady, skript i tabulka na stránce čtou stejná data.
import { esc, kc, obr, ikona, sVykup } from '../lib/html.mjs';
import { nb } from './40-poradna.mjs';

// [model, { úložiště: cena za telefon bez vad v Kč }]
export const cenik = [
  ['iPhone 17 Pro Max', { '256 GB': 24000, '512 GB': 26500, '1 TB': 29000, '2 TB': 32000 }],
  ['iPhone 17 Pro', { '256 GB': 20500, '512 GB': 22900, '1 TB': 25500 }],
  ['iPhone 17', { '256 GB': 15500, '512 GB': 17000 }],
  ['iPhone Air', { '256 GB': 13500, '512 GB': 15000, '1 TB': 16500 }],
  ['iPhone 16 Pro Max', { '256 GB': 17500, '512 GB': 19000, '1 TB': 20500 }],
  ['iPhone 16 Pro', { '128 GB': 14500, '256 GB': 15500, '512 GB': 17000, '1 TB': 18000 }],
  ['iPhone 16 Plus', { '128 GB': 12000, '256 GB': 13000, '512 GB': 14000 }],
  ['iPhone 16', { '128 GB': 11000, '256 GB': 12000, '512 GB': 13000 }],
  ['iPhone 16e', { '128 GB': 7800, '256 GB': 8600, '512 GB': 9400 }],
  ['iPhone 15 Pro Max', { '256 GB': 14000, '512 GB': 15000, '1 TB': 16000 }],
  ['iPhone 15 Pro', { '128 GB': 11500, '256 GB': 12300, '512 GB': 13300, '1 TB': 14200 }],
  ['iPhone 15 Plus', { '128 GB': 10000, '256 GB': 10800, '512 GB': 11600 }],
  ['iPhone 15', { '128 GB': 9600, '256 GB': 10400, '512 GB': 11200 }],
  ['iPhone 14 Pro Max', { '128 GB': 10000, '256 GB': 10700, '512 GB': 11500, '1 TB': 12200 }],
  ['iPhone 14 Pro', { '128 GB': 8900, '256 GB': 9500, '512 GB': 10200, '1 TB': 10900 }],
  ['iPhone 14 Plus', { '128 GB': 6800, '256 GB': 7400, '512 GB': 8000 }],
  ['iPhone 14', { '128 GB': 6400, '256 GB': 7000, '512 GB': 7600 }],
  ['iPhone 13 Pro Max', { '128 GB': 8000, '256 GB': 8600, '512 GB': 9200, '1 TB': 9800 }],
  ['iPhone 13 Pro', { '128 GB': 7000, '256 GB': 7600, '512 GB': 8200, '1 TB': 8800 }],
  ['iPhone 13', { '128 GB': 5000, '256 GB': 5600, '512 GB': 6200 }],
  ['iPhone 13 mini', { '128 GB': 4400, '256 GB': 4900, '512 GB': 5400 }],
  ['iPhone 12 Pro Max', { '128 GB': 5400, '256 GB': 5900, '512 GB': 6400 }],
  ['iPhone 12 Pro', { '128 GB': 4600, '256 GB': 5100, '512 GB': 5600 }],
  ['iPhone 12', { '64 GB': 2900, '128 GB': 3400, '256 GB': 3900 }],
  ['iPhone 12 mini', { '64 GB': 2400, '128 GB': 2800, '256 GB': 3200 }],
];
// [id, popisek, vysvětlivka, srážka v %, text do rozpisu]
export const otazky = [
  { id: 'displej', nazev: 'Displej', h: [
    ['bez', 'Bez škrábanců', 'Čistý i proti světlu.', 0, 'displej bez škrábanců'],
    ['vlas', 'Drobné škrábance', 'Vidět jsou jen pod úhlem, nehtem je necítíte.', 8, 'drobné škrábance na displeji'],
    ['hlub', 'Hluboké škrábance', 'Zachytí se o ně nehet, ale sklo drží.', 20, 'hluboké škrábance na displeji'],
    ['prask', 'Prasklý nebo s vadou', 'Praskliny, skvrny, pruhy nebo místa, která nereagují.', 45, 'prasklý nebo vadný displej'],
  ] },
  { id: 'telo', nazev: 'Tělo a záda', h: [
    ['bez', 'Bez poškození', 'Jako z krabice.', 0, 'tělo bez poškození'],
    ['oder', 'Oděrky', 'Běžné stopy po klíčích a stole.', 6, 'oděrky na těle'],
    ['prom', 'Promáčkliny', 'Otlučený roh nebo rám.', 15, 'promáčkliny na těle'],
    ['prask', 'Prasklá záda', 'Prasklé zadní sklo nebo sklíčko fotoaparátu.', 30, 'prasklá záda'],
  ] },
  { id: 'baterie', nazev: 'Kondice baterie', pozn: 'Najdete ji v Nastavení, v části Baterie.', h: [
    ['90', '90 % a víc', '', 0, 'baterie 90 % a víc'],
    ['80', '80 až 89 %', '', 6, 'baterie 80 až 89 %'],
    ['79', 'Pod 80 %', '', 15, 'baterie pod 80 %'],
    ['cizi', 'Neoriginální', 'Telefon hlásí neznámý díl.', 20, 'neoriginální baterie'],
  ] },
];
export const minimum = 10; // níž než na 10 % plné ceny se kalkulačka nedostane

export default ({ cfg }) => {
  const data = JSON.stringify({ cenik, otazky, minimum }).replace(/</g, '\\u003c');
  const html = `<section class="vy-uvod"><div class="obal vy-uvod-in"><div class="vy-uvod-text">${sVykup(`<h1>Výkup spustíme znovu ${cfg.vykup.odSlovy}</h1><p>Rekonstruujeme kamennou prodejnu a do té doby telefony nevykupujeme. Kalkulačka funguje dál, orientační cenu si můžete zjistit předem.</p>`, '<h1>Kolik dáme za váš starý iPhone</h1><p>Odpovězte na pět otázek a uvidíte, kolik bychom za telefon dali a co cenu srazilo. Jméno ani číslo telefonu po vás nechceme.</p>')}</div><div class="vy-uvod-foto"><img src="${obr('iphone-16-ultramarinova', 800)}" width="800" height="800" alt="" fetchpriority="high"></div></div></section>
<section class="obal vy-kalk" aria-labelledby="kalk-h"><h2 class="vh" id="kalk-h">Kalkulačka výkupu</h2>
<noscript><p class="prazdno">Kalkulačka potřebuje JavaScript. Ceny a srážky najdete v tabulkách níž, dají se spočítat i na papíře.</p></noscript>
<form id="vy-form" class="vy-form" autocomplete="off">
<div class="vy-dvojice"><div class="pole"><label for="vy-model">Model</label><select id="vy-model"><option value="">Vyberte model</option>${cenik.map(([m]) => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}</select></div>
<div class="pole"><label for="vy-ulozi">Úložiště</label><select id="vy-ulozi" disabled><option value="">Nejdřív model</option></select></div></div>
<p class="vy-napoveda">Model i velikost úložiště ukáže Nastavení, část Obecné, položka Informace.</p>
${otazky.map(o => `<fieldset class="vy-ot vy-ot-${o.id}"><legend>${o.nazev}</legend>${o.pozn ? `<p class="vy-napoveda">${o.pozn}</p>` : ''}<div class="vy-moznosti">${o.h.map(([id, t, p]) => `<label class="vy-moznost"><input type="radio" name="${o.id}" value="${id}"><span><b>${t}</b>${p ? `<small>${p}</small>` : ''}</span></label>`).join('')}</div></fieldset>`).join('')}
</form>
<aside class="vy-ucet" aria-labelledby="ucet-h"><h2 id="ucet-h">Výpočet</h2>
<div id="vy-radky"><p class="vy-prazdno">Začněte modelem telefonu. Rozpis se bude plnit podle toho, co vyberete.</p></div>
<div class="vy-celkem" aria-live="polite"><span id="vy-celkem-t">Orientační cena</span><strong id="vy-celkem">–</strong></div>
<p class="vy-chybi" id="vy-chybi" role="status"></p>
<p class="poznamka">${cfg.ukazka ? 'Orientační částka ukázkového obchodu. Není to nabídka, telefon nikdo skutečně nevykoupí a peníze nejde vyplatit.' : 'Nezávazný odhad. Konečnou cenu dostanete, až telefon zkontrolujeme.'}${sVykup(` Než výkup ${cfg.vykup.odSlovy} spustíme, ceny se můžou změnit.`, '')} Z nákupu v e-shopu se výkup neodečítá.</p></aside></section>
<section class="plocha-sv vy-jak"><div class="obal vy-jak-in"><h2>${cfg.ukazka ? 'Jak by to šlo ve skutečném obchodě' : sVykup('Jak bude výkup probíhat', 'Jak výkup probíhá')}</h2><div class="proza">
${cfg.ukazka ? '<p>Kdyby Ohryzek existoval, měl by výkup tři kroky:</p>' : sVykup(`<p>Od ${cfg.vykup.odSlovy}, až prodejnu znovu otevřeme, bude mít výkup tři kroky:</p>`, '<p>Odhad z kalkulačky máte hned. Pak zbývají tři kroky:</p>')}
<ol><li>Telefon přinesete na prodejnu, nebo ho pošlete.</li><li>Technik ho před vámi zapne a porovná s tím, co jste zaškrtli. Trvá to asi čtvrt hodiny.</li><li>Když stav sedí, cena platí. Když ne, dostanete nové číslo a můžete si telefon vzít zpátky.</li></ol>
<p>Než telefon dáte z ruky, zálohujte ho, odhlaste se z účtu Apple a vymažte ho. Celý postup je v ${'<a href="clanek-prodej-a-baterie.html">článku o prodeji a baterii</a>'}. Telefon se zámkem aktivace vykoupit nejde, ani kdyby byl nový.</p></div></div></section>
<section class="obal sekce vy-cenik" aria-labelledby="cenik-h"><div><h2 id="cenik-h">Z čeho cenu počítáme</h2><p>Od ceny za bezvadný kus odečteme srážky za displej, tělo a baterii. Všechny se počítají z plné ceny a výsledek zaokrouhlíme dolů na stovky. Pod ${minimum} % plné ceny nejdeme, i rozbitý telefon má díly, které se dají použít.</p>
<div class="tab"><table class="vy-srazky"><thead><tr><th scope="col">Závada</th><th scope="col">Srážka</th></tr></thead><tbody>${otazky.flatMap(o => o.h.filter(x => x[3]).map(x => `<tr><td>${x[4][0].toUpperCase() + x[4].slice(1)}</td><td>${x[3]} %</td></tr>`)).join('')}</tbody></table></div></div>
<div><h3>Plná cena podle modelu</h3><div class="vy-modely">${cenik.map(([m, u]) => `<details><summary><span>${esc(m)}</span><span>${Object.keys(u).length > 1 ? 'až ' : ''}${kc(Math.max(...Object.values(u)))}</span></summary><dl>${Object.entries(u).map(([k, c]) => `<div><dt>${k}</dt><dd>${kc(c)}</dd></div>`).join('')}</dl></details>`).join('')}</div>
<p class="poznamka">${cfg.ukazka ? 'Ceny jsou ukázkové a odhadnuté. Skutečná výkupna vám řekne jiné číslo.' : 'Ceny jsou orientační a upravujeme je podle toho, za kolik se telefony prodávají.'}</p></div></section>
<section class="obal vy-nevezmeme"><h2>Co nevykupujeme</h2><ul><li>iPhone 11 a starší. Poslouží líp jako náhradní telefon nebo přehrávač pro děti.</li><li>Telefony po vodě a s nafouklou baterií. Ty patří do servisu nebo do sběrného dvora, ne do balíku.</li><li>Kusy se zámkem aktivace nebo nahlášené jako ukradené.</li></ul><a class="odkaz" href="iphony.html">Vybrat nový iPhone ${ikona('sipka')}</a></section>
<script type="application/json" id="vy-data">`;
  // JSON nesmí projít úpravou mezer
  return [{ file: 'vykup.html', title: 'Výkup starého iPhonu s kalkulačkou ceny | Ohryzek', desc: 'Spočítejte si orientační cenu starého iPhonu podle modelu, úložiště, displeje, těla a baterie. A podívejte se, co ji sráží.', css: ['vykup'], js: ['vykup'], body: 'vykup', crumbs: [['Výkup']], html: nb(html) + data + '</script>' }];
};
