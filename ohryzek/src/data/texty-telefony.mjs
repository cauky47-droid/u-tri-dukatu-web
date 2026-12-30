// Texty a parametry telefonů. Výdrž a hmotnost platí pro evropské provedení s přihrádkou na nano-SIM
// (americké kusy bez přihrádky mají větší baterii a jiná čísla). Zánovní modely přebírají parametry nových.
// Pole „zdroje“ se nikde nezobrazuje.

// ---------- Opakující se kusy parametrů ----------
const obrazovka = (palce, rozliseni, hz, nitu, dalsi) => ['Displej', [
  ['Úhlopříčka', `${palce} palce`], ['Typ', 'OLED, Super Retina XDR'], ['Rozlišení', `${rozliseni} px, 460 ppi`],
  ['Obnovovací frekvence', hz], ['Nejvyšší jas venku', `${nitu} nitů`], ...dalsi]];
const odolnost = ['Odolnost', 'IP68, do hloubky 6 m po dobu 30 minut'];
const simka = ['SIM', 'nano-SIM a eSIM'];
const usb2 = ['Konektor', 'USB-C, data rychlostí USB 2 (480 Mb/s)'];
const usb3 = ['Konektor', 'USB-C, data rychlostí USB 3 (až 10 Gb/s)'];
const site = (sim, usb, bt) => ['Připojení', [usb, ['Mobilní síť', '5G'], sim, ['Wi-Fi', 'Wi-Fi 7'], ['Bluetooth', bt], ['Placení', 'NFC, Apple Pay']]];
const predni18 = ['Přední', '18 Mpx Center Stage, clona ƒ/1,9'];
const krabice = ['USB-C kabel na nabíjení, 1 m'];
const apple = (...c) => c.map(x => (/^\d+$/.test(x) ? `https://support.apple.com/en-us/${x}` : `https://www.apple.com/${x}`));

const proDispleje = [['Always-On', 'Ano'], ['Výřez', 'Dynamic Island']];

