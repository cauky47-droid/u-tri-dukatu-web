// Poradna: rozcestník a šest článků. Ceny v textu se berou z katalogu, nikde nejsou napsané natvrdo.
import { esc, pc, sZbozim, obr, cena, karta, ikona } from '../lib/html.mjs';

/** Pevné mezery za jednopísmennými předložkami a mezi číslem a jednotkou. Sahá jen na text, ne na značky. */
export const nb = html => html.split(/(<[^>]+>)/).map(t => t[0] === '<' ? t : t
  .replace(/(^|[\s(„\u00a0])([KkSsVvZzOoUuAaIi]) (?=\S)/g, '$1$2\u00a0')
  .replace(/(\d) (?=(?:GB|TB|MB|Gb\/s|Mb\/s|Hz|Kč|W|g|mm|m|h|%|hodin|hodiny|minut|minuty|minutu|cyklů|dnů|let|roky|Mpx|°C|\d{3})(?![\wá-ž]))/g, '$1\u00a0')
  .replace(/iPhone (?=\d|Air)/g, 'iPhone\u00a0').replace(/(\d) (?=Pro\b)/g, '$1\u00a0')).join('');

const bezDia = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cesta = (...k) => `<strong class="cesta">${k.join(' → ')}</strong>`;
const tab = (popis, hlava, radky) => `<div class="tab cl-tab" tabindex="0" role="region" aria-label="${esc(popis)}"><table><thead><tr>${hlava.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${radky.map(r => `<tr>${r.map((b, i) => i ? `<td>${b}</td>` : `<th scope="row">${b}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const a = (u, t) => `<a href="${u}">${t}</a>`;

function clanky(produkty) {
  const p = s => produkty.find(x => x.slug === s);
  const v = (s, o1) => { const x = p(s); return x.varianty.find(q => q.o1 === o1) || x.varianty.reduce((m, q) => (q.cena < m.cena ? q : m)); };
  const obe = (kde, f) => `<span class="v-akci">${pc(kde, 'akce', f('akce'))}</span><span class="bez-akce">${pc(kde, 'cena', f('cena'))}</span>`;
  const cenaOd = (s, o1) => obe(o1 ? v(s, o1).id : s, k => v(s, o1)[k]);
  const rozdil = (s, vic, min) => obe(`${v(s, vic).id}^${v(s, min).id}`, k => v(s, vic)[k] - v(s, min)[k]);
  const z = (s, t) => a(p(s).url, t || esc(p(s).nazev));

  return [{
    file: 'clanek-ktery-iphone-vybrat.html', h1: 'Který iPhone vybrat', foto: 'iphone-17-mlhove-modra', tvar: 'telefon',
    desc: 'Porovnání iPhonu 16, 17, Air, 17 Pro a 18 Pro podle displeje, fotoaparátů, výdrže a váhy. S jasným doporučením.',
    odpoved: 'Většině lidí stačí iPhone 17. Pro si připlaťte kvůli teleobjektivu, Air kupte kvůli váze a šestnáctku kvůli ceně.',
    telo: `
<p>Rozdíl mezi nejlevnějším a nejdražším novým iPhonem by zaplatil slušnou dovolenou. Přitom všechny zvládnou zprávy, mapy, banku i fotky z oslavy. Rozhodují čtyři věci: displej, fotoaparáty, výdrž a kolik váží v kapse.</p>
${tab('Porovnání nových iPhonů', ['Telefon', 'Displej', 'Zadní fotoaparáty', 'Přehrávání videa', 'Hmotnost', 'Cena od'], [
  ['iPhone 16', '6,1″,\u00a060 Hz', 'hlavní, ultraširoký', '22 hodin', '170 g', cenaOd('iphone-16')],
  ['iPhone 17', '6,3″,\u00a0120 Hz', 'hlavní, ultraširoký', '30 hodin', '177 g', cenaOd('iphone-17')],
  ['iPhone Air', '6,5″,\u00a0120 Hz', 'jen hlavní', '27 hodin', '165 g', cenaOd('iphone-air')],
  ['iPhone 17 Pro', '6,3″,\u00a0120 Hz', 'hlavní, ultraširoký, tele', '31 hodin', '204 g', cenaOd('iphone-17-pro')],
  ['iPhone 17 Pro Max', '6,9″,\u00a0120 Hz', 'hlavní, ultraširoký, tele', '37 hodin', '231 g', cenaOd('iphone-17-pro-max')],
  ['iPhone 18 Pro', '6,3″,\u00a0120 Hz', 'hlavní s clonou, ultraširoký, tele', '34 hodin', '211 g', cenaOd('iphone-18-pro')],
  ['iPhone 18 Pro Max', '6,9″,\u00a0120 Hz', 'hlavní s clonou, ultraširoký, tele', '43 hodin', '249 g', cenaOd('iphone-18-pro-max')],
])}
<p class="poznamka">Hodiny jsou údaje Applu, nejvyšší možné, u verzí s kartou SIM. V běžném dni vyjdou níž, ale poměr mezi modely sedí.</p>
<h2>iPhone 17: začněte tady</h2>
<p>${z('iphone-17')} dostal věci, za které se dřív připlácelo na Pro. Displej s frekvencí 120 Hz, který je při posouvání textu vidět na první pohled, 48 Mpx na obou zadních fotoaparátech a 256 GB už v základu. Proti šestnáctce přidal podle Applu osm hodin videa na jedno nabití.</p>
<p>Chybí mu teleobjektiv. Pokud nefotíte děti na druhém konci hřiště, nejspíš si toho nevšimnete.</p>
<h2>iPhone 16: když je hlavní cena</h2>
<p>${z('iphone-16')} má čip A18 a bude se vám s ním žít dobře. Šetřilo se na třech místech: displej jede na 60 Hz, základ má 128 GB a baterie vydrží kratší dobu. Kdo přechází z iPhonu 12 nebo 13, ten 60 Hz zná a chybět mu nic nebude. Pozor jen na úložiště. Jakmile byste brali verzi s 256 GB, přepočítejte si, kolik zbývá do sedmnáctky.</p>
<h2>iPhone Air: tenký a s kompromisy</h2>
<p>${z('iphone-air')} je silný 5,6 mm, váží 165 g a na větší displej se v ruce drží překvapivě lehce. Zaplatíte za to jinde. Má jediný zadní fotoaparát, takže žádné ultraširoké fotky v malé místnosti. Má jeden reproduktor. A nemá zásuvku na kartu SIM, jede jen na eSIM, takže si předem ověřte, že vám ji operátor vydá.</p>
<p>Vezměte ho, když víte, že telefon nosíte celý den v kapse košile a fotíte hlavně lidi před sebou. Jinak sedmnáctka umí víc.</p>
<h2>iPhone 17 Pro a 17 Pro Max: kvůli teleobjektivu</h2>
<p>Teleobjektiv je hlavní důvod, proč si k ${z('iphone-17-pro', 'iPhonu 17 Pro')} připlatit. Přiblíží čtyřikrát a s výřezem ze snímače osmkrát, bez rozmazané kaše. Druhý důvod je USB-C s rychlostí 10 Gb/s, které ocení ten, kdo z telefonu tahá dlouhá videa do počítače. ${z('iphone-17-pro-max', 'Pro Max')} přidá větší displej a výdrž, ale 231 g večer nad obličejem v posteli poznáte.</p>
<h2>iPhone 18 Pro: pro ty, kdo fotí i natáčejí</h2>
<p>Novinka z letošního září má u hlavního fotoaparátu skutečnou clonu, která se otevírá a zavírá od f/1,48 do f/4,0. V praxi to znamená, že si u portrétu nebo u talíře na stole určíte, co bude ostré. K tomu nový čip A20 Pro a delší výdrž. ${z('iphone-18-pro')} přitom nedělá ze 17 Pro starý telefon. Pokud jste u posledních dvou odstavců přikyvovali jen ze zdvořilosti, kupte sedmnáctku a za rozdíl třeba objektiv k foťáku.</p>
<h2>Čekání na obyčejnou osmnáctku</h2>
<p>Apple letos ukázal osmnáctku jen jako Pro a Pro Max, k tomu skládací Duo, které neprodáváme. O základním iPhonu 18 se píše v souvislosti s jarem 2027, Apple termín nepotvrdil. Když váš telefon funguje, počkat můžete. Když má baterii na vypínání v půlce odpoledne, nečekejte.</p>
<p>Dva až čtyři modely si můžete dát vedle sebe v ${a('porovnani.html', 'porovnání')}. Lehce použité kusy najdete mezi ${a('zanovni.html', 'zánovními')}.</p>`,
    zboziH: 'Telefony z článku', zbozi: ['iphone-17', 'iphone-16', 'iphone-air', 'iphone-18-pro'],
  }, {
    file: 'clanek-kolik-uloziste.html', h1: 'Kolik úložiště opravdu potřebujete', foto: 'iphone-16-modrozelena', tvar: 'telefon',
    desc: 'Jak si spočítat, jestli stačí 128 nebo 256 GB, kolik místa zabere hodina videa a kdy je levnější iCloud.',
    odpoved: 'Podívejte se, kolik máte plno teď, a připočtěte polovinu. Komu vyjde do 200 GB, tomu stačí 256 GB. Větší kapacita dává smysl hlavně lidem, co natáčejí ve 4K.',
    telo: `
<p>Úložiště v iPhonu nejde dodatečně zvětšit. Není v něm slot na kartu a servis vám ho nepřidá. Zároveň je to nejdražší paměť, jakou si letos koupíte. ${sZbozim('iphone-17+iphone-17-pro', `U ${z('iphone-17', 'iPhonu 17')} stojí krok z 256 na 512 GB zrovna ${rozdil('iphone-17', '512 GB', '256 GB')}, u ${z('iphone-17-pro', '17 Pro')} ${rozdil('iphone-17-pro', '512 GB', '256 GB')}.`)} Vyplatí se tedy pět minut počítat.</p>
<h2>Výpočet na pět minut</h2>
<ol>
<li>Na současném iPhonu otevřete ${cesta('Nastavení', 'Obecné', 'Úložiště: iPhone')}. Nahoře uvidíte, kolik GB je obsazeno a co zabírá nejvíc. Na Androidu je to v nastavení pod položkou Úložiště.</li>
<li>Obsazené místo vynásobte jedním a půl. To je rezerva zhruba na tři až čtyři roky běžného focení.</li>
<li>Porovnejte s tabulkou. Pár desítek GB nechte vždycky volných, velké aktualizace systému si při instalaci řeknou o místo.</li>
</ol>
${tab('Jaké úložiště zvolit podle obsazeného místa', ['Teď máte plno', 'Berte', 'Pro koho to bývá'], [
  ['do 70 GB', '128 GB', 'Zprávy, mapy, banka, fotky z výletů. Hudba a filmy ze streamu.'],
  ['70 až 130 GB', '256 GB', 'Několik let fotek, pár větších her, stažené seriály do vlaku.'],
  ['130 až 300 GB', '512 GB', 'Hodně videa ve 4K, malé děti, žádná chuť něco mazat.'],
  ['nad 300 GB', '1 TB a víc', 'Natáčení za peníze. Tady už se ptejte i po externím disku.'],
])}
<p>${sZbozim('iphone-16', `128 GB má z nových telefonů v nabídce jen ${z('iphone-16', 'iPhone 16')}. `)}Sedmnáctky, Air i osmnáctky začínají na 256 GB, takže u nich se rozhodujete až o dalším stupni.</p>
<h2>Video zabere nejvíc</h2>
<p>Fotka má jednotky megabajtů a tisíc jich nikoho nepoloží. Video ano. Odhad pro svůj telefon najdete v ${cesta('Nastavení', 'Fotoaparát', 'Záznam videa')}. V úsporném formátu, který iPhony používají samy od sebe, to vychází přibližně takto:</p>
${tab('Velikost videa podle kvality', ['Kvalita', 'Minuta', 'Hodina', 'Do 100 GB se vejde'], [
  ['1080p, 30 snímků', '60 MB', '3,6 GB', 'asi 27 hodin'],
  ['4K, 30 snímků', '170 MB', 'asi 10 GB', 'asi 10 hodin'],
  ['4K, 60 snímků', '400 MB', '24 GB', 'asi 4 hodiny'],
])}
<p>Kdo natočí za rok hodinu videa z besídek a z dovolené, má za čtyři roky ve 4K a 60 snímcích pryč necelých 100 GB. Stačí přepnout na 30 snímků a je to pod polovinou. Na televizi ten rozdíl u besídky nepoznáte.</p>
<h2>Kdy pomůže iCloud</h2>
<p>Zdarma je v iCloudu 5 GB, na zálohu fotek to nestačí. Placené balíčky začínají na 50 GB a další stupně jsou 200 GB a 2 TB. Když v ${cesta('Nastavení', '[vaše jméno]', 'iCloud', 'Fotky')} zapnete optimalizaci úložiště, zůstanou v telefonu zmenšené náhledy a originály se stáhnou, až je otevřete.</p>
<p>Má to dva háčky. Bez signálu se k originálu nedostanete a platíte každý měsíc, dokud fotky chcete mít. Sečtěte si předplatné za čtyři roky a srovnejte ho s příplatkem za větší telefon. Výhoda iCloudu je jinde: fotky přežijí, když telefon spadne do přehrady. Větší úložiště v telefonu záloha není.</p>
<h2>Externí disk pro velká videa</h2>
<p>Všechny iPhony, které prodáváme jako nové, mají USB-C. Připojíte k nim běžný flash disk nebo SSD a soubory přesunete v aplikaci Soubory. Pro ty, kdo jednou za čas uklízejí velká videa, je to nejlevnější cesta. Rychlost záleží na telefonu: iPhone 16, 17 a Air posílají data nejvýš 480 Mb/s, řada Pro až 10 Gb/s.</p>
<h2>Naše doporučení</h2>
<p>Pro většinu lidí je 256 GB správně a příplatek za 512 GB nechte v peněžence. 128 GB u šestnáctky berte, když máte dnes plno do 70 GB a nenatáčíte. A když se po výpočtu motáte na hraně, vezměte větší. Mazání fotek v obchodě ve frontě je otrava, na kterou si vzpomenete každý měsíc.</p>`,
    zboziH: 'Telefony podle úložiště', zbozi: ['iphone-16', 'iphone-17', 'iphone-17-pro', 'iphone-air'],
  }, {
    file: 'clanek-prenos-dat.html', h1: 'Jak přenést data ze starého iPhonu', foto: 'iphone-17-levandulova', druhy: 'iphone-16-ultramarinova', tvar: 'telefon',
    desc: 'Postup přenosu dat do nového iPhonu krok za krokem: napřímo, přes iCloud i z Androidu. A co se nepřenese samo.',
    odpoved: 'Položte oba telefony vedle sebe, zapojte je do zásuvky a zvolte přenos z iPhonu do iPhonu. Starý telefon mažte až po dvou týdnech.',
    telo: `
<p>Přenos dat je dnes ta snadná část. Problémy bývají s bankou, dvoufázovým ověřením a s telefonem, který někdo smazal o den dřív, než měl. Proto začneme přípravou.</p>
<h2>Příprava den předem</h2>
<ul>
<li>Na starém telefonu nainstalujte poslední aktualizaci systému a zapněte Wi-Fi a Bluetooth.</li>
<li>Zazálohujte ho. Buď do iCloudu v ${cesta('Nastavení', '[vaše jméno]', 'iCloud', 'Záloha na iCloudu')}, nebo do počítače.</li>
<li>Ověřte si, že znáte heslo k účtu Apple a kód telefonu. Bez nich nový iPhone nerozjedete.</li>
<li>Máte Apple Watch? Nechte je spárované. Průvodce nabídne jejich přesun sám.</li>
</ul>
<h2>Přenos z telefonu do telefonu</h2>
<p>Tuhle cestu doporučujeme všem, kdo mají starý iPhone po ruce. Nepotřebujete místo v iCloudu.</p>
<ol>
<li>Zapněte nový iPhone a položte ho vedle starého. Na starém vyskočí nabídka nastavit nové zařízení. Když nevyskočí, oba telefony restartujte.</li>
<li>Starým telefonem namiřte na animaci, která se objeví na novém, a pak na novém zadejte kód starého telefonu.</li>
<li>Nastavte Face ID.</li>
<li>Až se průvodce zeptá, odkud data vzít, vyberte přenos z iPhonu. Druhá možnost stáhne zálohu z iCloudu.</li>
<li>Oba telefony nechte ležet u sebe a v nabíječce, dokud přenos neskončí.</li>
</ol>
<p>Počítejte s desítkami minut, u plného telefonu klidně s celým večerem. Starý telefon mezitím nejde používat, takže to nedělejte, když čekáte hovor. Pokud nový iPhone cestou nabídne aktualizaci systému, přijměte ji. Zálohu z novějšího systému do staršího nahrát nejde.</p>
<h2>Když starý telefon musíte odevzdat dřív</h2>
<p>Použijte zálohu v iCloudu. Kdo si pořídil nový iPhone a nemá v iCloudu místo, tomu Apple pro tenhle účel místo dočasně půjčí. Najdete to na starém telefonu v ${cesta('Nastavení', 'Obecné')} úplně dole, v položce pro přenos a reset, pod přípravou na nový iPhone. Na obnovení zálohy pak máte 21 dnů, potom se smaže.</p>
<h2>Přechod z Androidu</h2>
<p>Na starý telefon si z Obchodu Play stáhněte aplikaci Move to iOS od Applu. Na novém iPhonu zvolte v průvodci přenos z Androidu, opište kód a vyberte, co se má přesunout. Přejdou kontakty, zprávy, fotky, kalendáře i WhatsApp.</p>
<p>Jedna podmínka je důležitá: funguje to pouze na novém nebo vymazaném iPhonu. Když si ho nejdřív týden zkoušíte, historii z WhatsAppu už touhle cestou nedostanete a musíte ho vymazat a začít znovu.</p>
<h2>Co se samo nepřenese</h2>
${tab('Co zkontrolovat po přenosu', ['Co', 'Co s tím'], [
  ['Bankovní aplikace', 'Aplikace se přenese, přihlášení ne. Banka chce nový telefon aktivovat, často přes ten starý. Udělejte to hned první den.'],
  ['Platební karty v Apple Pay', 'V aplikaci Peněženka je přidejte znovu a potvrďte v bance.'],
  ['Ověřovací kódy', 'Otevřete svou aplikaci na kódy a zkontrolujte, že na novém telefonu ukazuje všechny účty. Teprve pak starý odložte.'],
  ['WhatsApp', 'Mezi iPhony přejde se zálohou. Pro jistotu ji předem spusťte v nastavení WhatsAppu v části Chaty.'],
  ['Signal', 'Má vlastní přenos. Na novém telefonu při registraci zvolte přenos ze starého zařízení, dokud na něm zprávy ještě jsou.'],
  ['eSIM', 'U některých operátorů ji převede průvodce, u jiných potřebujete nový QR kód. iPhone Air jinou než eSIM neumí, vyřešte to předem.'],
])}
<h2>Dva týdny pro jistotu</h2>
<p>Starý telefon nechte dva týdny ležet zapnutý v šuplíku. Za tu dobu narazíte na aplikaci, kterou otevíráte jednou za měsíc, a budete rádi, že máte kam sáhnout. Potom ho vymažte podle ${a('clanek-prodej-a-baterie.html', 'postupu před prodejem')}. Ve ${a('vykup.html', 'výkupní kalkulačce')} si mezitím spočítáte, na kolik by u nás vyšel.</p>`,
    zboziH: 'Co se k novému telefonu hodí hned', zbozi: ['apple-20w-usb-c-adapter', 'apple-usb-c-kabel-opleteny', 'fixed-full-cover-sklo', 'apple-pruhledny-kryt-magsafe-17'],
  }, {
    file: 'clanek-nabijecka-a-kabel.html', h1: 'Která nabíječka a kabel k iPhonu', foto: 'apple-magsafe-nabijecka-7787470', tvar: 'magsafe',
    desc: 'Kolik wattů který iPhone využije, co zvládne 20W a 35W adaptér, kdy vzít MagSafe a jaký kabel stačí.',
    odpoved: 'V krabici je kabel, adaptér ne. Na noční nabíjení stačí 20 W. Pro MagSafe naplno a pro dva telefony najednou vezměte 35 W.',
    telo: `
<p>Watty na adaptéru říkají, kolik dokáže dát. Kolik si telefon vezme, určuje on. Silnější nabíječkou tedy iPhone nezničíte a slabší ho taky nabije, jen to potrvá.</p>
<h2>Kolik wattů telefon využije</h2>
<p>Tabulka ukazuje, s čím podle Applu nabijete telefon z nuly na polovinu nejrychleji. Druhá polovina jde vždycky pomaleji, protože telefon baterii šetří.</p>
${tab('Rychlost nabíjení podle modelu', ['Telefon', '50 % kabelem', 'Potřebný adaptér', 'MagSafe nejvýš'], [
  ['iPhone 16', 'asi 30 minut', '20 W', '22,5 W'],
  ['iPhone Air', 'asi 30 minut', '20 W', '20 W'],
  ['iPhone 17', 'asi 20 minut', '40 W', '25 W'],
  ['iPhone 17 Pro, 17 Pro Max', 'asi 20 minut', '40 W', '25 W'],
  ['iPhone 18 Pro, 18 Pro Max', 'asi 15 minut', '60 W s technologií AVS', '25 W'],
])}
<p>Adaptéry na 40 a 60 W zatím neprodáváme. Kdo má osmnáctku Pro a chce patnáct minut, ať si ho pořídí jinde a hlídá si na krabičce zkratku AVS. Pro všechny ostatní je rozdíl mezi dvaceti a třiceti minutami málokdy důvod k nákupu.</p>
<h2>Adaptér 20 W nebo 35 W</h2>
<p>${z('apple-20w-usb-c-adapter', 'Dvacetiwattový adaptér')} je malý a pro nabíjení přes noc víc nepotřebujete. iPhone 16 a Air s ním jedou naplno, sedmnáctky a osmnáctky o něco pomaleji.</p>
<p>${z('apple-35w-dual-usb-c-adapter', 'Adaptér 35 W')} má dva porty USB-C. Dva telefony dostanou každý 17,5 W. Když je v jednom portu telefon a ve druhém hodinky nebo sluchátka, telefon dostane až 27,5 W. Zapojený sám má k dispozici všech 35 W. Do ložnice pro dva nebo na cesty je to lepší nákup než dvě malé krabičky.</p>
<h2>MagSafe a stojánky</h2>
<p>Bezdrátové nabíjení je pohodlí, ne rychlost. Část energie se cestou změní v teplo, takže telefon hřeje víc než na kabelu. Zato ráno nehledáte konektor po hmatu.</p>
<ul>
<li>${z('apple-magsafe-nabijecka', 'MagSafe nabíječka')} od Applu potřebuje pro plný výkon adaptér aspoň 30 W. Do dvacetiwattového ji zapojit můžete, pojede pomaleji. Adaptér v balení není.</li>
<li>${z('fixed-magpowerstation-3v1', 'FIXED MagPowerstation')} nabije telefon, hodinky a sluchátka z jedné zásuvky. Chce adaptér aspoň 25 W s Power Delivery a ten v krabici není. Dvacetiwattový je málo, 35W stačí.</li>
<li>Mezi telefonem a nabíječkou smí být jen kryt s magnety MagSafe. Obyčejný kryt magnet oslabí, telefon sklouzne a ráno máte 12 %.</li>
</ul>
<h2>Jaký kabel stačí</h2>
<p>K novému iPhonu dostanete metrový kabel USB-C. Druhý se hodí do práce nebo do auta. ${z('apple-usb-c-kabel-opleteny', 'Opletené kabely')} máme dva a liší se délkou a výkonem.</p>
${tab('Porovnání kabelů USB-C', ['Kabel', 'Délka', 'Komu'], [
  ['60 W', '1 m', 'Stačí na každý iPhone i na iPad. Na stůl a do tašky.'],
  ['240 W', '2 m', 'Telefon nabije stejně rychle. Berte ho kvůli délce, nebo když jím chcete živit i notebook.'],
])}
<p>Oba přenášejí data rychlostí USB 2, tedy 480 Mb/s. Na nabíjení je to jedno. Pokud z iPhonu Pro stahujete dlouhá videa do počítače, kupte si kabel označený 10 Gb/s, jinak zaplacenou rychlost nevyužijete.</p>
<p>Od iPhonu 15 mají telefony Applu USB-C. Starší iPhony mají Lightning a tyhle kabely do nich nepasují.</p>
<h2>Aby baterie vydržela déle</h2>
<p>Nejvíc jí škodí teplo a dlouhé stání na 100 %. U iPhonu 15 a novějších si v nastavení baterie zvolte limit nabití, jde nastavit od 80 do 100 % po pěti. Kdo má celý den zásuvku na dosah, ať zkusí 80 %. Nenabíjejte pod polštářem ani na přímém slunci na palubní desce. A nabíjet do druhého dne telefon s 60 % klidně můžete, na vybití do nuly se u těchhle baterií nečeká.</p>
<h2>Sestavy, které dávají smysl</h2>
<ul>
<li><strong>Jeden telefon na nočním stolku:</strong> 20W adaptér a kabel z krabice${sZbozim('apple-20w-usb-c-adapter', `, dohromady ${cenaOd('apple-20w-usb-c-adapter')}`)}.</li>
<li><strong>Dva lidé, jedna zásuvka:</strong> 35W adaptér a druhý kabel.</li>
<li><strong>Telefon a hodinky na cestách:</strong> ${z('3mk-safecell-magsafe-powerbanka', 'powerbanka 3mk')}, která má místo pro obojí.</li>
</ul>`,
    zboziH: 'Nabíječky a kabely', zbozi: ['apple-20w-usb-c-adapter', 'apple-35w-dual-usb-c-adapter', 'apple-magsafe-nabijecka', 'apple-usb-c-kabel-opleteny'],
  }, {
    file: 'clanek-kryty-a-skla.html', h1: 'Co ochrání kryt, co sklo a co ani jedno', foto: 'apple-pruhledny-kryt-magsafe-17-7775535', tvar: 'kryt',
    desc: 'Před čím kryt a tvrzené sklo iPhone opravdu ochrání, kdy sklo škodí obrazu a jak je nalepit bez bublin.',
    odpoved: 'Kryt pomáhá při pádu, sklo proti písku a klíčům. Kdo chce koupit jednu věc, ať vezme kryt se zvýšeným okrajem.',
    telo: `
<p>Prodáváme kryty i skla, takže nás berte s rezervou. O to víc se snažíme psát, kdy je nepotřebujete.</p>
<h2>Co pomůže proti čemu</h2>
${tab('Kryt a sklo podle situace', ['Co se stane', 'Kryt', 'Tvrzené sklo'], [
  ['Pád na roh', 'Pomůže nejvíc. Náraz vezme měkký okraj.', 'Skoro nic. Rohy nekryje.'],
  ['Pád na displej, rovná podlaha', 'Pomůže, když okraj přesahuje displej.', 'Pomůže. V lepším případě praskne ono.'],
  ['Pád na displej, kámen nebo obrubník', 'Málo.', 'Trochu. Bodový náraz projde i sklem.'],
  ['Písek a klíče v kapse', 'Chrání jen záda.', 'Pomůže. Škrábance zůstanou na skle za pár stovek.'],
  ['Ohnutí v zadní kapse', 'Nepomůže.', 'Nepomůže.'],
  ['Voda', 'Nepomůže.', 'Nepomůže.'],
])}
<p>Rozbitý displej je nejdražší běžná oprava telefonu. Prasklá záda hned za ním. Kryt řeší obojí aspoň zčásti, sklo jen první. Proto je kryt na prvním místě.</p>
<h2>Kdy sklo nepotřebujete</h2>
<p>iPhone 17, 17 Pro a Air mají na displeji sklo Ceramic Shield 2. Apple uvádí třikrát lepší odolnost proti poškrábání než u předchozí generace a nezávislé testy ukázaly jen slabé rýhy až při tvrdosti 7 Mohsovy stupnice. Klíče ani mince na to nemají. Křemen v písku ano.</p>
<p>Je tu ještě jeden důvod k zamyšlení. Displej těchto telefonů má vrstvu proti odleskům a ta funguje, jen když je nad ní vzduch. Nalepíte sklo bez vlastní antireflexní vrstvy a odlesky jsou zpátky. Kdo hodně čte venku na slunci, může být bez skla spokojenější.</p>
<p>Sklo naopak kupte, když telefon nosíte v kapse s klíči a pískem z pískoviště, pracujete na stavbě nebo v dílně, nebo ho půjčujete dětem. A když vás první škrábanec bude mrzet víc než odlesky.</p>
<h2>Jak vybrat kryt</h2>
<ul>
<li><strong>Okraj kolem displeje.</strong> Položte telefon v krytu displejem na stůl. Sklo se nesmí dotýkat desky.</li>
<li><strong>Magnety.</strong> Pokud používáte nabíječku MagSafe nebo magnetickou peněženku, hledejte v názvu MagSafe. Kryt bez magnetů drží slabě.</li>
<li><strong>Přesný model.</strong> Sedmnáctka, 17 Pro a 17 Pro Max mají každá jiné rozměry i výřez na fotoaparát. Kryt vybírejte podle celého názvu telefonu, ne podle čísla.</li>
<li><strong>Povrch.</strong> Silikon dobře drží v ruce, zato chytá chlupy z kapsy. Průhledný plast klouže víc a jsou na něm vidět otisky, ale ukáže barvu telefonu.</li>
</ul>
<p>${sZbozim('fixed-magpure-kryt+apple-silikonovy-kryt-magsafe-17', `Levná cesta je ${z('fixed-magpure-kryt', 'průhledný FIXED MagPure')} za ${cenaOd('fixed-magpure-kryt')}. ${z('apple-silikonovy-kryt-magsafe-17', 'Silikonový kryt od Applu')} stojí ${cenaOd('apple-silikonovy-kryt-magsafe-17')} a ten rozdíl platíte za materiál a barvy, ne za bezpečnější pád.`)} Pro Air je ${z('apple-kryt-iphone-air-magsafe', 'zvlášť tenký kryt')}. Na zádech má 0,9 mm, takže od něj čekejte hlavně ochranu proti škrábancům.</p>
<h2>Jak nalepit sklo bez bublin</h2>
<ol>
<li>Jděte do koupelny a pusťte na minutu horkou sprchu. Pára srazí prach. Opravdu to funguje.</li>
<li>Sundejte kryt a displej otřete vlhkým a potom suchým měkkým hadříkem.</li>
<li>Zbylá zrnka seberte lepicí páskou. Každé, které tam necháte, udělá bublinu.</li>
<li>Nasaďte aplikátor, stáhněte fólii a sklo položte jedním pohybem.</li>
<li>Přejeďte prstem od středu ke krajům. Malé bubliny u okraje zmizí samy do dvou dnů, bublina s prachem ne.</li>
</ol>
<p>${z('fixed-full-cover-sklo', 'Sklo FIXED')} má v balení dva kusy, takže první pokus smíte pokazit. ${z('panzerglass-ceramic-ii')} je dražší a dodává se s rámečkem, který sklo navede na místo. Skla pro 17 Pro sedí podle výrobců i na 18 Pro.</p>
<h2>Kdy ochranu vyměnit</h2>
<p>Prasklé sklo sundejte hned, řeže do prstů a podruhé už nic nezachytí. Kryt vyměňte, když se roh vytáhl nebo praskl. A jednou za měsíc ho sundejte a vyklepejte. Písek pod krytem dokáže záda poškrábat lépe než klíče.</p>`,
    zboziH: 'Kryty a skla z článku', zbozi: ['fixed-magpure-kryt', 'apple-silikonovy-kryt-magsafe-17', 'fixed-full-cover-sklo', 'panzerglass-ceramic-ii'],
  }, {
    file: 'clanek-prodej-a-baterie.html', h1: 'Jak poznat stav baterie a připravit iPhone k prodeji', foto: 'iphone-16-ruzova', tvar: 'telefon',
    desc: 'Kde najít kapacitu baterie a počet cyklů, co čísla znamenají a jak iPhone před prodejem bezpečně vymazat.',
    odpoved: 'Kapacitu najdete v nastavení baterie. Nad 85 % je v pořádku, pod 80 % počítejte s výměnou. Před předáním zálohujte, odhlaste se a teprve potom mažte.',
    telo: `
<p>Tenhle článek čtou lidé ze dvou stran. Prodávající chce vědět, co má udělat, než telefon pustí z ruky. Kupující chce vědět, jestli nekupuje něčí starost. Kontrolují oba totéž.</p>
<h2>Kde zjistit stav baterie</h2>
<p>Otevřete ${cesta('Nastavení', 'Baterie')} a v ní položku se stavem nebo kondicí baterie, název se mezi verzemi systému mění. Uvidíte maximální kapacitu v procentech. Je to porovnání s baterií, když byla nová. Na iPhonu 15 a novějším tam najdete i počet nabíjecích cyklů.</p>
<p>Jeden cyklus znamená, že jste celkem spotřebovali 100 % kapacity. Dva dny po padesáti procentech jsou tedy jeden cyklus.</p>
${tab('Co znamená maximální kapacita baterie', ['Maximální kapacita', 'Co čekat', 'Co s tím'], [
  ['90 až 100 %', 'Jako nový telefon.', 'Nic.'],
  ['85 až 89 %', 'Večer je baterie níž než dřív.', 'Nic, případně zapněte limit nabití.'],
  ['80 až 84 %', 'Náročnější den nemusí vydržet.', 'Při koupi počítejte s výměnou do roka.'],
  ['pod 80 %', 'Telefon může v zimě zhasnout nebo se zpomalit.', 'Vyměnit baterii.'],
])}
<p>Apple uvádí, že baterie iPhonu 15 a novějších mají za ideálních podmínek udržet 80 % kapacity po 1 000 cyklech. U iPhonu 14 a starších je to 500 cyklů. Telefon nabíjený jednou denně tak na 500 cyklů dojde asi za rok a půl. Číslo v nastavení je odhad, o procento nebo dvě se nehádejte.</p>
<h2>Vyměněné díly</h2>
<p>V ${cesta('Nastavení', 'Obecné', 'Informace')} se u opravovaného telefonu objeví historie dílů a servisu. Ukazuje ji iPhone XR, XS a novější. U baterie nebo displeje tam bude, jestli je díl originální, použitý z jiného iPhonu, nebo neznámý. Neznámá baterie neznamená, že telefon nefunguje. Znamená, že procentům kapacity se nedá věřit a že cena má být nižší.</p>
<h2>Jak iPhone připravit k předání</h2>
<p>Pořadí má svůj důvod. Když začnete mazáním, přijdete o zálohu. Když ručně smažete kontakty a fotky ještě přihlášení k iCloudu, zmizí i z nového telefonu.</p>
<ol>
<li><strong>Zálohujte.</strong> Do iCloudu nebo do počítače. Jestli už máte nový telefon, ${a('clanek-prenos-dat.html', 'přeneste data')} a pár dní ho používejte.</li>
<li><strong>Zrušte párování Apple Watch.</strong> V aplikaci Watch, hodinky se přitom samy zazálohují.</li>
<li><strong>Odhlaste se.</strong> V ${cesta('Nastavení', '[vaše jméno]')} úplně dole. Zadáte heslo k účtu Apple a vypne se tím i Najít a zámek aktivace.</li>
<li><strong>Vymažte telefon.</strong> V ${cesta('Nastavení', 'Obecné')} je úplně dole položka pro přenos a reset a v ní volba smazat data a nastavení. Pokud máte eSIM, nechte ji smazat taky a nový QR kód si řekněte operátorovi.</li>
<li><strong>Vyndejte kartu SIM.</strong> Zní to hloupě. Přesto v zásuvce zůstává pravidelně.</li>
<li><strong>Sundejte kryt a sklo a telefon otřete.</strong> Kupující uvidí skutečný stav a vy se vyhnete dohadům.</li>
</ol>
<p>Hotový telefon po zapnutí vítá v několika jazycích. Pokud chce heslo k něčímu účtu, je na něm pořád zámek aktivace a nový majitel ho nepoužije. Vzdáleně ho odeberete na webu iCloudu v části Najít zařízení.</p>
<h2>Kontrola, když iPhone kupujete</h2>
<ul>
<li>Chtějte vidět uvítací obrazovku a projděte aktivaci na místě, dokud prodávající stojí vedle vás.</li>
<li>Číslo IMEI zobrazíte vytočením *#06#. Musí souhlasit s krabicí i s dokladem.</li>
<li>Vyzkoušejte Face ID, oba reproduktory, mikrofon, všechny fotoaparáty a nabíjení kabelem.</li>
<li>Na bílé obrazovce hledejte skvrny a na černé světlejší místa.</li>
<li>Kapacita přesně 100 % u tři roky starého telefonu znamená vyměněnou baterii. Podívejte se do historie dílů, jakou.</li>
</ul>
<h2>Na kolik telefon vyjde</h2>
<p>Nejvíc srazí cenu prasklý displej, potom prasklá záda a baterie pod 80 %. Drobné oděrky dělají méně, než si lidé myslí. Měnit displej těsně před prodejem se obvykle nevyplatí, opravu zaplatíte celou a zpátky dostanete část. Přibližnou částku si spočítáte ve ${a('vykup.html', 'výkupní kalkulačce')}, která rozepíše i jednotlivé srážky.</p>`,
    zboziH: 'Když vybíráte náhradu', zbozi: ['iphone-17', 'iphone-16', 'iphone-17-pro', 'apple-airtag-2'],
  }];
}

function stranka(c, vse, produkty) {
  const nadpisy = [];
  const telo = c.telo.replace(/<h2>(.*?)<\/h2>/g, (_, t) => { const id = bezDia(t); nadpisy.push([id, t]); return `<h2 id="${id}">${t}</h2>`; });
  const i = vse.indexOf(c), dalsi = [1, 2, 3].map(k => vse[(i + k) % vse.length]);
  const zbozi = c.zbozi.map(s => produkty.find(p => p.slug === s)).filter(Boolean);
  return {
    file: c.file, title: `${c.h1} | Poradna Ohryzek`, desc: c.desc, css: ['poradna'], nav: 'poradna.html', body: 'clanek',
    crumbs: [['Poradna', 'poradna.html'], [c.h1]],
    html: nb(`<article>
<header class="cl-hlava"><div class="obal cl-hlava-in"><div class="cl-uvod"><h1>${c.h1}</h1><p class="cl-odpoved">${c.odpoved}</p></div>
<div class="cl-foto cl-foto-${c.tvar}"><img src="${obr(c.foto, 800)}" width="800" height="800" alt="" fetchpriority="high"></div></div></header>
<div class="obal cl-telo"><nav class="cl-obsah" aria-label="Obsah článku"><ul>${nadpisy.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ul></nav>
<div class="proza">${telo}</div></div></article>
<section class="obal sekce cl-zbozi" aria-labelledby="zbozi-h"><div class="sekce-hl"><h2 id="zbozi-h">${c.zboziH}</h2></div><div class="mrizka">${zbozi.map(p => karta(p)).join('')}</div></section>
<section class="obal cl-dalsi" aria-labelledby="dalsi-h"><h2 id="dalsi-h">Další z poradny</h2><ul>${dalsi.map(d => `<li><a href="${d.file}">${d.h1}</a></li>`).join('')}<li><a href="poradna.html">Všechny články</a></li></ul></section>`),
  };
}

export default ({ produkty }) => {
  const vse = clanky(produkty), [prvni, ...ostatni] = vse;
  const poradna = {
    file: 'poradna.html', title: 'Poradna: výběr, nabíjení, ochrana a prodej iPhonu | Ohryzek', nav: 'poradna.html', css: ['poradna'], body: 'poradna', crumbs: [['Poradna']],
    desc: 'Šest článků o iPhonech bez omáčky: který vybrat, kolik úložiště, přenos dat, nabíjení, kryty a skla, stav baterie a prodej.',
    html: nb(`<section class="obal po-uvod"><h1>Poradna</h1><p>Šest věcí, na které se u iPhonů ptá každý. Krátkou odpověď máte rovnou tady, zdůvodnění je uvnitř.</p></section>
<section class="plocha po-prvni"><div class="obal po-prvni-in"><div class="po-prvni-text"><h2><a href="${prvni.file}">${prvni.h1}</a></h2><p>${prvni.odpoved}</p><a class="tl tl-lim" href="${prvni.file}">Porovnat modely ${ikona('sipka')}</a></div>
<div class="po-prvni-foto" aria-hidden="true"><img src="${obr('iphone-17-salvejova', 800)}" width="800" height="800" alt=""><img src="${obr('iphone-air-modra', 800)}" width="800" height="800" alt=""></div></div></section>
<section class="obal po-seznam" aria-label="Další články">${ostatni.map(c => `<article class="po-radek"><div class="po-foto po-foto-${c.tvar}${c.druhy ? ' po-foto-dva' : ''}">${[c.druhy, c.foto].filter(Boolean).map(x => `<img src="${obr(x, 400)}" width="400" height="400" alt="" loading="lazy" decoding="async">`).join('')}</div><div class="po-text"><h2><a href="${c.file}">${c.h1}</a></h2><p>${c.odpoved}</p></div></article>`).join('')}</section>
<section class="obal po-konec"><div class="po-konec-in"><h2>Nenašli jste odpověď</h2><p>Doprava, vrácení a záruka jsou v ${a('caste-dotazy.html', 'častých dotazech')}. Technické údaje dvou až čtyř telefonů vedle sebe ukáže ${a('porovnani.html', 'porovnání')}. A co by u nás vynesl starý telefon, spočítá ${a('vykup.html', 'výkupní kalkulačka')}.</p></div></section>`),
  };
  return [poradna, ...vse.map(c => stranka(c, vse, produkty))];
};
