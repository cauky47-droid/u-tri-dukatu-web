// Poradna: rozcestník a čtyři články o spotřebičích. Ceny v textu se berou z katalogu, nikde nejsou natvrdo.
import { esc, pc, sZbozim, obr, karta, ikona } from '../lib/html.mjs';
import { znacka } from '../config.mjs';

/** Pevné mezery za jednopísmennými předložkami a mezi číslem a jednotkou. Sahá jen na text, ne na značky. */
export const nb = html => html.split(/(<[^>]+>)/).map(t => t[0] === '<' ? t : t
  .replace(/(^|[\s(„\u00a0])([KkSsVvZzOoUuAaIi]) (?=\S)/g, '$1$2\u00a0')
  .replace(/(\d) (?=(?:kg|g|l|ml|W|kWh|Hz|Kč|dB|mm|cm|m|h|%|hodin|hodiny|minut|minuty|minutu|cyklů|dnů|let|roky|sad|ot|°C|\d{3})(?![\wá-ž]))/g, '$1\u00a0')).join('');

const bezDia = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cesta = (...k) => `<strong class="cesta">${k.join(' → ')}</strong>`;
const tab = (popis, hlava, radky) => `<div class="tab cl-tab" tabindex="0" role="region" aria-label="${esc(popis)}"><table><thead><tr>${hlava.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${radky.map(r => `<tr>${r.map((b, i) => i ? `<td>${b}</td>` : `<th scope="row">${b}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const a = (u, t) => `<a href="${u}">${t}</a>`;

function clanky(produkty) {
  const p = s => produkty.find(x => x.slug === s);
  const obe = (kde, f) => `<span class="v-akci">${pc(kde, 'akce', f('akce'))}</span><span class="bez-akce">${pc(kde, 'cena', f('cena'))}</span>`;
  const cenaOd = s => { const x = p(s); const v = x.varianty.reduce((m, q) => (q.cena < m.cena ? q : m)); return obe(s, k => v[k]); };
  const z = (s, t) => { const x = p(s); return x ? a(x.url, t || esc(x.nazev)) : (t || s); };

  return [{
    file: 'clanek-energeticke-tridy.html', h1: 'Jak číst energetický štítek', foto: 'pracka-lg-fsr5a04wl-bila', tvar: 'pracka',
    desc: 'Co znamená třída A až G, proč áčka skoro nejsou, jak spočítat spotřebu v korunách za rok a kdy se připlatek za úspornější kus vrátí.',
    odpoved: 'Stupnice je A (nejúspornější) až G. Nejdůležitější číslo je spotřeba v kWh za rok nebo za 100 cyklů. Připlatek za lepší třídu se u lednice vrátí dřív než u pračky.',
    telo: `
<p>Energetický štítek se v\u00a0roce 2021 vrátil k\u00a0jednoduché stupnici A až G a staré plusy (A+++) zmizely. Záměrně se zpřísnil: spotřebič, který měl dřív A+++, dnes spadne klidně do C nebo D. Áčko si proto schválně nechali skoro prázdné, aby bylo kam růst. Když tedy vidíte u\u00a0lednice třídu D, nemusí to být žrout, jen ji měří přísnější metr.</p>
<h2>Co na štítku hledat</h2>
<p>Velké písmeno je jen zkratka. Rozhoduje číslo pod ním:</p>
${tab('Co které číslo na štítku znamená', ['Údaj', 'Kde', 'Co s ním'], [
  ['Spotřeba energie', 'kWh/rok u\u00a0lednic, kWh/100\u00a0cyklů u\u00a0praček a\u00a0myček', 'Hlavní číslo. Vynásobte cenou elektřiny a\u00a0máte roční náklad.'],
  ['Spotřeba vody', 'litry na cyklus', 'U\u00a0myček a\u00a0praček. Rozdíl mezi 7 a\u00a012\u00a0l za rok něco udělá.'],
  ['Hlučnost', 'dB a\u00a0třída A–D', 'Pod 50\u00a0dB je pračka na noc. Lednice bývají kolem 35\u00a0dB.'],
  ['Kapacita', 'kg, sady nádobí, litry', 'Štítek počítá spotřebu na plnou náplň. Poloprázdný spotřebič je dražší na kus prádla.'],
])}
<h2>Spotřeba v\u00a0korunách</h2>
<p>Počítejme s\u00a0cenou 5\u00a0Kč za kWh. ${z('pracka-lg-fsr5a04wl-bila', 'Úsporná pračka ve\u00a0třídě A')} spotřebuje kolem 49\u00a0kWh za 100\u00a0praní, to je necelých 250\u00a0Kč ročně při praní obden. Lednice běží pořád, takže u\u00a0ní jde o\u00a0víc: rozdíl mezi třídou C a\u00a0E dělá klidně 400 až 600\u00a0Kč každý rok, a\u00a0lednice vydrží patnáct let.</p>
<h2>Kdy se připlatek vrátí</h2>
<ul>
<li><strong>Lednice a\u00a0mrazák:</strong> běží 24\u00a0hodin denně, úspornější kus se vyplatí skoro vždy. Připlatek za lepší třídu se vrátí za tři až pět let.</li>
<li><strong>Pračka a\u00a0myčka:</strong> spotřeba záleží na tom, jak často perete. U\u00a0rodiny ano, u\u00a0jednotlivce se dvěma praní týdně se dražší áčko nemusí vrátit.</li>
<li><strong>Sporák a\u00a0trouba:</strong> rozdíly jsou malé, řešte spíš funkce (horkovzduch, pyrolýza) než třídu.</li>
</ul>
<p>Pravidlo zní: čím déle spotřebič denně běží, tím víc se úspornější třída vyplatí. ${sZbozim('chladnicka-s-mraznickou-samsung-rb38c600cs9-ef-stribrna', `Slušná lednice třídy C vyjde ${cenaOd('chladnicka-s-mraznickou-samsung-rb38c600cs9-ef-stribrna')}.`)}</p>`,
    zboziH: 'Úsporné kusy z\u00a0článku', zbozi: ['pracka-lg-fsr5a04wl-bila', 'chladnicka-s-mraznickou-samsung-rb38c600cs9-ef-stribrna', 'mycka-nadobi-bosch-serie-4-sms4evw09e-efficientdry-bila', 'pracka-aeg-prosteam-7000-lfr73864cc-bila'],
  }, {
    file: 'clanek-vybrat-pracku.html', h1: 'Jak vybrat pračku', foto: 'pracka-bosch-serie-6-wgg244z5cs-iron-assist-bila', tvar: 'pracka',
    desc: 'Náplň v\u00a0kilech podle počtu lidí, otáčky ždímání a\u00a0proč nehoní čísla, hlučnost na noc a\u00a0kdy má smysl pračka se sušením.',
    odpoved: 'Pro páru stačí 7\u00a0kg, pro rodinu 8 až 9\u00a0kg. Ždímání 1400\u00a0ot./min je dost, víc nemá smysl. Na noční praní hledejte pod 50\u00a0dB.',
    telo: `
<p>Pračku kupujete na deset let a\u00a0pere skoro obden. Vyplatí se vybírat podle tří čísel: náplň, ždímání a\u00a0hluk. Zbytek jsou programy, které stejně nakonec používáte tři.</p>
<h2>Náplň podle počtu lidí</h2>
${tab('Jakou náplň pračky podle domácnosti', ['Kdo pere', 'Náplň', 'Poznámka'], [
  ['1 až 2 lidé', '7\u00a0kg', 'Menší spotřebič, vejde se i\u00a0do užší koupelny.'],
  ['3 až 4 lidé', '8 až 9\u00a0kg', 'Nejčastější volba. Deka nebo bundy se vejdou.'],
  ['5 a\u00a0víc, nebo peřiny', '9\u00a0kg a\u00a0víc', 'Méně praní, nižší spotřeba na kus prádla.'],
])}
<p>Náplň je v\u00a0kilech suchého prádla. Neznamená to, že musíte prát plno, ale menší pračka vás omezí u\u00a0přikrývek. ${z('pracka-bosch-serie-6-wgg244z5cs-iron-assist-bila', 'Pračka Bosch s\u00a09\u00a0kg')} zvládne i\u00a0zimní bundy najednou.</p>
<h2>Ždímání: 1400 stačí</h2>
<p>Otáčky ždímání (ot./min) říkají, jak suché prádlo vyndáte. Rozdíl je znát do 1400\u00a0ot./min, výš už prádlo nevyschne o\u00a0moc víc, zato pračka víc hřmí a\u00a0mačká. Pro běžné prádlo je 1200 až 1400\u00a0ot./min ideál. Vyšší otáčky nechte na ty, kdo nemají kam věšet.</p>
<h2>Hluk, hlavně na noc</h2>
<p>Kdo pouští pračku večer kvůli levnějšímu proudu, ať kouká na hlučnost ždímání:</p>
<ul>
<li><strong>Pod 70\u00a0dB při ždímání</strong> a\u00a0pod 50\u00a0dB při praní: pustíte ji za zavřenými dveřmi a\u00a0spíte.</li>
<li><strong>Invertorový motor</strong> (má delší záruku, 10\u00a0let i\u00a0víc) je tišší a\u00a0vydrží déle než starý s\u00a0uhlíky.</li>
</ul>
<h2>Pračka se sušením, nebo zvlášť?</h2>
<p>Kombinovaná pračka se sušičkou ušetří místo, ale usuší míň prádla, než vypere, a\u00a0sušení trvá dlouho. Kdo má kam postavit druhý spotřebič, ať koupí ${z('susicka-pradla-aeg-absolutecare-8000-tr8182c-bila', 'samostatnou sušičku')} s\u00a0tepelným čerpadlem. Suší šetrně a\u00a0levně. ${sZbozim('pracka-beko-bm3wfu3721wbb-bila', `Nejlevnější slušnou pračku v\u00a0nabídce máme za ${cenaOd('pracka-beko-bm3wfu3721wbb-bila')}.`)}</p>`,
    zboziH: 'Pračky a\u00a0sušičky z\u00a0článku', zbozi: ['pracka-bosch-serie-6-wgg244z5cs-iron-assist-bila', 'pracka-aeg-universaldose-prosteam-7000-lfr73844vc-bila', 'susicka-pradla-aeg-absolutecare-8000-tr8182c-bila', 'pracka-beko-bm3wfu3721wbb-bila'],
  }, {
    file: 'clanek-lednice-objem.html', h1: 'Kolik litrů lednice potřebujete', foto: 'chladnicka-s-mraznickou-samsung-rb38c600cs9-ef-stribrna', tvar: 'chlazeni',
    desc: 'Kolik litrů chladničky a\u00a0mrazáku na domácnost, kombinovaná versus dvě zvlášť, No\u00a0Frost a\u00a0proč měřit i\u00a0výšku.',
    odpoved: 'Počítejte zhruba 60\u00a0l chladicí části na osobu plus rezerva. Pro pár stačí 250\u00a0l, pro rodinu 300 až 400\u00a0l. No\u00a0Frost si připlatíte, ale neodmrazujete.',
    telo: `
<p>Objem lednice se udává zvlášť pro chladicí a\u00a0zvlášť pro mrazicí část. Velké číslo na webu je součet obou. Vybírejte podle toho, kolik vás vaří doma a\u00a0jestli nakupujete do zásoby.</p>
<h2>Litry podle domácnosti</h2>
${tab('Objem chladničky a\u00a0mrazáku podle počtu lidí', ['Domácnost', 'Chladicí část', 'Mrazák'], [
  ['1 až 2 lidé', '150 až 250\u00a0l', '50 až 80\u00a0l'],
  ['3 až 4 lidé', '250 až 350\u00a0l', '80 až 120\u00a0l'],
  ['5 a\u00a0víc', '350\u00a0l a\u00a0víc', '120\u00a0l a\u00a0víc'],
])}
<p>${z('chladnicka-s-mraznickou-samsung-rb38c600cs9-ef-stribrna', 'Kombinovaná lednice se 390\u00a0l')} sedne běžné rodině. Kdo mrazí zvěřinu nebo vlastní zeleninu, ať zváží ${z('mraznicka-eta-275790000d-bila', 'samostatný mrazák')} navíc.</p>
<h2>Kombinovaná, nebo dvě zvlášť</h2>
<ul>
<li><strong>Kombinovaná</strong> (lednice nahoře, mrazák dole) je nejběžnější. Jeden spotřebič, jedno místo, nižší cena.</li>
<li><strong>Dvě zvlášť</strong> (lednice + skříňový mrazák) berte, když mrazíte hodně a\u00a0chcete lednici v\u00a0kuchyni a\u00a0mrazák ve\u00a0spíži.</li>
<li><strong>Americká</strong> (vedle sebe, výdej ledu) je efektní, ale širší a\u00a0dražší na provoz. Do běžné kuchyně zbytečná.</li>
</ul>
<h2>No Frost: neodmrazujete</h2>
<p>Mrazák s\u00a0technologií No\u00a0Frost netvoří námrazu, nemusíte ho jednou za rok vypínat a\u00a0škrábat. Vzduch v\u00a0něm proudí, takže potraviny víc vysychají, zabalte je pořádně. Statický (levnější) mrazák námrazu tvoří, zato je tišší a\u00a0drží vlhkost.</p>
<h2>Změřte výšku i\u00a0výklopnost dveří</h2>
<p>Před koupí si změřte nejen šířku výklenku (nejčastěji 60\u00a0cm), ale i\u00a0výšku a\u00a0to, na kterou stranu se otvírají dveře. U\u00a0většiny lednic jdou panty přendat na druhou stranu, ne u\u00a0všech. A\u00a0nad lednici nechte pár centimetrů na odvětrání, jinak víc žere. ${sZbozim('chladnicka-eta-2547-90010e', `Do malého bytu se hodí ${z('chladnicka-eta-2547-90010e', 'úzká lednice')} za ${cenaOd('chladnicka-eta-2547-90010e')}.`)}</p>`,
    zboziH: 'Chlazení z\u00a0článku', zbozi: ['chladnicka-s-mraznickou-samsung-rb38c600cs9-ef-stribrna', 'chladnicka-s-mraznickou-bosch-serie-4-kgn497ldf-perfectfit-kovova', 'mraznicka-eta-275790000d-bila', 'chladnicka-eta-2547-90010e'],
  }, {
    file: 'clanek-pece-a-udrzba.html', h1: 'Údržba spotřebičů, aby vydržely', foto: 'mycka-nadobi-bosch-serie-6-smi6zcs10e-zeolith', tvar: 'mycka',
    desc: 'Jak čistit pračku, myčku a\u00a0lednici, proč zapáchají, jak doplnit sůl a\u00a0leštidlo a\u00a0co dělá vodní kámen.',
    odpoved: 'Pračku i\u00a0myčku jednou měsíčně vyčistěte naprázdno na nejvyšší teplotu, těsnění otřete a\u00a0nechte pootevřené dveře. Do myčky patří sůl i\u00a0leštidlo, i\u00a0když máte tablety.',
    telo: `
<p>Většina „poruch" není porucha. Pračka smrdí, myčka nemyje a\u00a0lednice namrzá, protože se o\u00a0ně nikdo nestará. Pět minut měsíčně prodlouží život spotřebiče o\u00a0roky.</p>
<h2>Pračka: proč zapáchá</h2>
<p>Za zápachem je plíseň v\u00a0těsnění a\u00a0v\u00a0zásuvce na prášek, nakrmená zbytky aviváže. Řešení:</p>
<ul>
<li>Jednou měsíčně pusťte prázdnou pračku na 90\u00a0°C (nebo program čištění bubnu).</li>
<li>Po každém praní otřete gumové těsnění a\u00a0nechte dvířka i\u00a0zásuvku pootevřené.</li>
<li>Nedávkujte aviváž na maximum. Zbytek se usazuje a\u00a0živí plíseň.</li>
</ul>
<h2>Myčka: sůl, leštidlo, filtr</h2>
<p>I\u00a0když používáte tablety „vše v\u00a0jednom", do myčky patří sůl a\u00a0leštidlo zvlášť:</p>
${tab('Co myčka potřebuje a\u00a0proč', ['Co', 'Proč', 'Jak často'], [
  ['Regenerační sůl', 'Změkčuje vodu, brání vodnímu kameni na topení', 'Když svítí kontrolka, obvykle za pár týdnů'],
  ['Leštidlo', 'Nádobí uschne bez kapek a\u00a0šmouh', 'Když svítí kontrolka'],
  ['Filtr u\u00a0dna', 'Zachytává zbytky jídla, jinak myčka smrdí', 'Vyjmout a\u00a0opláchnout jednou za\u00a0týden'],
])}
<p>Tvrdost vody si zjistěte u\u00a0vodáren a\u00a0podle ní nastavte dávkování soli (v\u00a0nastavení myčky). ${z('mycka-nadobi-bosch-serie-6-smi6zcs10e-zeolith', 'Myčky Bosch')} mají sušení zeolitem, které nepotřebuje tolik leštidla.</p>
<h2>Lednice: proč namrzá a\u00a0teče</h2>
<ul>
<li><strong>Námraza na zadní stěně</strong> je u\u00a0statických lednic normální, rozpustí se sama. Velká vrstva znamená netěsnící dveře.</li>
<li><strong>Voda pod zásuvkami</strong> bývá ucpaný odtokový kanálek vzadu dole. Propláchněte ho teplou vodou.</li>
<li><strong>Těsnění dveří</strong> otřete a\u00a0zkuste papír: zavřete ho do dveří a\u00a0zkuste vytáhnout. Když vyjede snadno, těsnění je unavené a\u00a0lednice víc žere.</li>
</ul>
<h2>Vodní kámen je největší nepřítel</h2>
<p>V\u00a0tvrdé vodě se usazuje na topných tělesech pračky i\u00a0myčky a\u00a0postupně je zničí. Pomáhá nižší teplota praní (ale občas to horké čištění), správně nastavená sůl v\u00a0myčce a\u00a0jednou za čas odvápňovač. Octem to nepřehánějte, dlouhodobě ničí gumy.</p>
<p>Když spotřebič přestane dělat, co má, zkuste nejdřív tohle. Teprve pak volejte servis, nebo mrkněte na ${a('reklamace.html', 'reklamační stránku')}.</p>`,
    zboziH: 'Myčky a\u00a0pračky z\u00a0článku', zbozi: ['mycka-nadobi-bosch-serie-6-smi6zcs10e-zeolith', 'mycka-nadobi-bosch-serie-4-sms4evw09e-efficientdry-bila', 'pracka-aeg-universaldose-prosteam-7000-lfr73844vc-bila', 'mycka-nadobi-gorenje-essential-gi520e15x'],
  }];
}

function stranka(c, vse, produkty) {
  const nadpisy = [];
  const telo = c.telo.replace(/<h2>(.*?)<\/h2>/g, (_, t) => { const id = bezDia(t); nadpisy.push([id, t]); return `<h2 id="${id}">${t}</h2>`; });
  const i = vse.indexOf(c), dalsi = [1, 2, 3].map(k => vse[(i + k) % vse.length]);
  const zbozi = c.zbozi.map(s => produkty.find(p => p.slug === s)).filter(Boolean);
  return {
    file: c.file, title: `${c.h1} | Poradna ${znacka.nazev}`, desc: c.desc, css: ['poradna'], nav: 'poradna.html', body: 'clanek',
    crumbs: [['Poradna', 'poradna.html'], [c.h1]],
    html: nb(`<article>
<header class="cl-hlava"><div class="obal cl-hlava-in"><div class="cl-uvod"><h1>${c.h1}</h1><p class="cl-odpoved">${c.odpoved}</p></div>
<div class="cl-foto cl-foto-${c.tvar}"><img src="${obr(c.foto, 800)}" width="800" height="800" alt="" fetchpriority="high"></div></div></header>
<div class="obal cl-telo"><nav class="cl-obsah" aria-label="Obsah článku"><ul>${nadpisy.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ul></nav>
<div class="proza">${telo}</div></div></article>
<section class="obal sekce cl-zbozi" aria-labelledby="zbozi-h"><div class="sekce-hl"><h2 id="zbozi-h">${c.zboziH}</h2></div><div class="mrizka">${zbozi.map(p => karta(p)).join('')}</div></section>
<section class="obal cl-dalsi" aria-labelledby="dalsi-h"><h2 id="dalsi-h">Další z\u00a0poradny</h2><ul>${dalsi.map(d => `<li><a href="${d.file}">${d.h1}</a></li>`).join('')}<li><a href="poradna.html">Všechny články</a></li></ul></section>`),
  };
}

export default ({ produkty }) => {
  const vse = clanky(produkty), [prvni, ...ostatni] = vse;
  const poradna = {
    file: 'poradna.html', title: `Poradna: energetické třídy, výběr pračky a\u00a0lednice | ${znacka.nazev}`, nav: 'poradna.html', css: ['poradna'], body: 'poradna', crumbs: [['Poradna']],
    desc: 'Články o\u00a0výběru spotřebičů bez omáčky: jak číst energetický štítek, jak vybrat pračku a\u00a0lednici a\u00a0jak se o\u00a0spotřebiče starat, aby vydržely.',
    html: nb(`<section class="obal po-uvod"><h1>Poradna</h1><p>Čtyři věci, na které se u\u00a0spotřebičů ptá každý. Krátkou odpověď máte rovnou tady, zdůvodnění je uvnitř.</p></section>
<section class="plocha po-prvni"><div class="obal po-prvni-in"><div class="po-prvni-text"><h2><a href="${prvni.file}">${prvni.h1}</a></h2><p>${prvni.odpoved}</p><a class="tl tl-lim" href="${prvni.file}">Jak číst štítek ${ikona('sipka')}</a></div>
<div class="po-prvni-foto" aria-hidden="true"><img src="${obr('pracka-lg-fsr5a04wl-bila', 800)}" width="800" height="800" alt=""><img src="${obr('chladnicka-s-mraznickou-samsung-rb38c600cs9-ef-stribrna', 800)}" width="800" height="800" alt=""></div></div></section>
<section class="obal po-seznam" aria-label="Další články">${ostatni.map(c => `<article class="po-radek"><div class="po-foto po-foto-${c.tvar}"><img src="${obr(c.foto, 400)}" width="400" height="400" alt="" loading="lazy" decoding="async"></div><div class="po-text"><h2><a href="${c.file}">${c.h1}</a></h2><p>${c.odpoved}</p></div></article>`).join('')}</section>
<section class="obal po-konec"><div class="po-konec-in"><h2>Nenašli jste odpověď</h2><p>Doprava, vrácení a\u00a0záruka jsou v\u00a0${a('caste-dotazy.html', 'častých dotazech')}. S\u00a0dovozem, montáží a\u00a0odvozem starého spotřebiče poradí ${a('odvoz.html', 'stránka o\u00a0dopravě')}. A\u00a0kdykoli nám můžete ${a('kontakt.html', 'zavolat')}.</p></div></section>`),
  };
  return [poradna, ...vse.map(c => stranka(c, vse, produkty))];
};
