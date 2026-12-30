// Texty k příslušenství. Údaje podle výrobců (viz zdroje u každého produktu), stav prosinec 2026.
// Položky „Není v balení: …“ zapisujte do baleni; na konci souboru se přesunou do pole vyhrady (blok „S čím počítejte“).
import { readFileSync, existsSync } from 'node:fs';

const nove = ['iphone-18-pro-max', 'iphone-18-pro', 'iphone-17-pro-max', 'iphone-17-pro', 'iphone-air', 'iphone-17', 'iphone-16'];
const uZ = new URL('./zanovni.json', import.meta.url);
const telefony = [...nove, ...(existsSync(uZ) ? JSON.parse(readFileSync(uZ, 'utf8')).map(p => p.slug) : [])];
// „zanovni-iphone-15-pro“ i „iphone-15-pro-zanovni“ → „iphone-15-pro“; z modelu pak generace a písmeno e
const model = s => s.replace(/-?(zanovni|repasovany|pouzity)-?/g, '');
const gen = s => (/iphone-air/.test(s) ? 17 : Number(s.match(/iphone-(\d+)/)?.[1] || 0));
const presne = (...m) => telefony.filter(s => m.includes(model(s)));           // kryty a skla: jen vyjmenované modely
const sMagSafe = telefony.filter(s => gen(s) >= 12 && !/iphone-16e/.test(s)); // magnety má řada 12 a novější, 16e ne
const sUsbC = telefony.filter(s => gen(s) >= 15);
const sIos26 = telefony.filter(s => gen(s) >= 11);
const naAdapter = telefony.filter(s => gen(s) >= 8);

const APPLE = 'https://www.apple.com/shop/product/', PODPORA = 'https://support.apple.com/en-us/', FIXED = 'https://fixed.zone/products/';