// ---------- Parametry po modelech ----------
const par = {
  '18pm': [
    obrazovka('6,9', '2868 × 1320', 'ProMotion, až 120 Hz', '3 000', [['Always-On', 'Ano'], ['Výřez', 'Dynamic Island, menší než u řady 17']]),
    ['Výkon', [['Čip', 'A20 Pro, 2nm výroba'], ['Procesor', '6 jader (2 výkonná, 4 úsporná)'], ['Grafika', '7 jader'], ['Chlazení', 'Odpařovací komora'], ['Úložiště', '256 GB, 512 GB, 1 TB nebo 2 TB']]],
    ['Fotoaparát', [['Hlavní', '48 Mpx, 24 mm, nastavitelná clona ƒ/1,48, ƒ/1,8, ƒ/2,8 a ƒ/4'], ['Ultraširoký', '48 Mpx, 13 mm, clona ƒ/2,2'], ['Teleobjektiv', '48 Mpx, 100 mm (4×), clona ƒ/2,8, výřez 8× ve 12 Mpx'], predni18, ['Video', '4K Dolby Vision, až 120 snímků za sekundu hlavním fotoaparátem']]],
    ['Baterie a nabíjení', [['Přehrávání videa', 'až 43 hodin'], ['Smíšené používání', 'až 29 hodin'], ['Streamované video', 'až 38 hodin'], ['Rychlé nabíjení', '50 % asi za 15 minut s adaptérem od 60 W s podporou AVS'], ['Bezdrátově', 'MagSafe a Qi2 až 25 W']]],
    ['Konstrukce', [['Rozměry', '163,4 × 78,0 × 8,75 mm'], ['Hmotnost', '249 g'], ['Tělo', 'Hliník, vcelku'], ['Sklo', 'Vpředu Ceramic Shield 2, vzadu Ceramic Shield'], odolnost, ['Odemykání', 'Face ID']]],
    site(simka, usb3, '6'),
  ],
  '18p': [
    obrazovka('6,3', '2622 × 1206', 'ProMotion, až 120 Hz', '3 000', [['Always-On', 'Ano'], ['Výřez', 'Dynamic Island, menší než u řady 17']]),
    ['Výkon', [['Čip', 'A20 Pro, 2nm výroba'], ['Procesor', '6 jader (2 výkonná, 4 úsporná)'], ['Grafika', '7 jader'], ['Chlazení', 'Odpařovací komora'], ['Úložiště', '256 GB, 512 GB, 1 TB nebo 2 TB']]],
    ['Fotoaparát', [['Hlavní', '48 Mpx, 24 mm, nastavitelná clona ƒ/1,48, ƒ/1,8, ƒ/2,8 a ƒ/4'], ['Ultraširoký', '48 Mpx, 13 mm, clona ƒ/2,2'], ['Teleobjektiv', '48 Mpx, 100 mm (4×), clona ƒ/2,8, výřez 8× ve 12 Mpx'], predni18, ['Video', '4K Dolby Vision, až 120 snímků za sekundu hlavním fotoaparátem']]],
    ['Baterie a nabíjení', [['Přehrávání videa', 'až 34 hodin'], ['Streamované video', 'až 31 hodin'], ['Rychlé nabíjení', '50 % asi za 15 minut s adaptérem od 60 W s podporou AVS'], ['Bezdrátově', 'MagSafe a Qi2 až 25 W']]],
    ['Konstrukce', [['Rozměry', '150,0 × 71,9 × 8,75 mm'], ['Hmotnost', '211 g'], ['Tělo', 'Hliník, vcelku'], ['Sklo', 'Vpředu Ceramic Shield 2, vzadu Ceramic Shield'], odolnost, ['Odemykání', 'Face ID']]],
    site(simka, usb3, '6'),
  ],
  '17pm': [
    obrazovka('6,9', '2868 × 1320', 'ProMotion, až 120 Hz', '3 000', proDispleje),
    ['Výkon', [['Čip', 'A19 Pro'], ['Procesor', '6 jader (2 výkonná, 4 úsporná)'], ['Grafika', '6 jader'], ['Chlazení', 'Odpařovací komora'], ['Úložiště', '256 GB, 512 GB nebo 1 TB']]],
    ['Fotoaparát', [['Hlavní', '48 Mpx, 24 mm, clona ƒ/1,78'], ['Ultraširoký', '48 Mpx, 13 mm, clona ƒ/2,2'], ['Teleobjektiv', '48 Mpx, 100 mm (4×), clona ƒ/2,8, výřez 8× ve 12 Mpx'], predni18, ['Video', '4K Dolby Vision, až 120 snímků za sekundu']]],
    ['Baterie a nabíjení', [['Přehrávání videa', 'až 37 hodin'], ['Streamované video', 'až 33 hodin'], ['Rychlé nabíjení', '50 % za 20 minut s adaptérem od 40 W'], ['Bezdrátově', 'MagSafe až 25 W s adaptérem od 30 W']]],
    ['Konstrukce', [['Rozměry', '163,4 × 78,0 × 8,75 mm'], ['Hmotnost', '231 g'], ['Tělo', 'Hliník, vcelku'], ['Sklo', 'Vpředu Ceramic Shield 2, vzadu Ceramic Shield'], odolnost, ['Odemykání', 'Face ID']]],
    site(simka, usb3, '6'),
  ],
  '17p': [
    obrazovka('6,3', '2622 × 1206', 'ProMotion, až 120 Hz', '3 000', proDispleje),
    ['Výkon', [['Čip', 'A19 Pro'], ['Procesor', '6 jader (2 výkonná, 4 úsporná)'], ['Grafika', '6 jader'], ['Chlazení', 'Odpařovací komora'], ['Úložiště', '256 GB, 512 GB nebo 1 TB']]],
    ['Fotoaparát', [['Hlavní', '48 Mpx, 24 mm, clona ƒ/1,78'], ['Ultraširoký', '48 Mpx, 13 mm, clona ƒ/2,2'], ['Teleobjektiv', '48 Mpx, 100 mm (4×), clona ƒ/2,8, výřez 8× ve 12 Mpx'], predni18, ['Video', '4K Dolby Vision, až 120 snímků za sekundu']]],
    ['Baterie a nabíjení', [['Přehrávání videa', 'až 31 hodin'], ['Streamované video', 'až 28 hodin'], ['Rychlé nabíjení', '50 % za 20 minut s adaptérem od 40 W'], ['Bezdrátově', 'MagSafe až 25 W s adaptérem od 30 W']]],
    ['Konstrukce', [['Rozměry', '150,0 × 71,9 × 8,75 mm'], ['Hmotnost', '204 g'], ['Tělo', 'Hliník, vcelku'], ['Sklo', 'Vpředu Ceramic Shield 2, vzadu Ceramic Shield'], odolnost, ['Odemykání', 'Face ID']]],
    site(simka, usb3, '6'),
  ],
  air: [
    obrazovka('6,5', '2736 × 1260', 'ProMotion, až 120 Hz', '3 000', proDispleje),
    ['Výkon', [['Čip', 'A19 Pro'], ['Procesor', '6 jader (2 výkonná, 4 úsporná)'], ['Grafika', '5 jader'], ['Úložiště', '256 GB, 512 GB nebo 1 TB']]],
    ['Fotoaparát', [['Hlavní', '48 Mpx, 26 mm, clona ƒ/1,6, výřez 2× ve 12 Mpx'], ['Ultraširoký', 'Nemá'], ['Teleobjektiv', 'Nemá'], predni18, ['Video', '4K Dolby Vision, až 60 snímků za sekundu']]],
    ['Baterie a nabíjení', [['Přehrávání videa', 'až 27 hodin, s MagSafe baterií pro iPhone Air až 40 hodin'], ['Streamované video', 'až 22 hodin'], ['Rychlé nabíjení', '50 % za 30 minut s adaptérem od 20 W'], ['Bezdrátově', 'MagSafe a Qi2 až 20 W s adaptérem od 30 W']]],
    ['Konstrukce', [['Rozměry', '156,2 × 74,7 × 5,64 mm'], ['Hmotnost', '165 g'], ['Tělo', 'Titan'], ['Sklo', 'Vpředu Ceramic Shield 2, vzadu Ceramic Shield'], odolnost, ['Reproduktor', 'Jeden, nahoře u sluchátka'], ['Odemykání', 'Face ID']]],
    site(['SIM', 'Jen eSIM, dvě aktivní najednou'], usb2, '6'),
  ],
  17: [
    obrazovka('6,3', '2622 × 1206', 'ProMotion, až 120 Hz', '3 000', proDispleje),
    ['Výkon', [['Čip', 'A19'], ['Procesor', '6 jader (2 výkonná, 4 úsporná)'], ['Grafika', '5 jader'], ['Úložiště', '256 GB nebo 512 GB']]],
    ['Fotoaparát', [['Hlavní', '48 Mpx, 26 mm, clona ƒ/1,6, výřez 2× ve 12 Mpx'], ['Ultraširoký', '48 Mpx, 13 mm, clona ƒ/2,2'], ['Teleobjektiv', 'Nemá'], predni18, ['Video', '4K Dolby Vision, až 60 snímků za sekundu']]],
    ['Baterie a nabíjení', [['Přehrávání videa', 'až 30 hodin'], ['Streamované video', 'až 27 hodin'], ['Rychlé nabíjení', '50 % za 20 minut s adaptérem od 40 W'], ['Bezdrátově', 'MagSafe a Qi2 až 25 W s adaptérem od 30 W']]],
    ['Konstrukce', [['Rozměry', '149,6 × 71,5 × 7,95 mm'], ['Hmotnost', '177 g'], ['Tělo', 'Hliníkový rám, skleněná záda'], ['Sklo', 'Vpředu Ceramic Shield 2'], odolnost, ['Odemykání', 'Face ID']]],
    site(simka, usb2, '6'),
  ],
  16: [
    obrazovka('6,1', '2556 × 1179', '60 Hz', '2 000', [['Always-On', 'Ne'], ['Výřez', 'Dynamic Island']]),
    ['Výkon', [['Čip', 'A18'], ['Procesor', '6 jader (2 výkonná, 4 úsporná)'], ['Grafika', '5 jader'], ['Úložiště', '128 GB, 256 GB nebo 512 GB']]],
    ['Fotoaparát', [['Hlavní', '48 Mpx, 26 mm, clona ƒ/1,6, výřez 2× ve 12 Mpx'], ['Ultraširoký', '12 Mpx, 13 mm, clona ƒ/2,2'], ['Teleobjektiv', 'Nemá'], ['Přední', '12 Mpx, clona ƒ/1,9'], ['Video', '4K Dolby Vision, až 60 snímků za sekundu']]],
    ['Baterie a nabíjení', [['Přehrávání videa', 'až 22 hodin'], ['Streamované video', 'až 18 hodin'], ['Rychlé nabíjení', '50 % asi za 30 minut s adaptérem od 20 W'], ['Bezdrátově', 'MagSafe až 22,5 W s adaptérem od 30 W']]],
    ['Konstrukce', [['Rozměry', '147,6 × 71,6 × 7,80 mm'], ['Hmotnost', '170 g'], ['Tělo', 'Hliníkový rám, skleněná záda'], ['Sklo', 'Vpředu Ceramic Shield'], odolnost, ['Odemykání', 'Face ID']]],
    site(simka, usb2, '5.3'),
  ],
};

