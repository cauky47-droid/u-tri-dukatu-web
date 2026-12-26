import { kc, esc, foto } from '../lib/html.mjs';
import { fotky, cesty as vse } from '../data/katalog.mjs';

const str = (file, title, desc, html, extra = {}) => ({ file, title, desc, css: ['clanek'], crumbs: [[title]], html: `<div class="obal text"><h1>${title}</h1>${html}</div>`, ...extra });
const otazka = ([o, a]) => `<details><summary>${o}</summary><p>${a}</p></details>`;

export default async ({ cesty, cfg }) => {
  const z = cfg.znacka, max = 2 * 180000;
  const dotazy = [
    ['Ceny a rezervace', [
      ['Je v ceně opravdu všechno?', 'Letenky, ubytování, přesuny a pobytové taxy ano. Co v ceně není, má každá cesta vypsané hned vedle toho, co v ceně je. Nejčastěji to jsou obědy a výlety, které si vybere jen někdo.'],
      ['Proč u cest nejsou jména hotelů?', 'V téhle ukázce proto, že ceny a termíny jsou smyšlené a nechceme je přilepit ke skutečným hotelům. Popisy pokojů odpovídají tomu, co se v daném místě v téhle cenové hladině nabízí.'],
      ['Můžu si místa podržet?', `Ano, 48 hodin zdarma. Nejde to jen u odletů do 30 dnů, tam už aerolinky opci nedávají.`],
      ['Dá se změnit termín?', 'Do 90 dnů před odletem jednou bez poplatku, zaplatíte jen rozdíl v ceně. Později podle storno podmínek.'],
    ]],
    ['Cesta', [
      ['Pojedeme ve skupině?', 'U většiny cest ne, máte vlastní auto a průvodce. Skupina je na lodích a na některých výletech, počet lidí je vždycky napsaný nahoře u cesty.'],
      ['Mluví průvodci česky?', 'Většinou anglicky. Českého průvodce umíme zařídit v Peru, Egyptě, Itálii a na Islandu, jinde s vámi může jet český doprovod za příplatek.'],
      ['Co když mi uletí přestup?', 'Letenky kupujeme na jednu rezervaci, takže vás aerolinka musí přesměrovat. Zavoláte nám a hotely a auta posuneme my.'],
      ['Bereme s sebou děti. Kam to jde?', 'U každé cesty je nejnižší věk. Děti do 11 let mají 25% slevu na přistýlce. Nejsnazší jsou Maledivy, Seychely, Lofoty a Toskánsko.'],
    ]],
    ['Peníze', [
      ['Kolik se platí předem?', `${cfg.zaloha.pct} % při podpisu smlouvy a zbytek ${cfg.zaloha.doplatekDnu} dnů před odletem. Když letíte dřív, platí se všechno najednou.`],
      ['Můžu zaplatit přes zaměstnavatele?', 'Ano, na fakturu. Při rezervaci zvolte platbu na firmu a vyplňte IČO.'],
      ['Proč je z Vídně a Mnichova levněji?', 'Dálkové lety odtud bývají levnější a často přímé. Na letiště se dostanete vlakem, nebo vás tam odvezeme.'],
    ]],
  ];
  const autori = Object.entries(fotky);
  return [
    str('platba-a-storno.html', 'Platba a storno', 'Kdy se platí záloha a doplatek a kolik stojí zrušení cesty.', `<p class="podnadpis">Kdy se co platí a kolik stojí, když to nevyjde.</p>
<h2>Splátky</h2><p>${cfg.zaloha.pct} % z ceny při podpisu smlouvy, zbytek ${cfg.zaloha.doplatekDnu} dnů před odletem. Do ${cfg.zaloha.doplatekDnu} dnů před odletem se platí všechno najednou.</p>
<h2>Čím platit</h2><dl class="fakta-radky">${cfg.platby.map(p => `<div><dt>${p.nazev}</dt><dd>${p.popis}</dd></div>`).join('')}</dl>
<h2>Storno poplatky</h2><p>Počítají se z celé ceny podle toho, kolik dnů zbývá do odletu.</p><table class="srovnani storno"><thead><tr><th scope="col">Dnů do odletu</th><th scope="col">Poplatek</th><th scope="col">Z cesty za ${kc(max)}</th></tr></thead><tbody>${cfg.storno.map(([d, p]) => `<tr><th scope="row">${d}</th><td data-l="Poplatek">${p} %</td><td data-l="Z cesty za ${kc(max)}">${kc(max * p / 100)}</td></tr>`).join('')}</tbody></table>
<p>Místo zrušení můžete poslat náhradníka, zaplatí se jen změna jména na letence. Pokud cestu zrušíme my, vrátíme vám všechno do 14 dnů.</p><p>Storno kvůli nemoci nebo úrazu kryje <a href="pojisteni.html">pojištění</a>.</p>`),
    str('pojisteni.html', 'Pojištění', 'Co kryje cestovní pojištění a kolik stojí.', `<p class="podnadpis">Dá se přidat rovnou u cesty, platí od podpisu smlouvy až do návratu.</p>
<table class="srovnani"><thead><tr><td></td><th scope="col">Evropa</th><th scope="col">Svět</th></tr></thead><tbody>${[['Cena za osobu', kc(cfg.pojisteni.evropa), kc(cfg.pojisteni.svet)], ['Léčení a převoz domů', 'do 10 milionů Kč', 'do 30 milionů Kč'], ['Zrušení cesty kvůli nemoci', '80 % storna', '80 % storna'], ['Zavazadla', 'do 40 000 Kč', 'do 80 000 Kč'], ['Zpožděný let nad 6 hodin', '2 000 Kč', '5 000 Kč'], ['Šnorchlování, turistika do 5 000 metrů', 'ano', 'ano']].map(([a, b, c]) => `<tr><th scope="row">${a}</th><td data-l="Evropa">${b}</td><td data-l="Svět">${c}</td></tr>`).join('')}</tbody></table>
<h2>Nestačí pojištění ke kartě?</h2><p>Do Evropy často ano. Na dálku si zkontrolujte tři věci: limit na léčení (v USA a na lodích aspoň deset milionů korun), jestli platí i na cestu delší než třicet dnů a jestli kryje zrušení celé dovolené, ne jen letenky.</p>
<h2>Antarktida</h2><p>Lodě chtějí doklad o pojištění s evakuací letadlem. Běžné tarify ho nemají, zařídíme ho zvlášť od 4 200 Kč.</p><p class="drobne">Limity a ceny jsou ukázkové, žádnou pojišťovnu nezastupujeme.</p>`),
    str('caste-dotazy.html', 'Časté dotazy', 'Odpovědi na otázky k cenám, rezervaci, průvodcům a placení.', dotazy.map(([n, q]) => `<h2>${n}</h2><div class="dotazy">${q.map(otazka).join('')}</div>`).join('') + '<p>Nenašli jste odpověď? <a href="kontakt.html">Napište nám</a>.</p>'),
    str('podminky.html', 'Smluvní podmínky', 'Vzor smluvních podmínek ukázkové cestovní kanceláře.', `<p class="podnadpis">Vzorový text pro ukázku. Skutečné podmínky by musel napsat právník podle zákona č. 159/1999 Sb. a občanského zákoníku.</p>
<h2>1. Smlouva</h2><p>Smlouva o zájezdu vzniká podpisem obou stran. Obsahuje termín, trasu, ubytování, cenu a seznam cestujících. Rezervace na webu je nezávazná.</p>
<h2>2. Cena a platba</h2><p>Cena platí v okamžiku podpisu. Zvýšit ji lze jen kvůli kurzu, palivu nebo letištním taxám, nejpozději 21 dnů před odletem a s doložením výpočtu. Když se zvýší o víc než 8 %, můžete bez poplatku odstoupit.</p>
<h2>3. Změny a zrušení</h2><p>Poplatky jsou na stránce <a href="platba-a-storno.html">Platba a storno</a>. Smlouvu můžete převést na jiného cestujícího nejpozději 7 dnů před odletem.</p>
<h2>4. Reklamace</h2><p>Závady hlaste hned na místě průvodci nebo na nouzovou linku, ať je stihneme vyřešit. Písemně to jde i po návratu, odpovíme do 30 dnů.</p>
<h2>5. Pojištění pro případ úpadku</h2><p>Skutečná cestovní kancelář musí mít koncesi a pojištění proti úpadku a doklad o něm předat se smlouvou. ${z.nazev} je smyšlená firma, žádné takové pojištění nemá a žádné zájezdy neprodává.</p>`),
    str('osobni-udaje.html', 'Osobní údaje', 'Co si ukázkový web ukládá a kde.', `<p class="podnadpis">Tenhle web nic neodesílá. Všechno, co vyplníte, zůstává ve vašem prohlížeči.</p>
<h2>Co se ukládá</h2><ul class="odrazky"><li>vybrané a oblíbené cesty,</li><li>rozepsaná rezervace, než ji dokončíte nebo zavřete okno,</li><li>dokončené ukázkové rezervace na stránce Moje cesty.</li></ul>
<h2>Co se neukládá</h2><p>Žádné cookies, žádné měření návštěvnosti, žádná písma ani skripty z cizích serverů.</p>
<h2>Smazání</h2><p>Všechno najednou smažete tlačítkem.</p><p><button type="button" class="tl tl-obrys" data-smazat-vse>Smazat uložené údaje</button></p>`),
    { file: 'o-nas.html', title: 'O nás', desc: 'Jak pracuje ukázková cestovní kancelář Obratník.', css: ['clanek'], crumbs: [['O nás']],
      html: `<article class="obal clanek"><header><h1>Osmnáct cest, ne osmnáct set</h1><p>Obratník je smyšlená cestovní kancelář, na které ukazujeme, jak může vypadat web pro dražší dovolené.</p></header>
<figure class="clanek-hlavni">${foto('peru-machu-picchu-titicaca-4', { hned: true, sizes: '(min-width:1100px) 1060px, 100vw' })}<figcaption>${esc(fotky['peru-machu-picchu-titicaca-4'].popis)}</figcaption></figure>
<div class="clanek-text"><h2>Odkud je jméno</h2><p>Obratníky jsou dvě rovnoběžky, nad kterými stojí o slunovratu slunce přímo nad hlavou. Mezi nimi leží tropy a tam vede ${vse.filter(c => Math.abs(c.lat) < 23.44).length} z ${vse.length} našich cest. Proto je v logu kotouč se světlým pásem uprostřed.</p>
<h2>Jak vybíráme</h2><p>Nabídka je schválně krátká. U každé cesty je napsané, kdy tam nejezdit, co v ceně není a jak dlouho se opravdu letí. Místa, trasy, vzdálenosti, sezóny i vstupní podmínky odpovídají skutečnosti.</p>
<h2>Co je smyšlené</h2><p>Firma, adresa, telefon, ceny, termíny a počty volných míst. Recenze tu nejsou žádné, protože bychom si je museli vymyslet.</p></div></article>` },
    { file: 'zdroje-fotografii.html', title: 'Autoři fotografií', desc: 'Seznam fotografií použitých na webu s autorem, licencí a odkazem na zdroj.', css: ['clanek'], crumbs: [['Autoři fotografií']],
      html: `<div class="obal uzky-uvod"><h1>Autoři fotografií</h1><p>Všechny fotografie jsou z Wikimedia Commons a zachycují místa, u kterých jsou použité. Zmenšili jsme je a převedli do WebP.</p></div>
<div class="obal"><ul class="autori">${autori.map(([k, f]) => `<li><img src="assets/img/${k}-720.webp" width="${f.w}" height="${f.h}" alt="" loading="lazy"><div><a href="${esc(f.zdroj)}" rel="noopener">${esc(f.popis)}</a><span>${esc(f.aut)}</span><small>${f.licurl ? `<a href="${esc(f.licurl)}" rel="noopener">${esc(f.lic)}</a>` : esc(f.lic)}</small></div></li>`).join('')}</ul></div>` },
    { file: 'nenalezeno.html', title: 'Stránka nenalezena', desc: 'Tahle stránka neexistuje.', css: ['clanek'], html: `<div class="obal text nenalezeno"><h1>Tady žádná cesta nevede</h1><p class="podnadpis">Stránka neexistuje, nebo jsme ji přejmenovali.</p><p class="tlacitka"><a class="tl" href="cesty.html">Všechny cesty</a><a class="tl tl-obrys" href="index.html">Úvodní stránka</a></p></div>` },
  ];
};