const texty = {
  'apple-silikonovy-kryt-magsafe-17': {
    perex: 'Silikonový kryt přímo od Applu pro iPhone 17, 17 Pro a 17 Pro Max. Zvenku hebký silikon, uvnitř podšívka z mikrovlákna, v zádech magnety MagSafe. Při nabíjení ho nemusíte sundávat.',
    odstavce: [
      { h: 'Ovládání fotoaparátu funguje i přes kryt', t: 'Místo výřezu je v krytu safírové sklíčko s vodivou vrstvou, která přenáší pohyb prstu na Ovládání fotoaparátu. Přejetí i stisk tak fungují stejně jako na holém telefonu. Ve spodních rozích jsou otvory pro popruh Crossbody od Applu, ten se prodává zvlášť.' },
      { h: 'Vyberte přesný model', t: 'iPhone 17 a 17 Pro jsou skoro stejně velké, fotoaparát ale mají každý jiný, takže si kryty nevymění. Na iPhone 16 žádná z variant nesedí. Pozor také na iPhone 18 Pro: plošinu s fotoaparáty má o kousek vyšší a Apple pro něj kryty z řady 17 jako kompatibilní neuvádí.' },
      { h: 'Co silikon neumí', t: 'Z džínů a kabelky na něm zůstane každé vlákno, u černé je to vidět nejvíc. Stačí ho otřít vlhkým hadříkem. Displej kryt nechrání, na ten je sklo.' },
    ],
    parametry: [
      ['Kryt', [['Materiál', 'silikon, uvnitř mikrovlákno'], ['MagSafe', 'ano, vestavěné magnety'], ['Ovládání fotoaparátu', 'safírové sklíčko s vodivou vrstvou'], ['Popruh Crossbody', 'lze připnout, prodává se zvlášť']]],
      ['Kompatibilita', [['Varianta iPhone 17', 'jen iPhone 17'], ['Varianta iPhone 17 Pro', 'jen iPhone 17 Pro'], ['Varianta iPhone 17 Pro Max', 'jen iPhone 17 Pro Max'], ['Bezdrátové nabíjení', 'MagSafe, Qi2 a Qi, kryt zůstává nasazený']]],
    ],
    baleni: ['Silikonový kryt s MagSafe na zvolený model', 'Není v balení: ochranné sklo ani popruh'],
    proKoho: 'Pro každého, kdo chce kryt, který neklouže v ruce a drží na nabíječce. Kdo nesnáší žmolky z kapsy, ať zváží průhledný.',
    hledat: 'obal pouzdro kryt silikon silikonovy silicone case magsafe iphone 17 pro max original apple cerny modry oranzovy fialovy',
    sedi: presne('iphone-17', 'iphone-17-pro', 'iphone-17-pro-max'),
    souvisi: ['fixed-full-cover-sklo', 'apple-magsafe-nabijecka', 'apple-finewoven-penezenka-magsafe', 'apple-pruhledny-kryt-magsafe-17'],
    zdroje: [APPLE + 'mgfh4zm/a/iphone-17-pro-silicone-case-with-magsafe-midnight', APPLE + 'mk9d4ll/a/crossbody-strap-black', 'https://macrumors.com/2026/09/18/iphone-17-pro-vs-iphone-18-pro-case-compatibility'],
  },

  'apple-pruhledny-kryt-magsafe-17': {
    perex: 'Průhledný kryt od Applu pro iPhone 17, 17 Pro a 17 Pro Max. Pevný polykarbonát s pružnějším materiálem na bocích, aby šel nasadit bez páčení. Barva telefonu zůstane vidět, na zádech přibude kroužek magnetů.',
    odstavce: [
      { h: 'Žloutnutí a škrábance', t: 'Apple uvádí, že materiál i povrch upravil tak, aby časem nežloutly, a zvenku i zevnitř přidal vrstvu proti poškrábání. Je to jeho tvrzení, doba záruky na čirost k tomu napsaná není. Drobné vlasové škrábance se na lesklém plastu po čase objeví a jsou vidět víc než na silikonu.' },
      { h: 'Magnety a tlačítka', t: 'Kroužek MagSafe je do krytu zalitý, nabíječka i peněženka na něm drží bez nálepek. Ovládání fotoaparátu má vlastní safírové sklíčko a reaguje i na přejetí prstem.' },
      { h: 'Na který telefon', t: 'Každá velikost je na jeden konkrétní model. Na iPhone 18 Pro ani iPhone 16 se nehodí. Popruh Crossbody k němu Apple pro řadu 17 neuvádí, k tomu vezměte silikonový kryt.' },
    ],
    parametry: [
      ['Kryt', [['Materiál', 'čirý polykarbonát a pružné boky'], ['Povrch', 'vrstva proti poškrábání zvenku i uvnitř'], ['MagSafe', 'ano, vestavěné magnety'], ['Ovládání fotoaparátu', 'safírové sklíčko s vodivou vrstvou']]],
      ['Kompatibilita', [['Varianta iPhone 17', 'jen iPhone 17'], ['Varianta iPhone 17 Pro', 'jen iPhone 17 Pro'], ['Varianta iPhone 17 Pro Max', 'jen iPhone 17 Pro Max'], ['Bezdrátové nabíjení', 'MagSafe a Qi, kryt zůstává nasazený']]],
    ],
    baleni: ['Průhledný kryt s MagSafe na zvolený model', 'Není v balení: ochranné sklo'],
    proKoho: 'Pro ty, kdo si barvu telefonu vybírali půl hodiny a nechtějí ji schovat.',
    hledat: 'obal pouzdro kryt pruhledny ciry transparentni clear case magsafe iphone 17 pro max original apple',
    sedi: presne('iphone-17', 'iphone-17-pro', 'iphone-17-pro-max'),
    souvisi: ['fixed-magpure-kryt', 'fixed-full-cover-sklo', 'apple-magsafe-nabijecka', 'apple-silikonovy-kryt-magsafe-17'],
    zdroje: [APPLE + 'mgf24ll/a/iphone-17-clear-case-with-magsafe', APPLE + 'mgft4ll/a/iphone-17-pro-clear-case-with-magsafe', APPLE + 'mgfw4ll/a/iphone-17-pro-max-clear-case-with-magsafe', APPLE + 'mk9d4ll/a/crossbody-strap-black'],
  },

  'apple-kryt-iphone-air-magsafe': {
    perex: 'Poloprůhledný kryt od Applu jen pro iPhone Air. Záda mají 0,9 mm, takže Air zůstane tenký i v obalu. MagSafe funguje a drží na něm i baterie pro Air.',
    odstavce: [
      { h: 'Devět desetin milimetru', t: 'Zadní deska je jen o málo silnější než platební karta, tvar jí drží rámeček z polykarbonátu. Zvenku je kryt vysoce lesklý, zevnitř jemně matný. Barva telefonu přes něj prosvítá, ale ne ostře jako přes čirý plast.' },
      { h: 'Co se vejde na záda', t: 'V krytu jsou magnety, nabíječku MagSafe i MagSafe baterii pro iPhone Air přiložíte rovnou na něj. Ovládání fotoaparátu funguje a do otvorů dole jde připnout popruh Crossbody, který se prodává zvlášť.' },
      { h: 'Kde má hranice', t: 'Tenký kryt ochrání hlavně před škrábanci od klíčů a stolu. Pád na dlažbu zmírní méně než tlustší obal, s tím je potřeba počítat. Na žádný jiný iPhone nesedí.' },
    ],
    parametry: [
      ['Kryt', [['Tloušťka zad', '0,9 mm'], ['Rám', 'polykarbonát'], ['Povrch', 'zvenku lesklý, uvnitř jemně matný'], ['MagSafe', 'ano, vestavěné magnety'], ['Popruh Crossbody', 'lze připnout, prodává se zvlášť']]],
      ['Kompatibilita', [['Telefon', 'jen iPhone Air'], ['Bezdrátové nabíjení', 'MagSafe a Qi, kryt zůstává nasazený']]],
    ],
    baleni: ['Kryt s MagSafe pro iPhone Air', 'Není v balení: ochranné sklo ani popruh'],
    proKoho: 'Pro majitele Airu, kteří si ho nekoupili proto, aby z něj obalem udělali normálně tlustý telefon.',
    hledat: 'obal pouzdro kryt iphone air case magsafe tenky pruhledny ledova sedava frost shadow original apple',
    sedi: presne('iphone-air'),
    souvisi: ['iphone-air', 'apple-magsafe-baterie-iphone-air', 'apple-magsafe-nabijecka', 'apple-finewoven-penezenka-magsafe'],
    zdroje: [APPLE + 'mgh34ll/a/iphone-air-case-with-magsafe-frost', APPLE + 'mgh24ll/a/iphone-air-case-with-magsafe-shadow', PODPORA + '124952'],
  },

  'fixed-magpure-kryt': {
    perex: 'Čirý kryt od české značky FIXED s magnety pro MagSafe. Záda z tvrzeného polykarbonátu, boky a rohy z pružného TPU. Proti originálu od Applu ušetříte, safírové sklíčko nad Ovládáním fotoaparátu ale výrobce neuvádí.',
    odstavce: [
      { h: 'Tvrdá záda, měkké rohy', t: 'Polykarbonát vzadu drží tvar, TPU po obvodu pohltí náraz a snáz se nasazuje. Okraje kolem displeje a fotoaparátu jsou vyšší, telefon položený na stůl se proto neopírá o sklo.' },
      { h: 'MagSafe i obyčejné Qi', t: 'Magnetický kroužek drží nabíječku, peněženku i držák do auta. Nabíjet jde i na běžné podložce Qi, jen bez přitažení na střed. Jak rychle, to záleží na nabíječce a adaptéru, kryt sám výkon nezvýší.' },
      { h: 'Dvě varianty, dva telefony', t: 'Máme ho pro iPhone 17 a pro iPhone 17 Pro a mezi sebou se zaměnit nedají, protože mají jiný výřez pro fotoaparát. Na iPhone 16 nesedí. Pro iPhone 18 Pro ho nedoporučujeme, má o něco vyšší plošinu s fotoaparáty.' },
    ],
    parametry: [
      ['Kryt', [['Záda', 'tvrzený polykarbonát'], ['Boky a rohy', 'TPU'], ['MagSafe', 'ano, vestavěné magnety'], ['Okraje', 'zvýšené u displeje i fotoaparátu']]],
      ['Kompatibilita', [['Varianta iPhone 17', 'jen iPhone 17'], ['Varianta iPhone 17 Pro', 'jen iPhone 17 Pro'], ['Bezdrátové nabíjení', 'MagSafe a Qi, kryt zůstává nasazený']]],
    ],
    baleni: ['Kryt FIXED MagPure na zvolený model', 'Není v balení: ochranné sklo'],
    proKoho: 'Pro ty, kdo chtějí průhledný kryt s magnety a logo Applu na krabičce jim nechybí.',
    hledat: 'obal pouzdro kryt pruhledny ciry levny fixed magpure magsafe tpu iphone 17 pro',
    sedi: presne('iphone-17', 'iphone-17-pro'),
    souvisi: ['fixed-full-cover-sklo', 'apple-pruhledny-kryt-magsafe-17', 'apple-magsafe-nabijecka', 'fixed-magpowerstation-3v1'],
    zdroje: [FIXED + 'zadni-kryt-fixed-magpure-s-podporou-magsafe-pro-apple-iphone-17-ciry', 'https://fixed.zone/collections/na-telefon/products/zadni-kryt-fixed-magpure-s-podporou-magsafe-pro-apple-iphone-17-pro-ciry'],
  },

  'apple-finewoven-penezenka-magsafe': {
    perex: 'Tenká peněženka z tkaniny FineWoven, která drží na zádech iPhonu magnetem. Vejdou se do ní tři karty. Když ji někde necháte, aplikace Najít ukáže, kde se od telefonu odpojila.',
    odstavce: [
      { h: 'Tři karty a dost', t: 'Občanka, platební karta, řidičák. Na mince ani bankovky místo není. Karty jsou uvnitř odstíněné, magnety telefonu jim proto neublíží.' },
      { h: 'Najít ukáže poslední místo', t: 'Peněženka nemá vlastní polohový čip jako AirTag. Telefon si zapamatuje, kde se od něj oddělila, a dá vám vědět. Kam putovala potom, už nezjistíte. Potřebujete iPhone 12 nebo novější s aktuálním iOS a zapnutou službou Najít.' },
      { h: 'Před nabíjením ji sundejte', t: 'Mezi telefonem a bezdrátovou nabíječkou nemá peněženka ani karty co dělat. Drží na holém iPhonu i na krytu s MagSafe, na krytu bez magnetů nedrží.' },
    ],
    parametry: [
      ['Peněženka', [['Materiál', 'tkanina FineWoven'], ['Kapacita', 'nejvýš 3 karty'], ['Ochrana karet', 'odstínění proti magnetům'], ['Uchycení', 'magnety MagSafe'], ['Služba Najít', 'poslední známé místo odpojení']]],
      ['Kompatibilita', [['Telefon', 'iPhone 12 a novější s MagSafe'], ['Přes kryt', 'jen kryt s MagSafe'], ['iPhone 16e', 'ne, nemá magnety']]],
    ],
    baleni: ['Peněženka FineWoven s MagSafe', 'Není v balení: karty, kryt na telefon ani AirTag'],
    proKoho: 'Pro ty, kdo nosí tři karty. Kdo jich nosí jedenáct a k tomu účtenky od léta, ať zůstane u klasické peněženky.',
    hledat: 'penezenka wallet pouzdro na karty drzak karet magsafe finewoven latkova tkanina apple oranzova modra cerna',
    sedi: sMagSafe,
    souvisi: ['apple-airtag-2', 'apple-silikonovy-kryt-magsafe-17', 'apple-kryt-iphone-air-magsafe', 'apple-magsafe-nabijecka'],
    zdroje: [APPLE + 'mk9l4zm/a/iphone-finewoven-wallet-with-magsafe-black', 'https://support.apple.com/en-asia/105096', 'https://support.apple.com/guide/iphone/magsafe-chargers-and-battery-packs-iphac0f12e49/ios'],
  },

  'apple-magsafe-nabijecka': {
    perex: 'Kulatá bezdrátová nabíječka, která se na záda iPhonu přitáhne magnetem. S adaptérem 30 W a víc nabíjí řady 17 a 18 Pro rychlostí až 25 W, iPhone 16 o něco pomaleji. Adaptér v krabici není, je potřeba vlastní.',
    odstavce: [
      { h: 'Výkon záleží na adaptéru', t: 'Pro nejvyšší rychlost potřebuje USB-C adaptér s výkonem aspoň 30 W. S naším 20W adaptérem nabíjet bude, jen pomaleji. Do starého hranatého adaptéru s USB-A ji nezapojíte vůbec, na konci kabelu je USB-C.' },
      { h: 'Kolik který iPhone zvládne', t: 'iPhone 17, 17 Pro, 18 Pro a jejich verze Max jdou až na 25 W, iPhone 16 na 22,5 W a iPhone Air na 20 W. iPhone 12 až 15 bere nejvýš 15 W. Jsou to špičkové hodnoty, telefon si výkon sám ubírá, když se zahřeje nebo se blíží plnému nabití.' },
      { h: 'Metr, nebo dva', t: 'Kabel je do nabíječky napevno zabudovaný a vyměnit nejde. Na noční stolek obvykle stačí metr, za postel nebo pod pracovní stůl si vezměte dvoumetrovou. Před přiložením sundejte z telefonu peněženku s kartami.' },
    ],
    parametry: [
      ['Nabíjení', [['iPhone 17, 17 Pro, 18 Pro', 'až 25 W'], ['iPhone 16', 'až 22,5 W'], ['iPhone Air', 'až 20 W'], ['iPhone 12 až 15', 'až 15 W'], ['iPhone 8 až 11 (Qi)', 'až 7,5 W, bez magnetu'], ['Doporučený adaptér', 'USB-C, 30 W a víc']]],
      ['Provedení', [['Standard', 'MagSafe, Qi2 25W, Qi'], ['Kabel', 'pevný, USB-C, 1 m nebo 2 m podle varianty']]],
    ],
    baleni: ['Nabíječka MagSafe s pevným kabelem USB-C (1 m nebo 2 m)', 'Není v balení: napájecí adaptér do zásuvky'],
    proKoho: 'Pro ty, kdo chtějí večer telefon jen položit. Kdo spěchá ráno, nabije rychleji kabelem.',
    hledat: 'nabijecka bezdratova magsafe qi2 25w magneticka charger wireless 1m 2m kabel apple nabijeni',
    sedi: sMagSafe,
    souvisi: ['apple-35w-dual-usb-c-adapter', 'apple-20w-usb-c-adapter', 'fixed-magpowerstation-3v1', 'apple-silikonovy-kryt-magsafe-17'],
    zdroje: [APPLE + 'mgd74ll/a/magsafe-charger-1-m', APPLE + 'mgdm4ll/a/magsafe-charger-2-m', PODPORA + '105047', PODPORA + '148590'],
  },

  'fixed-magpowerstation-3v1': {
    perex: 'Hliníkový stojánek od značky FIXED, na který večer odložíte iPhone, Apple Watch i AirPods. Do zásuvky vede jediný kabel. Ten v krabici je, adaptér k němu ne.',
    odstavce: [
      { h: 'Kam co patří', t: 'Telefon drží magnetem na kulaté ploše vpředu a je na něj vidět i při nabíjení. Hodinky mají místo nahoře, sluchátka v pouzdře s bezdrátovým nabíjením dole na podstavci. Nabíjecí plochy jsou pogumované silikonem, aby se nic neodřelo.' },
      { h: 'Rychlost je na noc, ne na spěch', t: 'Výrobce uvádí až 15 W pro telefon, 3,5 W pro sluchátka a 2,5 W pro hodinky. Do rána je nabité všechno. Jestli chcete z iPhonu 17 nebo 18 Pro dostat plných 25 W bezdrátově, vezměte místo stojánku nabíječku MagSafe od Applu.' },
      { h: 'Adaptér potřebuje aspoň 25 W', t: 'FIXED doporučuje USB-C adaptér s Power Delivery 3.0 a výkonem nejméně 25 W. Náš 35W to splňuje, 20W už ne: všechna tři zařízení najednou by na něm neběžela na plný výkon.' },
    ],
    parametry: [
      ['Nabíjení', [['iPhone', 'až 15 W'], ['Sluchátka (Qi)', 'až 3,5 W'], ['Apple Watch', 'až 2,5 W'], ['Doporučený adaptér', 'USB-C, Power Delivery 3.0, 25 W a víc']]],
      ['Provedení', [['Materiál', 'hliník a plast'], ['Rozměry', '118 × 107 × 68 mm'], ['Hmotnost', '194 g']]],
      ['Kompatibilita', [['Telefon', 'iPhone 12 a novější s MagSafe'], ['Kryt', 'bez krytu nebo s krytem s MagSafe'], ['Sluchátka', 'AirPods s bezdrátovým pouzdrem a jiná s Qi']]],
    ],
    baleni: ['Stojánek FIXED MagPowerstation Alu', 'Kabel USB-C', 'Není v balení: napájecí adaptér do zásuvky'],
    proKoho: 'Pro domácnost, kde se večer hledají tři kabely. Kdo nemá Apple Watch, zaplatí zbytečně za plochu nahoře.',
    hledat: 'nabijecka bezdratova stojanek stanice 3v1 3 v 1 magsafe apple watch hodinky airpods sluchatka fixed magpowerstation alu',
    sedi: sMagSafe,
    souvisi: ['apple-35w-dual-usb-c-adapter', 'apple-magsafe-nabijecka', '3mk-safecell-magsafe-powerbanka', 'fixed-magpure-kryt'],
    zdroje: ['https://fixed.zone/en/products/stojanek-s-bezdratovym-nabijenim-3v1-fixed-magpowerstation-alu-s-podporou-uchyceni-magsafe-15w-3-5w-2-5w-space-gray', 'https://www.datart.cz/bezdratova-nabijecka-fixed-magpowerstation-alu-3v1-magsafe-15w-3-5w-2-5w-fixmpos-al-gr-seda'],
  },

  'apple-20w-usb-c-adapter': {
    perex: 'Malý adaptér do zásuvky s jedním USB-C. K novému iPhonu ho Apple nepřidává, takže jestli doma žádný USB-C adaptér nemáte, začněte tady. Kabel se kupuje zvlášť.',
    odstavce: [
      { h: 'Jak rychle nabije', t: 'Apple uvádí 50 % baterie asi za 30 minut u iPhonu 16 a Air, vždy kabelem. Skutečný čas se liší podle teploty, stáří baterie a toho, co na telefonu právě děláte.' },
      { h: 'Na co už nestačí', t: 'iPhone 17 a 17 Pro umí polovinu baterie za 20 minut, ale až se 40W adaptérem. iPhone 18 Pro si na 15 minut řekne o 60 W. Na dvacítce se nabijí také, jen jim to potrvá déle. Totéž platí pro bezdrátovou nabíječku MagSafe, ta chce na plný výkon 30 W.' },
      { h: 'Kabel musí mít USB-C na obou koncích', t: 'K iPhonu 15 a novějšímu patří USB-C na USB-C, ten bývá v krabici s novým telefonem. iPhone 14 a starší potřebuje kabel USB-C na Lightning. Kabel s klasickým USB-A do adaptéru nezasunete.' },
    ],
    parametry: [
      ['Adaptér', [['Výkon', '20 W'], ['Výstup', '1× USB-C'], ['Zástrčka', 'evropská']]],
      ['Kompatibilita', [['iPhone', 'rychlé nabíjení od iPhonu 8, se správným kabelem'], ['Ostatní', 'AirPods, Apple Watch, iPad a další zařízení s USB-C']]],
    ],
    baleni: ['20W USB-C napájecí adaptér', 'Není v balení: nabíjecí kabel'],
    proKoho: 'Pro iPhone Air a iPhone 16, nebo jako druhý adaptér do práce. Majitelé řady 17 a 18 Pro ocení silnější.',
    hledat: 'adapter nabijecka do zasuvky 20w usb-c usbc zastrcka hlavice kostka rychlonabijeni charger apple',
    sedi: naAdapter,
    souvisi: ['apple-usb-c-kabel-opleteny', 'apple-35w-dual-usb-c-adapter', 'apple-magsafe-nabijecka', 'apple-magsafe-baterie-iphone-air'],
    zdroje: [APPLE + 'mwvv3am/a/20w-usb-c-power-adapter', PODPORA + '102574', PODPORA + '120548', 'https://www.apple.com/iphone-18-pro/specs/'],
  },

  'apple-35w-dual-usb-c-adapter': {
    perex: 'Adaptér s dvěma USB-C, který nabije telefon a k němu ještě hodinky, sluchátka nebo druhý telefon. Dohromady dá 35 W a sám si je rozdělí. Kabely v krabici nejsou.',
    odstavce: [
      { h: 'Jak se výkon dělí', t: 'Jedno zařízení může dostat až 35 W. Dva iPhony nebo iPhone s iPadem mají každý nejvýš 17,5 W. Když k iPhonu připojíte Apple Watch nebo AirPods, telefon dostane až 27,5 W a drobnost až 7,5 W. Rozhoduje o tom adaptér, na pořadí zapojení nezáleží.' },
      { h: 'Dobrý parťák pro MagSafe', t: 'Nabíječka MagSafe od Applu potřebuje na plných 25 W adaptér s 30 W a víc. Tenhle to splní, dokud je zapojená sama. S druhým telefonem ve vedlejším portu se zpomalí obojí.' },
      { h: 'Ani 35 W není strop', t: 'Nejrychlejší nabíjení kabelem chce u iPhonu 17 a 17 Pro 40 W, u iPhonu 18 Pro 60 W. V praxi jde o minuty. Notebook MacBook na něm nabijete taky, při práci ale pomalu.' },
    ],
    parametry: [
      ['Adaptér', [['Výkon', '35 W celkem'], ['Výstup', '2× USB-C'], ['Dva telefony najednou', 'až 17,5 W pro každý'], ['iPhone a Apple Watch nebo AirPods', 'až 27,5 W a 7,5 W']]],
      ['Kompatibilita', [['iPhone', 'iPhone 8 a novější, se správným kabelem'], ['Ostatní', 'iPad, Apple Watch, AirPods a další zařízení s USB-C']]],
    ],
    baleni: ['35W napájecí adaptér se dvěma porty USB-C', 'Není v balení: nabíjecí kabely'],
    proKoho: 'Pro páry, na cesty a ke stojánku 3v1. Kdo nabíjí jen jeden telefon přes noc, vystačí s dvacítkou.',
    hledat: 'adapter nabijecka do zasuvky 35w dva porty dvojity dual usb-c usbc hlavice rychlonabijeni charger apple',
    sedi: naAdapter,
    souvisi: ['apple-usb-c-kabel-opleteny', 'apple-magsafe-nabijecka', 'fixed-magpowerstation-3v1', 'apple-20w-usb-c-adapter'],
    zdroje: [PODPORA + '111805', APPLE + 'mw2k3am/a/35w-dual-usb-c-port-power-adapter', PODPORA + '105047', PODPORA + '102574'],
  },

  'apple-usb-c-kabel-opleteny': {
    perex: 'Opletený kabel od Applu s USB-C na obou koncích. Metrový zvládne 60 W, dvoumetrový 240 W. Je to kabel na nabíjení: data přenáší jen rychlostí USB 2.',
    odstavce: [
      { h: 'Metr, nebo dva', t: 'Na iPhone stačí výkonem oba, i iPhone 18 Pro si řekne nejvýš o 60 W. Dvoumetrový berte kvůli délce, nebo když jím chcete nabíjet i větší MacBook. Metrový kabel navíc najdete v krabici s novým iPhonem, takže často dává větší smysl ten delší.' },
      { h: 'Na velká videa vezměte jiný', t: 'USB 2 znamená nejvýš 480 Mb/s. iPhone 17 Pro a 18 Pro umí přes USB 3 až 10 Gb/s, s tímhle kabelem ale tak rychle nepojedou. Pokud často stahujete záběry ve 4K do počítače, potřebujete kabel USB 3.' },
      { h: 'Na který telefon', t: 'Pasuje do iPhonu 15 a všech novějších, do iPadů, MacBooků a sluchátek s USB-C. iPhone 14 a starší má Lightning a s tímhle kabelem si nerozumí. Rychlost nabíjení vždycky určuje i adaptér, ten se prodává zvlášť.' },
    ],
    parametry: [
      ['Kabel', [['Konektory', 'USB-C na USB-C'], ['Varianta 1 m', 'nabíjení až 60 W'], ['Varianta 2 m', 'nabíjení až 240 W'], ['Data', 'USB 2, nejvýš 480 Mb/s'], ['Povrch', 'textilní oplet']]],
      ['Kompatibilita', [['iPhone', 'iPhone 15 a novější'], ['iPhone 14 a starší', 'ne, mají Lightning']]],
    ],
    baleni: ['Kabel USB-C (1 m nebo 2 m podle varianty)', 'Není v balení: napájecí adaptér do zásuvky'],
    proKoho: 'Pro ty, kterým metr z krabice nedosáhne ze zásuvky na gauč.',
    hledat: 'kabel usb-c usbc nabijeci snura draty 1m 2m 60w 240w opleteny typ c apple iphone 15 16 17 18',
    sedi: sUsbC,
    souvisi: ['apple-20w-usb-c-adapter', 'apple-35w-dual-usb-c-adapter', '3mk-safecell-magsafe-powerbanka', 'apple-magsafe-nabijecka'],
    zdroje: [APPLE + 'mw493am/a/60w-usb-c-charge-cable-1-m', APPLE + 'myqt3am/a/240w-usb-c-charge-cable-2-m', PODPORA + '105099', PODPORA + '148590'],
  },

  'fixed-full-cover-sklo': {
    perex: 'Dvě tvrzená skla s černým rámečkem přes celý displej a aplikátor, který je usadí na střed. Pro iPhone 17 a 17 Pro. Druhé sklo je pro případ, že se první lepení nepovede, nebo povede a pak spadne telefon.',
    odstavce: [
      { h: 'Lepení bez bublin', t: 'Aplikátor nasadíte na telefon a sklo přitlačíte, poloha je daná rámečkem. Displej předtím pečlivě očistěte, nejlépe v koupelně, kde je ve vzduchu méně prachu. Jedno zrnko pod sklem uvidíte každý den.' },
      { h: 'Co sklo vydrží', t: 'Je silné 0,33 mm, hrany má zaoblené (2.5D) a lepí celou plochou. Vrstva proti otiskům časem slábne, to je u skel běžné. Sklo má prasknout místo displeje, za nezničitelné ho tedy nepovažujte.' },
      { h: 'Která varianta na který telefon', t: 'Sklo pro iPhone 17 berte jen na iPhone 17. Sklo pro 17 Pro podle výrobce sedí i na iPhone 18 Pro, displej mají stejně velký. Na verze Max, iPhone Air ani iPhone 16 nesedí ani jedno. S většinou krytů se podle výrobce snese.' },
    ],
    parametry: [
      ['Sklo', [['Počet v balení', '2 ks'], ['Tloušťka', '0,33 mm'], ['Hrany', 'zaoblené, 2.5D'], ['Lepení', 'celou plochou'], ['Povrch', 'oleofobní vrstva proti otiskům'], ['Rámeček', 'černý']]],
      ['Kompatibilita', [['Varianta iPhone 17', 'iPhone 17'], ['Varianta iPhone 17 Pro', 'iPhone 17 Pro a iPhone 18 Pro']]],
    ],
    baleni: ['2× tvrzené sklo FIXED Full-Cover', 'Aplikátor na zvolený model', 'Není v balení: kryt na telefon'],
    proKoho: 'Pro všechny, kdo nosí telefon v kapse s klíči. Dvě skla vyjdou levněji než jedna oprava displeje.',
    hledat: 'tvrzene sklo ochranne sklo na displej folie ochrana displeje fixed full cover aplikator iphone 17 pro 18 pro',
    sedi: presne('iphone-17', 'iphone-17-pro', 'iphone-18-pro'),
    souvisi: ['panzerglass-ceramic-ii', 'fixed-magpure-kryt', 'apple-silikonovy-kryt-magsafe-17', 'apple-pruhledny-kryt-magsafe-17'],
    zdroje: [FIXED + 'tvrzene-sklo-fixed-full-cover-s-aplikatorem-pro-apple-iphone-17-pro-2ks-cerne', FIXED + 'tvrzene-sklo-fixed-full-cover-2ks-s-anti-dust-aplikatorem-pro-apple-iphone-17-cerne', 'https://fixed.zone/collections/iphone-18-pro'],
  },

  'apple-airtag-2': {
    perex: 'Druhá generace AirTagu. Přesné hledání dosáhne až o polovinu dál než dřív a reproduktor je o 50 % hlasitější, takže klíče najdete i v zimní bundě za botníkem. Funguje jen s iPhonem nebo iPadem.',
    odstavce: [
      { h: 'Doma i na druhém konci města', t: 'Nablízko vás iPhone navede šipkou a vzdáleností. Když je AirTag daleko, hlásí jeho polohu anonymně zařízení Applu, která projdou kolem. V centru města to bude aktuální, na chalupě bez sousedů si počkáte, až někdo s iPhonem půjde na houby.' },
      { h: 'Co k němu potřebujete', t: 'iPhone s iOS 26 nebo novějším a účet Apple. Delší dosah přesného hledání mají iPhone 15 a novější kromě modelů 16e a 17e. S telefonem s Androidem AirTag nespárujete.' },
      { h: 'Na lidi ani na zloděje není', t: 'Je na věci, které patří vám. Když cizí AirTag cestuje s někým jiným, telefon ho upozorní, a to i na Androidu. Zloděje tím pádem varuje taky. Baterii CR2032 vyměníte sami asi po roce, některé knoflíkové články s hořkou vrstvou ale nemusí fungovat.' },
    ],
    parametry: [
      ['AirTag', [['Průměr a výška', '31,9 × 8,0 mm'], ['Hmotnost', '11,8 g'], ['Odolnost', 'IP67, 1 m pod vodou nejdéle 30 minut'], ['Čip', 'Ultra Wideband 2. generace, Bluetooth, NFC'], ['Baterie', 'CR2032, vyměnitelná, výdrž přes rok']]],
      ['Kompatibilita', [['Telefon', 'iPhone s iOS 26 a novějším'], ['Přesné hledání na hodinkách', 'Apple Watch Series 9 a Ultra 2 nebo novější'], ['Android', 'nejde spárovat']]],
    ],
    baleni: ['1 nebo 4 AirTagy podle varianty', 'Baterie CR2032 vložená v každém z nich', 'Dokumentace', 'Není v balení: klíčenka ani poutko, AirTag sám dírku nemá'],
    proKoho: 'Na klíče, batoh, kufr do letadla. Kdo ho chce na klíče, ať rovnou počítá s klíčenkou.',
    hledat: 'airtag air tag 2 lokator sledovac hledac klicu gps privesek kufr klice najit druha generace apple',
    sedi: sIos26,
    souvisi: ['apple-finewoven-penezenka-magsafe', 'apple-usb-c-kabel-opleteny', '3mk-safecell-magsafe-powerbanka'],
    zdroje: [PODPORA + '126203', 'https://www.apple.com/newsroom/2026/01/apple-introduces-new-airtag-with-expanded-range-and-improved-findability/', PODPORA + '102600', 'https://support.apple.com/en-gb/119874'],
  },

  'apple-magsafe-baterie-iphone-air': {
    perex: 'Tenká baterie, která se přicvakne na záda iPhonu Air a přidá mu až 65 % nabití. Apple s ní udává až 40 hodin videa místo 27. Je výhradně pro Air, na jiné iPhony se nevejde.',
    odstavce: [
      { h: 'Nabíjení na cestě a u stolu', t: 'Telefon nabíjí bezdrátově až 12 W, takže spíš dobíjí, než dohání. U stolu ji připojte kabelem k adaptéru aspoň 20 W a nabíjet se bude baterie i telefon. Nejrychleji to jde s adaptérem 30 W a víc.' },
      { h: 'Ven vede i USB-C', t: 'Z portu USB-C můžete dobít drobnosti, třeba pouzdro od sluchátek. Baterie drží na holém telefonu i na krytu s MagSafe. Stav ukazuje kontrolka: zelená znamená plno, oranžová chce ještě chvíli počkat.' },
      { h: 'Proč jen Air', t: 'Je přesně na výšku iPhonu Air a u ostatních modelů překáží fotoaparát. Kdo má jiný iPhone, ať se podívá na powerbanku 3mk. Kapacitu v mAh Apple nezveřejňuje, proto ji tu nenajdete.' },
    ],
    parametry: [
      ['Baterie', [['Přidá telefonu', 'až 65 % nabití'], ['Video s baterií', 'až 40 hodin (bez ní až 27)'], ['Bezdrátový výkon', 'až 12 W'], ['Port', 'USB-C, nabíjí baterii i drobná zařízení'], ['Kapacita v mAh', 'Apple neuvádí']]],
      ['Kompatibilita', [['Telefon', 'jen iPhone Air'], ['Přes kryt', 'ano, s krytem s MagSafe'], ['Doporučený adaptér', 'USB-C, aspoň 20 W, nejlépe 30 W a víc']]],
    ],
    baleni: ['MagSafe baterie pro iPhone Air', 'Není v balení: kabel USB-C ani napájecí adaptér'],
    proKoho: 'Pro majitele Airu na dlouhé dny mimo zásuvku. Přes běžný pracovní den ji většinou necháte v tašce.',
    hledat: 'baterie powerbanka power bank externi pridavna magsafe battery iphone air apple nabijeni na cesty',
    sedi: presne('iphone-air'),
    souvisi: ['iphone-air', 'apple-kryt-iphone-air-magsafe', 'apple-usb-c-kabel-opleteny', 'apple-35w-dual-usb-c-adapter'],
    zdroje: [PODPORA + '125312', PODPORA + '124952', 'https://www.apple.com/iphone-air/specs/', 'https://www.tomsguide.com/phones/iphones/iphone-airs-magsafe-battery-wont-work-on-iphone-17-but-it-could-charge-your-airpods'],
  },

  'panzerglass-ceramic-ii': {
    perex: 'Ochrana displeje ze sklokeramiky, dražší a odolnější než běžné tvrzené sklo. Pro iPhone 17 Pro, podle výrobce sedí i na 18 Pro. V krabici je jeden kus, takže lepení nechte na chvíli, kdy vás nikdo neruší.',
    odstavce: [
      { h: 'Čím se liší od běžného skla', t: 'Materiál dodává japonská Ohara. PanzerGlass uvádí, že je pětkrát pevnější než jeho dosavadní nejsilnější sklo a že vydrží pád 320gramové ocelové koule z 2,5 metru. Je to test výrobce v laboratoři, telefonu na schodech úplně stejnou jistotu nedá.' },
      { h: 'Nasazení s EasyAlignerem', t: 'Instalační rámeček EasyAligner sklo vystředí za vás. V krabici je návod a kód QR s videem, vyplatí se ho pustit předem. Lepí se nasucho a celou plochou.' },
      { h: 'Místo pro kryt', t: 'Sklo zakrývá celou přední plochu, u kraje ale nechává úzkou mezeru, aby se vedle něj vešel kryt. Na iPhone 17 bez Pro existuje jiná verze, tahle na něj nepatří. Nesedí ani na 17 Pro Max.' },
    ],
    parametry: [
      ['Sklo', [['Materiál', 'sklokeramika Ohara'], ['Počet v balení', '1 ks'], ['Lepení', 'nasucho, celou plochou'], ['Instalace', 'rámeček EasyAligner'], ['Barva', 'průhledné']]],
      ['Kompatibilita', [['Telefon', 'iPhone 17 Pro a iPhone 18 Pro'], ['Kryty', 'nechává místo pro kryt']]],
    ],
    baleni: ['1× ochranné sklo PanzerGlass Ceramic II', 'Instalační rámeček EasyAligner', 'Návod s odkazem na video', 'Není v balení: náhradní sklo ani kryt'],
    proKoho: 'Pro ty, kterým telefon padá častěji, než by si přáli přiznat.',
    hledat: 'tvrzene sklo ochranne sklo na displej keramicke sklokeramika folie panzerglass panzer glass ceramic easyaligner iphone 17 pro 18 pro',
    sedi: presne('iphone-17-pro', 'iphone-18-pro'),
    souvisi: ['fixed-full-cover-sklo', 'apple-silikonovy-kryt-magsafe-17', 'fixed-magpure-kryt', 'iphone-17-pro'],
    zdroje: ['https://panzerglass.com/products/panzerglass%C2%AE-ceramic-ii-screen-protector-iphone-17-pro-ultra-wide-fit-w-easyaligner', 'https://panzerglass.com/collections/panzerglass%C2%AE-ceramic-protection'],
  },

  '3mk-safecell-magsafe-powerbanka': {
    perex: 'Powerbanka s kapacitou 10 000 mAh, která drží na iPhonu magnetem. Má plochu pro Apple Watch, zabudovaný kabel USB-C a stojánek z hliníku. Váží 215 g, v kapse o ní tedy víte.',
    odstavce: [
      { h: 'Kabel máte vždycky s sebou', t: 'Zabudovaný kabel USB-C dá až 22,5 W, magnetická plocha až 15 W a hodinky mají vlastní místo. Nabíjet můžete tři zařízení najednou. Když pospícháte, použijte kabel. Bezdrátové nabíjení je pohodlnější, ale pomalejší a část energie se cestou ztratí v teple.' },
      { h: 'Kolik nabití čekat', t: '10 000 mAh je kapacita článků uvnitř. Do telefonu se jí dostane méně, přes magnet nejméně. Samotná powerbanka se z 18W adaptéru nabije asi za 3,5 hodiny a adaptér si musíte pořídit zvlášť.' },
      { h: 'Baterie a letadlo', t: 'Uvnitř je polotuhý článek, kterému výrobce udává přes 1 500 nabíjecích cyklů. S energií 38,5 Wh je hluboko pod běžným limitem 100 Wh pro letadla. Patří ale do příručního zavazadla, do odbaveného kufru powerbanky nesmí. Podrobnosti si ověřte u svého dopravce.' },
    ],
    parametry: [
      ['Baterie', [['Kapacita', '10 000 mAh (38,5 Wh)'], ['Životnost podle výrobce', 'přes 1 500 cyklů'], ['Nabití powerbanky', 'asi 3,5 hodiny s 18W adaptérem']]],
      ['Výstupy', [['MagSafe', 'až 15 W'], ['Zabudovaný kabel USB-C', 'až 22,5 W'], ['Apple Watch', 'samostatná nabíjecí plocha'], ['Najednou', 'až 3 zařízení']]],
      ['Provedení', [['Rozměry', '110 × 69 × 21 mm'], ['Hmotnost', '215 g'], ['Stojánek', 'hliníkový, vyklápěcí']]],
      ['Kompatibilita', [['Magneticky', 'iPhone 12 a novější s MagSafe'], ['Kabelem', 'iPhone 15 a novější, další zařízení s USB-C']]],
    ],
    baleni: ['Powerbanka 3mk SafeCell se zabudovaným kabelem USB-C', 'Návod', 'Není v balení: napájecí adaptér ani samostatný kabel'],
    proKoho: 'Na výlety, festivaly a služebky s hodinkami. Pro iPhone Air je tenčí originální baterie, ta ale nenabije nic velkého.',
    hledat: 'powerbanka power bank externi baterie 10000 mah magsafe apple watch hodinky 3mk safecell 4v1 nabijeni na cesty cerna seda',
    sedi: sMagSafe,
    souvisi: ['apple-20w-usb-c-adapter', 'apple-magsafe-baterie-iphone-air', 'fixed-magpowerstation-3v1', 'apple-usb-c-kabel-opleteny'],
    zdroje: ['https://3mk.global/p/powerbank-10-000-mah-with-magsafe-usb-c-pd-3mk-safecelltm-grey', 'https://3mk.pl/p/powerbank-10-000-mah-z-magsafe-usb-c-pd-3mk-safecelltm-grey', 'https://mediamarkt.pl/pl/product/_powerbank-3mk-safecell-10-000-mah-z-magsafe-usb-c-pd-safecell-szary-177362304.html'],
  },
};