// ---------- Řádky do porovnání, u všech modelů stejné klíče ----------
const sr = (displej, cip, fotoaparat, vydrz, hmotnost, rozmery, konektor) => ({ displej, cip, fotoaparat, vydrz, hmotnost, rozmery, konektor, odolnost: 'IP68 (6 m, 30 minut)' });
const c3 = 'USB-C, USB 3 (až 10 Gb/s)', c2 = 'USB-C, USB 2 (480 Mb/s)';
const srov = {
  '18pm': sr('6,9″ OLED, až 120 Hz', 'A20 Pro', '48 Mpx hlavní s nastavitelnou clonou, 48 Mpx ultraširoký, 48 Mpx teleobjektiv 4×', 'až 43 hodin videa', '249 g', '163,4 × 78,0 × 8,75 mm', c3),
  '18p': sr('6,3″ OLED, až 120 Hz', 'A20 Pro', '48 Mpx hlavní s nastavitelnou clonou, 48 Mpx ultraširoký, 48 Mpx teleobjektiv 4×', 'až 34 hodin videa', '211 g', '150,0 × 71,9 × 8,75 mm', c3),
  '17pm': sr('6,9″ OLED, až 120 Hz', 'A19 Pro', '48 Mpx hlavní, 48 Mpx ultraširoký, 48 Mpx teleobjektiv 4×', 'až 37 hodin videa', '231 g', '163,4 × 78,0 × 8,75 mm', c3),
  '17p': sr('6,3″ OLED, až 120 Hz', 'A19 Pro', '48 Mpx hlavní, 48 Mpx ultraširoký, 48 Mpx teleobjektiv 4×', 'až 31 hodin videa', '204 g', '150,0 × 71,9 × 8,75 mm', c3),
  air: sr('6,5″ OLED, až 120 Hz', 'A19 Pro', '48 Mpx hlavní, žádný další', 'až 27 hodin videa', '165 g', '156,2 × 74,7 × 5,64 mm', c2),
  17: sr('6,3″ OLED, až 120 Hz', 'A19', '48 Mpx hlavní, 48 Mpx ultraširoký', 'až 30 hodin videa', '177 g', '149,6 × 71,5 × 7,95 mm', c2),
  16: sr('6,1″ OLED, 60 Hz', 'A18', '48 Mpx hlavní, 12 Mpx ultraširoký', 'až 22 hodin videa', '170 g', '147,6 × 71,6 × 7,80 mm', c2),
};

const z18 = [...apple('iphone-18-pro/specs/', 'in/iphone-18-pro/specs/', 'newsroom/2026/09/apple-debuts-iphone-18-pro-and-iphone-18-pro-max/')];

// ---------- Zánovní: společné vysvětlení, model po modelu se liší zbytek ----------
const stavyText = 'Prodáváme dva stupně. Na „Jako nový“ při běžném držení v ruce žádné stopy neuvidíte. „Běžné stopy“ znamenají vlasové škrábance na rámu nebo na zádech, případně oděrku kolem konektoru. Oba prošly stejnou kontrolou a fungují stejně, rozdíl v ceně je jen za vzhled. Prasklé sklo, promáčknutý rám ani vadný displej do prodeje nedáváme.';
const kontrolaText = 'U každého kusu zkoušíme displej a dotyk, všechny fotoaparáty, mikrofony, reproduktor, tlačítka, Face ID, signál a nabíjení kabelem i přes MagSafe. Měříme kapacitu baterie a číslo zapíšeme do protokolu. V Nastavení se díváme na historii dílů, protože iOS vyměněný displej nebo baterii prozradí. Telefon musí být odhlášený z účtu předchozího majitele, jinak byste ho neaktivovali.';
const zanParametry = m => {
  const p = par[m].map(([s, r]) => [s, s === 'Baterie a nabíjení'
    ? [['Kapacita', 'Měříme u každého kusu, číslo je v protokolu'], ...r.map(([a, b]) => (/vide[oa]/i.test(a) ? [a, `${b} u nového telefonu`] : [a, b]))]
    : r.map(([a, b]) => (a === 'Úložiště' ? [a, m === '16' ? '128 GB' : '256 GB'] : a === 'Odolnost' ? [a, 'IP68 u nového telefonu, těsnění časem stárne'] : [a, b]))]);
  return [...p, ['Stav', [['Jako nový', 'Bez stop viditelných při běžném držení v ruce'], ['Běžné stopy', 'Vlasové škrábance nebo oděrky na těle, plně funkční'], ['Fotka', 'Ilustrační, ukazuje model a barvu']]]];
};
const zanBaleni = ['iPhone ve zvoleném stupni stavu', 'USB-C kabel na nabíjení', 'Protokol o kontrole s naměřenou kapacitou baterie', 'Náhradní krabička, originální nebývá'];

const texty = {
  'iphone-18-pro-max': {
    perex: 'Displej 6,9 palce, hlavní fotoaparát se čtyřmi clonami a podle Applu až 43 hodin videa na jedno nabití. Taky 249 gramů, tedy skoro přesně kostka másla v kapse.',
    odstavce: [
      { h: 'Clona, kterou jde přivřít', t: 'Hlavní fotoaparát má poprvé u iPhonu nastavitelnou clonu: ƒ/1,48, ƒ/1,8, ƒ/2,8 a ƒ/4. Otevřená pustí na snímač zhruba o 45 % víc světla než u iPhonu 17 Pro Max, což poznáte večer v restauraci. Přivřená drží ostré obě řady lidí na rodinné fotce. Telefon volí sám, v aplikaci Fotoaparát ho můžete přehlasovat. Ultraširoký objektiv a teleobjektiv mají clonu dál pevnou.' },
      { h: 'Nejdelší výdrž v nabídce', t: 'Apple udává 43 hodin videa, o 6 hodin víc než u 17 Pro Max. Pro smíšené používání uvádí až 29 hodin, tedy den a kus dalšího dopoledne. Rychlé nabití na 50 % asi za 15 minut platí jen s adaptérem od 60 W, který umí AVS, česky plynulé řízení napětí. S menším adaptérem se telefon nabije taky, jen si u toho stihnete dát kávu.' },
      { h: 'Výkon do zásoby', t: 'Čip A20 Pro má podle Applu až o 40 % rychlejší grafiku než A19 Pro. Na zprávách a mapách to neuvidíte. Smysl to má u her, u střihu 4K videa a hlavně tehdy, když si telefon necháváte pět let.' },
      { h: 'Komu bychom ho nedoporučili', t: 'Lidem s menší rukou a každému, kdo telefon nosí v náprsní kapse. Jednou rukou na horní roh displeje nedosáhne skoro nikdo. Kdo přechází ze 17 Pro Max a nefotí po setmění, ať klidně rok počká. A pozor na kryty: podle Applu se ty z řady 17 Pro na 18 Pro nehodí, výstupek s fotoaparáty je o desetinu milimetru vyšší.' },
    ],
    parametry: par['18pm'], baleni: ['iPhone 18 Pro Max', ...krabice],
    proKoho: 'Pro toho, kdo na telefonu kouká na filmy, hodně fotí a k zásuvce se dostane až pozdě večer. Pokud vám ze tří věcí sedí jen ta poslední, stačí 17 Pro Max.',
    hledat: 'iphone 18 pro max apple mobil telefon velky displej a20 pro variabilni clona burgundy cervena vinova glacier modra 18promax',
    srovnani: srov['18pm'],
    souvisi: ['apple-magsafe-nabijecka', 'apple-35w-dual-usb-c-adapter', 'apple-finewoven-penezenka-magsafe', 'apple-airtag-2'],
    zdroje: [...apple('148591'), 'https://support.apple.com/en-in/148591', ...z18, 'https://www.gsmarena.com/apple_iphone_18_pro_max-14716.php', 'https://www.macrumors.com/2026/09/18/iphone-17-pro-vs-iphone-18-pro-case-compatibility/'],
  },
  'iphone-18-pro': {
    perex: 'Stejné fotoaparáty i čip jako verze Max, jen s displejem 6,3 palce. Za menší tělo platíte výdrží: Apple udává až 34 hodin videa, Max jich má 43.',
    odstavce: [
      { h: 'Fotoaparát beze škrtů', t: 'Menší model tentokrát o nic nepřišel. Hlavní fotoaparát přepíná mezi clonami ƒ/1,48, ƒ/1,8, ƒ/2,8 a ƒ/4, teleobjektiv má čtyřnásobné přiblížení a z jeho středu se dá vyříznout osminásobné ve 12 Mpx. Na koncert z balkonu to stačí. Na ptáky v koruně stromu ne.' },
      { h: 'Menší výřez, stejný displej', t: 'Dynamic Island je menší než u řady 17, takže při videu překáží o něco míň. Jinak zůstalo, co fungovalo: 120 Hz, 3 000 nitů na slunci a displej, který umí trvale ukazovat hodiny.' },
      { h: 'Rychlý port, který málokdo využije', t: 'USB-C tu přenáší data rychlostí až 10 Gb/s. Sto gigabajtů videa teoreticky stáhnete za minutu a půl, přes USB 2 v obyčejném iPhonu 17 by to trvalo skoro půl hodiny. Kabel z krabice je ale nabíjecí, na rychlá data si pořiďte jiný. Komu fotky chodí přes iCloud, ten rozdíl nikdy nepotká.' },
      { h: 'Výdrž berte s rezervou', t: 'Podle Applu vydrží o 3 hodiny videa déle než 17 Pro. Nezávislé testy se neshodnou: jeden naměřil evropské verzi méně než předchůdci, druhý skoro o hodinu víc. Na den vystačí. Dva dny od něj nečekejte.' },
      { h: 'Komu bychom ho nedoporučili', t: 'Majitelům 17 Pro. Čip je rychlejší a clona užitečná, ale v ruce poznáte hlavně 7 gramů navíc. A kdo chce malý lehký telefon, ať ho s 211 gramy nejdřív potěžká. Kryty z řady 17 Pro na něj podle Applu nepatří, výstupek s fotoaparáty je o desetinu milimetru vyšší.' },
    ],
    parametry: par['18p'], baleni: ['iPhone 18 Pro', ...krabice],
    proKoho: 'Pro toho, kdo chce nejlepší fotoaparát v nabídce a zároveň telefon, který drží v jedné ruce. Hodí se i při přechodu z iPhonu 14 Pro a starších.',
    hledat: 'iphone 18 pro apple mobil telefon a20 pro variabilni clona mensi burgundy cervena vinova glacier modra 18pro',
    srovnani: srov['18p'],
    souvisi: ['apple-magsafe-nabijecka', 'apple-35w-dual-usb-c-adapter', 'apple-finewoven-penezenka-magsafe', '3mk-safecell-magsafe-powerbanka'],
    zdroje: [...apple('148590'), 'https://support.apple.com/en-in/148590', ...z18, 'https://www.gsmarena.com/apple_iphone_18_pro-review-3003.php', 'https://www.notebookcheck.net/Apple-iPhone-18-Pro-review-Compact-powerhouse-with-an-unresolved-weakness.1420103.0.html', 'https://www.macobserver.com/tips/round-ups/iphone-18-pro-whats-in-the-box/', 'https://www.macrumors.com/2026/09/18/iphone-17-pro-vs-iphone-18-pro-case-compatibility/'],
  },
  'iphone-17-pro-max': {
    perex: 'Největší iPhone z roku 2025. Displej 6,9 palce a trojici 48Mpx fotoaparátů má i nástupce z roku 2026, ten je ale o 18 gramů těžší. Video přehrává podle Applu až 37 hodin.',
    odstavce: [
      { h: 'Výdrž a nabíjení', t: 'Apple udává 37 hodin videa z paměti a 33 hodin streamovaného. Delší čas má v nabídce jen 18 Pro Max. S adaptérem od 40 W se za 20 minut dostanete z nuly na polovinu, bezdrátově bere přes MagSafe až 25 W.' },
      { h: 'Teleobjektiv na školní besídku', t: 'Čtyřnásobné přiblížení odpovídá 100mm objektivu a snímá na 48 Mpx, takže i výřez 8× má pořád 12 Mpx. Dítě ve třetí řadě na pódiu poznáte podle obličeje, ne podle kostýmu. Video točí ve 4K až při 120 snímcích za sekundu, z čehož se dá udělat pětkrát zpomalený záběr.' },
      { h: 'Hliník místo titanu', t: 'Tělo je z jednoho kusu hliníku a uvnitř je odpařovací komora, která odvádí teplo od čipu A19 Pro. U dlouhého hraní a natáčení je to užitečnější než ušlechtilejší kov. Cena za to: hliník se odře snáz, hlavně na hranách výstupku s fotoaparáty. Kryt k němu bereme jako rozumnou výdajovou položku.' },
      { h: 'Komu bychom ho nedoporučili', t: 'Lidem, kteří píšou zprávy jednou rukou na zastávce. Telefon má 78 mm na šířku a 231 gramů, na to je potřeba druhá ruka. Kdo kupuje velký displej jen kvůli výdrži, ať zkusí nejdřív iPhone 17 s 30 hodinami videa.' },
    ],
    parametry: par['17pm'], baleni: ['iPhone 17 Pro Max', ...krabice],
    proKoho: 'Pro toho, kdo chce největší displej a dlouhou výdrž a oželí nastavitelnou clonu z řady 18. Dobře poslouží i jako náhrada tabletu na cesty.',
    hledat: 'iphone 17 pro max apple mobil telefon velky displej a19 pro oranzova cosmic orange modra stribrna 17promax',
    srovnani: srov['17pm'],
    souvisi: ['apple-silikonovy-kryt-magsafe-17', 'apple-pruhledny-kryt-magsafe-17', 'apple-magsafe-nabijecka', 'apple-35w-dual-usb-c-adapter'],
    zdroje: [...apple('125091', 'ie/iphone-17-pro/specs/', 'mt/iphone-17-pro/specs/'), 'https://support.apple.com/en-in/125091'],
  },
  'iphone-17-pro': {
    perex: 'Tři 48Mpx fotoaparáty, čip A19 Pro a displej 6,3 palce ve 204 gramech. Proti řadě 18 mu chybí hlavně nastavitelná clona. Bez ní se telefonem fotilo dvacet let a šlo to.',
    odstavce: [
      { h: 'Tři objektivy, které se dají použít všechny', t: 'Ultraširoký, hlavní i teleobjektiv mají po 48 Mpx, takže při přepnutí neklesne kvalita na úroveň levnějšího telefonu. Přiblížení 4× je na portréty, výřez 8× na věci za plotem. Přední fotoaparát umí vyfotit skupinu na šířku, i když telefon držíte na výšku.' },
      { h: 'Na čem poznáte Pro', t: 'Odpařovací komora chladí čip při dlouhém natáčení a hraní. USB-C zvládá až 10 Gb/s, obyčejný iPhone 17 má USB 2 s 480 Mb/s. Video jde do 4K při 120 snímcích za sekundu. Pokud vám žádná z těch tří vět nic neříká, ušetřete za základní model.' },
      { h: 'Výdrž', t: 'Apple udává 31 hodin videa, jen o hodinu víc než u základního iPhonu 17. Pracovní den dá s přehledem, na festival si vezměte powerbanku. S adaptérem od 40 W se za 20 minut nabije na polovinu.' },
      { h: 'Komu bychom ho nedoporučili', t: 'Tomu, kdo fotí hlavně jídlo a účtenky. Displej má iPhone 17 stejně velký, stejně jasný a taky se 120 Hz, a je o 27 gramů lehčí. Příplatek za Pro jde do teleobjektivu, chlazení a rychlého portu. Hliníkové hrany se navíc bez krytu časem ošoupou, nejvíc na oranžové.' },
    ],
    parametry: par['17p'], baleni: ['iPhone 17 Pro', ...krabice],
    proKoho: 'Pro toho, kdo fotí a točí na dálku, ale nechce nosit placku o váze čtvrt kila. Ze všech našich modelů má k sobě nejvíc krytů a skel.',
    hledat: 'iphone 17 pro apple mobil telefon a19 pro teleobjektiv oranzova cosmic orange modra stribrna 17pro',
    srovnani: srov['17p'],
    souvisi: ['apple-silikonovy-kryt-magsafe-17', 'panzerglass-ceramic-ii', 'fixed-magpure-kryt', 'apple-magsafe-nabijecka'],
    zdroje: [...apple('125090', 'ie/iphone-17-pro/specs/', 'mt/iphone-17-pro/specs/'), 'https://support.apple.com/en-in/125090'],
  },
  'iphone-air': {
    perex: 'Telefon tlustý 5,64 mm s displejem 6,5 palce, který váží 165 gramů. Apple kvůli tomu vynechal druhý fotoaparát, spodní reproduktor a přihrádku na SIM kartu.',
    odstavce: [
      { h: 'Rozdíl poznáte v ruce', t: 'Na papíře je to o 2,3 mm tenčí telefon než iPhone 17. V ruce to působí víc, protože displej je větší a váha menší. Rám je titanový, sklo Ceramic Shield je vpředu i vzadu. Nahoře vystupuje lišta s fotoaparátem, takže na stole neleží úplně rovně. To ale dneska skoro žádný.' },
      { h: 'Displej a čip z vyšší třídy', t: 'Displej má 120 Hz a na slunci až 3 000 nitů, stejně jako modely Pro. Čip je A19 Pro, jen s pěti grafickými jádry místo šesti. Odpařovací komoru jako u Pro nemá, takže na hodiny hraní je lepší vzít jiný model.' },
      { h: 'Jeden fotoaparát', t: 'Je dobrý: 48 Mpx, clona ƒ/1,6 a použitelný dvojnásobný výřez. Ultraširoký záběr z malé místnosti ale neudělá a na jeviště nedosáhne. Přední fotoaparát je stejný 18Mpx jako u celé řady 17.' },
      { h: 'Výdrž a eSIM', t: 'Apple udává 27 hodin videa. Na běžný den to stačí, na dlouhý den s navigací těsně. S přídavnou MagSafe baterií pro iPhone Air se dostanete na 40 hodin, jen pak už Air není tak tenký. SIM kartu do něj nevložíte, funguje výhradně s eSIM. Než objednáte, zeptejte se na ni svého operátora, hlavně jestli jste u některého z virtuálních.' },
      { h: 'Komu bychom ho nedoporučili', t: 'Rodičům, kteří fotí besídky, a lidem, co pouštějí hudbu z telefonu položeného na lince. Reproduktor je jen jeden, u horního okraje. Air je telefon pro někoho, kdo ví, co mu nebude chybět.' },
    ],
    parametry: par.air, baleni: ['iPhone Air', ...krabice],
    proKoho: 'Pro toho, komu vadí těžký telefon víc než chybějící objektivy. Sedne i lidem, kteří nosí mobil v saku nebo při běhu v ruce.',
    hledat: 'iphone air apple mobil telefon tenky lehky esim titan a19 pro nebesky modra zlata iphone 17 air',
    srovnani: srov.air,
    souvisi: ['apple-kryt-iphone-air-magsafe', 'apple-magsafe-baterie-iphone-air', 'apple-magsafe-nabijecka', 'apple-20w-usb-c-adapter'],
    zdroje: [...apple('125092', 'iphone-air/specs/'), 'https://support.apple.com/en-au/125092', 'https://www.whathifi.com/smartphones-tablets/smartphones/the-iphone-air-is-an-eye-catching-smartphone-but-it-features-an-audio-drawback-thats-putting-me-off'],
  },
  'iphone-17': {
    perex: 'Základní iPhone, který dostal 120Hz displej, 256 GB už v nejlevnější verzi a podle Applu až 30 hodin videa. Kdo nepotřebuje teleobjektiv, na verzi Pro nemá důvod připlácet.',
    odstavce: [
      { h: 'Displej, na který se čekalo', t: 'Řada 17 je první, kde má i základní model ProMotion. Displej 6,3 palce se překresluje až 120krát za sekundu, předchozí šestnáctka jen 60krát. Při rolování to uvidíte hned. Na slunci svítí až 3 000 nitů a hodiny s upozorněními umí ukazovat pořád, i když telefon leží na stole.' },
      { h: 'Dva fotoaparáty po 48 megapixelech', t: 'Hlavní má clonu ƒ/1,6 a dvojnásobný výřez ve 12 Mpx, který se hodí na portréty. Ultraširoký poskočil z 12 na 48 Mpx. Přední má 18 Mpx a skupinu vyfotí na šířku, i když telefon nedržíte na ležato.' },
      { h: 'Výdrž a nabíjení', t: 'Udávaných 30 hodin videa je o 8 víc než u iPhonu 16 a jen o hodinu méně než u 17 Pro. Na polovinu se nabije za 20 minut, pokud máte adaptér od 40 W. S obyčejným 20W to trvá déle, což vám přes noc bude jedno.' },
      { h: 'Komu bychom ho nedoporučili', t: 'Tomu, kdo fotí na dálku. Teleobjektiv tu chybí a digitální přiblížení ho nenahradí. Druhá drobnost: port USB-C přenáší data jen rychlostí USB 2, takže stahovat z něj hodiny 4K videa po kabelu je zkouška trpělivosti. A Siri zatím nemluví česky na žádném iPhonu, takže ani na tomhle.' },
    ],
    parametry: par[17], baleni: ['iPhone 17', ...krabice],
    proKoho: 'Pro toho, kdo přechází z iPhonu 11 až 14 a chce telefon na pět let bez přemýšlení nad výbavou.',
    hledat: 'iphone 17 apple mobil telefon zakladni a19 120hz promotion levandulova salvejova zelena modra cerna bila',
    srovnani: srov[17],
    souvisi: ['apple-silikonovy-kryt-magsafe-17', 'fixed-full-cover-sklo', 'apple-magsafe-nabijecka', 'apple-35w-dual-usb-c-adapter'],
    zdroje: [...apple('125089', 'iphone-17/specs/'), 'https://support.apple.com/en-ie/125089', 'https://insmart.cz/ios-27-je-tady-na-co-se-tesit-a-co-v-cesku-zatim-neumi/'],
  },
  'iphone-16': {
    perex: 'Model z podzimu 2024 s displejem 6,1 palce a čipem A18. Je z našich nových iPhonů nejmenší a novější řadě ustupuje hlavně displejem a výdrží.',
    odstavce: [
      { h: 'Co má společného s novějšími', t: 'Hlavní fotoaparát má 48 Mpx a clonu ƒ/1,6, na papíře stejné hodnoty jako iPhone 17. Nechybí USB-C, MagSafe až 22,5 W, voděodolnost IP68 ani tlačítko na boku pro ovládání fotoaparátu. Kdo přechází z iPhonu 12, dostane skok ve všem podstatném.' },
      { h: 'Kde se šetřilo', t: 'Displej se překresluje 60krát za sekundu, řada 17 až 120krát. Kdo si na 120 Hz zvykl, pozná to do minuty. Kdo je nikdy neměl, ten si ničeho nevšimne a radíme mu, ať to nezkouší. Trvale zapnutý displej tu není a ultraširoký i přední fotoaparát mají po 12 Mpx.' },
      { h: 'Výdrž na jeden den', t: 'Apple udává 22 hodin videa, iPhone 17 jich má 30. Běžný den s mapami a hudbou zvládne, večer patří na nabíječku. Na polovinu se dostane asi za 30 minut a stačí mu k tomu 20W adaptér, takže nemusíte kupovat silnější.' },
      { h: 'Komu bychom ho nedoporučili', t: 'Tomu, kdo si telefon nechává pět a víc let. O rok novější model má lepší displej, delší výdrž a 256 GB v základu, a to se na konci těch pěti let sečte. U verze se 128 GB si navíc spočítejte fotky: kdo nemá iCloud a točí děti ve 4K, zaplní ji dřív, než čeká.' },
    ],
    parametry: par[16], baleni: ['iPhone 16', ...krabice],
    proKoho: 'Pro toho, kdo chce nový iPhone v záruce a menší do ruky. Dobře se hodí jako první iPhone pro dítě nebo pro rodiče.',
    hledat: 'iphone 16 apple mobil telefon levnejsi maly a18 ultramarinova modrozelena ruzova cerna bila',
    srovnani: srov[16],
    souvisi: ['apple-magsafe-nabijecka', 'apple-20w-usb-c-adapter', 'apple-usb-c-kabel-opleteny', 'apple-airtag-2'],
    zdroje: [...apple('121029', '105047', 'iphone-16/specs/'), 'https://support.apple.com/en-in/121029', 'https://en.wikipedia.org/wiki/IPhone_17'],
  },

  'zanovni-iphone-17-pro': {
    perex: 'iPhone 17 Pro po prvním majiteli, zkontrolovaný a s naměřenou kapacitou baterie. Teleobjektiv a čip A19 Pro jsou stejné jako u nového, menší jsou jen nároky na dokonalý vzhled.',
    odstavce: [
      { h: 'Za co je nižší cena', t: stavyText },
      { h: 'Co kontrolujeme', t: kontrolaText },
      { h: 'Na co se dívat u tohohle modelu', t: 'Tělo 17 Pro je hliníkové a barva se nejdřív odírá na hranách výstupku s fotoaparáty. Na oranžové je to vidět víc než na stříbrné. Pokud plánujete kryt, vezměte „Běžné stopy“ a rozdíl nechte v peněžence, protože pod krytem oděrky neuvidíte. Fotka na stránce je ilustrační, ukazuje model a barvu, ne kus, který vám přijde.' },
      { h: 'Komu bychom ho nedoporučili', t: 'Tomu, kdo si telefon kupuje jako dárek a chce strhávat fólii z netknuté krabice. Zánovní kus má za sebou něčí kapsu a baterie pár měsíců nabíjení. Údaj 31 hodin videa platí pro nový telefon, u použitého počítejte s o něco menším číslem.' },
    ],
    parametry: zanParametry('17p'), baleni: zanBaleni,
    proKoho: 'Pro toho, kdo chce teleobjektiv a výkon verze Pro a kryt na telefon nasadí hned první den.',
    hledat: 'zanovni pouzity bazar repasovany iphone 17 pro apple mobil telefon oranzova stribrna levnejsi 17pro',
    srovnani: srov['17p'],
    souvisi: ['apple-silikonovy-kryt-magsafe-17', 'panzerglass-ceramic-ii', 'fixed-magpure-kryt', 'apple-magsafe-nabijecka'],
    zdroje: [...apple('125090'), 'https://support.apple.com/en-in/125090'],
  },
  'zanovni-iphone-17': {
    perex: 'iPhone 17 s displejem 120 Hz a 256 GB, jen už ho někdo vybalil před vámi. Zkoušíme každý kus a kapacitu baterie dostanete napsanou.',
    odstavce: [
      { h: 'Za co je nižší cena', t: stavyText },
      { h: 'Co kontrolujeme', t: kontrolaText },
      { h: 'Proč dává smysl zrovna tenhle', t: 'Základní sedmnáctka má displej 6,3 palce se 120 Hz, dva 48Mpx fotoaparáty a čip A19. Od nového kusu se zánovní liší jen historií, výbavou ne. Skleněná záda drží barvu dobře, vlásenky se nejčastěji objeví na lesklém výstupku kolem objektivů a na hranách rámu. Fotka na stránce je ilustrační, konkrétní kus se může v drobných stopách lišit.' },
      { h: 'Komu bychom ho nedoporučili', t: 'Tomu, koho první škrábanec trápí, i když ho neudělal sám. Ať si připlatí za „Jako nový“, nebo rovnou za nový. A kdo fotí na dálku, ten stejně potřebuje verzi Pro s teleobjektivem, použitou nebo ne.' },
    ],
    parametry: zanParametry('17'), baleni: zanBaleni,
    proKoho: 'Pro toho, kdo chce současný iPhone na několik let a nepotřebuje být jeho první majitel.',
    hledat: 'zanovni pouzity bazar repasovany iphone 17 apple mobil telefon mlzne modra cerna levnejsi 120hz',
    srovnani: srov[17],
    souvisi: ['apple-silikonovy-kryt-magsafe-17', 'fixed-full-cover-sklo', 'fixed-magpure-kryt', 'apple-magsafe-nabijecka'],
    zdroje: [...apple('125089'), 'https://support.apple.com/en-ie/125089'],
  },
  'zanovni-iphone-air': {
    perex: 'Tělo tlusté 5,64 mm a 165 gramů, tentokrát z druhé ruky. Jeden fotoaparát, jeden reproduktor a jen eSIM platí i tady, tak si je rozmyslete dřív než první majitel.',
    odstavce: [
      { h: 'Za co je nižší cena', t: stavyText },
      { h: 'Co kontrolujeme', t: kontrolaText },
      { h: 'Na co se dívat u tohohle modelu', t: 'U Airu navíc sledujeme, jestli je rám rovný. Lesklý titan sbírá vlásenky, nejvíc na delších hranách. Fotka na stránce je ilustrační, ukazuje model a barvu, ne konkrétní kus.' },
      { h: 'Přenos čísla', t: 'Air nemá přihrádku na SIM kartu. Od předchozího majitele v něm žádná eSIM nezůstane a vy si nahrajete svoji, obvykle QR kódem nebo přenosem ze starého iPhonu. Ověřte si předem, že ji váš operátor vydá.' },
      { h: 'Komu bychom ho nedoporučili', t: 'Tomu, kdo tráví dny na cestách bez zásuvky. Nový Air přehraje podle Applu 27 hodin videa, použitý o něco míň, a rezerva tu není velká. Přídavná MagSafe baterie to řeší, ale počítejte ji rovnou do ceny.' },
    ],
    parametry: zanParametry('air'), baleni: zanBaleni,
    proKoho: 'Pro toho, koho láká tenký telefon a nechce za zvědavost platit plnou cenu.',
    hledat: 'zanovni pouzity bazar repasovany iphone air apple mobil telefon tenky lehky esim modra cerna levnejsi',
    srovnani: srov.air,
    souvisi: ['apple-kryt-iphone-air-magsafe', 'apple-magsafe-baterie-iphone-air', 'apple-magsafe-nabijecka', 'apple-20w-usb-c-adapter'],
    zdroje: [...apple('125092', 'iphone-air/specs/')],
  },
  'zanovni-iphone-16': {
    perex: 'Displej 6,1 palce, čip A18 a USB-C po předchozím majiteli. Ze zánovních je nejstarší, takže se u něj nejvíc vyplatí číst číslo o baterii.',
    odstavce: [
      { h: 'Za co je nižší cena', t: stavyText },
      { h: 'Co kontrolujeme', t: kontrolaText },
      { h: 'Baterie u dvouletého telefonu', t: 'Šestnáctka vyšla na podzim 2024 a nová přehraje podle Applu 22 hodin videa. Po dvou letech nabíjení to bude méně, o kolik, poznáte z kapacity v protokolu. Jinak telefon nestárne nijak dramaticky: hlavní fotoaparát má 48 Mpx a na polovinu ho za půl hodiny nabije i 20W adaptér. Fotka na stránce je ilustrační, konkrétní kus má svoje vlastní stopy.' },
      { h: 'Komu bychom ho nedoporučili', t: 'Tomu, kdo hodně hraje nebo je zvyklý na 120Hz displej, tenhle má 60 Hz. Úložiště je 128 GB a rozšířit nejde. Kdo si vozí v telefonu celou fotogalerii, ať sáhne po zánovním iPhonu 17 s dvojnásobkem.' },
    ],
    parametry: zanParametry('16'), baleni: zanBaleni,
    proKoho: 'Pro dítě, pro rodiče nebo jako služební telefon. Zkrátka tam, kde má iPhone hlavně fungovat a nestát moc.',
    hledat: 'zanovni pouzity bazar repasovany iphone 16 apple mobil telefon modrozelena cerna levny nejlevnejsi 128gb',
    srovnani: srov[16],
    souvisi: ['apple-magsafe-nabijecka', 'apple-20w-usb-c-adapter', 'apple-usb-c-kabel-opleteny', 'apple-airtag-2'],
    zdroje: [...apple('121029', 'iphone-16/specs/')],
  },
};