// Další omezení k bloku „S čím počítejte“ (chybějící věci v balení se přidají samy).
const vyhrady = {
  'apple-silikonovy-kryt-magsafe-17': ['Kryt je na jeden přesný model. Na iPhone 16 nesedí a pro 18 Pro ho Apple neuvádí.', 'Silikon chytá vlákna z kapsy.'],
  'apple-pruhledny-kryt-magsafe-17': ['Kryt je na jeden přesný model. Na iPhone 16 nesedí a pro 18 Pro ho Apple neuvádí.', 'Na lesklém plastu se časem objeví vlasové škrábance.'],
  'apple-kryt-iphone-air-magsafe': ['Je tenký, náraz tlumí méně než silnější obal.', 'Sedí jen na iPhone Air.'],
  'fixed-magpure-kryt': ['Kryt je na jeden přesný model. Na iPhone 16 nesedí, na 18 Pro ho nedoporučujeme.', 'Výkon nabíjení určuje nabíječka a adaptér, kryt ho nezvýší.'],
  'apple-finewoven-penezenka-magsafe': ['Přes kryt bez magnetů nedrží.', 'Před bezdrátovým nabíjením ji z telefonu sundejte.', 'Najít ukáže jen místo, kde se odpojila, ne kde je teď.'],
  'apple-magsafe-nabijecka': ['Plných 25 W dá jen s USB-C adaptérem 30 W a víc.', 'Kabel je napevno, při poškození se mění celá nabíječka.'],
  'fixed-magpowerstation-3v1': ['Bez adaptéru s aspoň 25 W poběží pomaleji.', 'Telefon musí mít MagSafe, tedy iPhone 12 a novější kromě 16e.'],
  'apple-20w-usb-c-adapter': ['iPhone 17 a 18 Pro umí nabíjet rychleji, než kolik 20 W dodá. Přes noc je to jedno.'],
  'apple-35w-dual-usb-c-adapter': ['Při dvou zapojených zařízeních se 35 W dělí mezi obě.'],
  'apple-usb-c-kabel-opleteny': ['Data přenáší jen rychlostí USB 2.', 'Do iPhonu 14 a staršího nepasuje.'],
  'fixed-full-cover-sklo': ['Na prach pod sklem druhý pokus není, proto jsou v krabici dvě.', 'Verze Max a iPhone Air potřebují jiné sklo.'],
  'apple-airtag-2': ['Funguje jen s iPhonem nebo iPadem, s Androidem ho nespárujete.', 'Polohu na dálku hlásí cizí zařízení Applu v okolí. Kde žádná nejsou, poloha se neobnoví.'],
  'apple-magsafe-baterie-iphone-air': ['Sedí jen na iPhone Air.', 'Bezdrátově nabíjí nejvýš 12 W, kabelem je to rychlejší.'],
  'panzerglass-ceramic-ii': ['Údaje o pevnosti jsou z testů výrobce.'],
  '3mk-safecell-magsafe-powerbanka': ['Z 10 000 mAh se do telefonu dostane jen část, bezdrátově nejméně.', 'V letadle patří do příručního zavazadla.'],
};
// Skla pro 17 Pro sedí podle výrobců i na 18 Pro: název varianty → modely (jen kde nestačí shoda názvu).
const sediPodle = {
  'fixed-full-cover-sklo': { 'iPhone 17': ['iphone-17'], 'iPhone 17 Pro': ['iphone-17-pro', 'iphone-18-pro'] },
  'panzerglass-ceramic-ii': { 'iPhone 17 Pro': ['iphone-17-pro', 'iphone-18-pro'] },
};

// Pevné mezery: po jednopísmenných předložkách a spojkách, mezi číslem a jednotkou, v tisících a za „iPhone“.
const N = '\u00a0';
const pevne = s => s
  .replace(/(^|[\s(„])([ksvzouiaKSVZOUIA]) (?=\S)/g, `$1$2${N}`).replace(/(^|[\s\u00a0(„])([ksvzouiaKSVZOUIA]) (?=\S)/g, `$1$2${N}`)
  .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${N}`)
  .replace(/(\d) (?=(?:W|Wh|mAh|mm|m|g|ks|%|Mb\/s|Gb\/s|minut|hodin|hodiny|cyklů|metru|kart|karty|zařízení)(?![\p{L}\d]))/gu, `$1${N}`)
  .replace(/(\d) × (?=\d)/g, `$1${N}×${N}`)
  .replace(/(iPhone|iPhony|iPhonu|iPhonem|iOS|iPhonům) (?=\d|Air)/g, `$1${N}`).replace(/(\d+) (?=Pro\b)/g, `$1${N}`);
const projdi = x => (typeof x === 'string' ? pevne(x) : Array.isArray(x) ? x.map(projdi) : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, projdi(v)])));
const chybi = x => x.startsWith('Není v balení:');
export default Object.fromEntries(Object.entries(texty).map(([slug, { hledat, sedi, souvisi, zdroje, ...t }]) => {
  const viditelne = projdi({ ...t, baleni: t.baleni.filter(x => !chybi(x)), vyhrady: [...t.baleni.filter(chybi).map(x => `${x}.`), ...(vyhrady[slug] || [])] });
  return [slug, { ...viditelne, hledat, sedi, ...(sediPodle[slug] && { sediPodle: sediPodle[slug] }), souvisi, zdroje }];
}));