// Pevné mezery rovnou v datech, aby je měla každá stránka, která texty použije. Adresy a hledaná slova se nemění.
const N = '\u00a0';
const mezery = t => t
  .replace(/(^|[\s(„])([kKsSvVzZoOuUaAiI]) (?=\S)/g, `$1$2${N}`).replace(/(^|[\s(„])([kKsSvVzZoOuUaAiI]) (?=\S)/g, `$1$2${N}`)
  .replace(/(\d) (?=(?:000|GB|TB|Gb|Mb|mm|m|g|W|Hz|Mpx|px|ppi|nitů|jader|gramů|gramy|palce|hodin|minut|let|%|×)(?![\p{L}\d]))/gu, `$1${N}`)
  .replace(/(\d) (?=(?:výkonná|úsporná))/g, `$1${N}`).replace(/(USB|Wi-Fi) (?=\d)/g, `$1${N}`).replace(/× (?=\d)/g, `×${N}`).replace(/iPhon(e|u|em) (?=\d|Air)/g, `iPhon$1${N}`);
const projdi = x => (typeof x === 'string' ? mezery(x) : Array.isArray(x) ? x.map(projdi) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, projdi(v)])) : x);
for (const t of Object.values(texty)) for (const k of Object.keys(t)) if (!['hledat', 'souvisi', 'zdroje'].includes(k)) t[k] = projdi(t[k]);
export default texty;
