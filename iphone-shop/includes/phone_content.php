<?php
// Rozšířený obsah detailu iPhonů (klíčové parametry, „Co umí“, kompletní specifikace).
// Klíč = slug produktu. Produkty, které tu nejsou, používají jen pole specs/description z DB.
// Ikony: chip, display, camera, battery, shield, zoom, video, button, wifi, feather, ai, usb


$pro = [
    'features' => [
        ['chip', 'A19 Pro s parním chlazením', 'Nejrychlejší čip v iPhonu doplňuje hliníkové unibody s komorou s odpařovací kapalinou. Výkon tak drží i při dlouhém hraní, natáčení ve 4K nebo střihu videa.'],
        ['zoom', 'Teleobjektiv 4× až 8×', 'Nový 48Mpx teleobjektiv s tetraprizmatem fotí na 4× přiblížení a ořezem ze senzoru nabízí 8× v optické kvalitě. Je to nejdelší zoom, jaký kdy iPhone měl.'],
        ['camera', 'Tři 48Mpx fotoaparáty', 'Hlavní Fusion, ultraširokoúhlý i teleobjektiv mají 48 Mpx, takže kvalita zůstává stejná, ať fotíte makro, krajinu nebo portrét na dálku.'],
        ['video', 'Video pro profesionály', 'Dolby Vision 4K při 120 fps, ProRes RAW, Apple Log 2 a genlock pro synchronizaci více kamer. iPhone tak obstojí i na profesionálním natáčení.'],
        ['display', 'ProMotion a Always-On', 'Displej Super Retina XDR s obnovovací frekvencí až 120 Hz, jasem až 3000 nitů venku a přední stranou z Ceramic Shield 2 s vyšší odolností proti poškrábání.'],
        ['battery', 'Největší výdrž u Pro', 'Větší baterie se vešla díky novému vnitřnímu uspořádání. S 40W adaptérem nabijete 50 % za 20 minut.'],
    ],
];

$pro18 = [
    'features' => [
        ['camera', 'Variabilní clona', 'Hlavní 48Mpx fotoaparát Fusion poprvé u iPhonu mění clonu zhruba od f/1,5 do f/4. Víc světla v noci, větší hloubka ostrosti u skupinových fotek a krajin, clonu lze nastavit i ručně.'],
        ['chip', 'A20 Pro, 2 nm', 'První iPhone s čipem vyrobeným 2nm procesem: 6jádrové CPU, 7jádrové GPU a dvojitý Neural Engine pro Apple Intelligence. Vyšší výkon při nižší spotřebě.'],
        ['display', 'Menší Dynamic Island', 'Výřez v displeji je výrazně užší, takže z plochy Super Retina XDR vidíte víc. ProMotion až 120 Hz a Always-On zůstávají.'],
        ['wifi', 'Modem Apple C2', 'Vlastní 5G modem Apple s nižší spotřebou a stabilnějším signálem, k tomu Wi-Fi 7 a Bluetooth 6 přes čip N1.'],
        ['zoom', 'Tři 48Mpx fotoaparáty', 'Hlavní, ultraširokoúhlý i periskopový teleobjektiv mají 48 Mpx. Přední 18Mpx Center Stage kamera sama přizpůsobí záběr.'],
        ['battery', 'Delší výdrž', 'Úspornější čip i modem prodlužují výdrž proti generaci 17. Rychlé nabíjení přes USB-C, MagSafe a Qi2.'],
    ],
];

return [

'iphone-18-pro-max' => [
    'intro' => [
        'iPhone 18 Pro Max je nejnovější a nejvybavenější iPhone. Velký 6,9" displej ProMotion má menší Dynamic Island, uvnitř pracuje první 2nm čip A20 Pro a vlastní modem Apple C2.',
        'Největší novinkou je hlavní fotoaparát s variabilní clonou, který se přizpůsobí světlu i scéně jako foťák s výměnnými objektivy. Doplňují ho 48Mpx ultraširokoúhlý a periskopový teleobjektiv.',
        'Pro ty, kdo chtějí to nejlepší, co Apple v roce 2026 nabízí, největší displej a nejdelší výdrž. K dispozici až s 2 TB úložiště.',
    ],
    'keyfacts' => [['6,9"', 'ProMotion 120 Hz'], ['A20 Pro', '2 nm'], ['f/1,5–4', 'variabilní clona'], ['3× 48 Mpx', 'periskopový zoom'], ['až 2 TB', 'úložiště']],
    'features' => $pro18['features'],
    'specs' => [
        'Displej' => [['Úhlopříčka', '6,9" Super Retina XDR (OLED), 2868 × 1320 px, 460 ppi'], ['Obnovovací frekvence', 'ProMotion, až 120 Hz, Always-On'], ['Dynamic Island', 'Ano, menší výřez']],
        'Čip a výkon' => [['Čip', 'A20 Pro (2 nm), 6jádrové CPU, 7jádrové GPU'], ['Neural Engine', 'dvojitý 16jádrový'], ['Apple Intelligence', 'Ano']],
        'Fotoaparáty' => [['Hlavní', '48 Mpx Fusion, variabilní clona'], ['Ultraširokoúhlý', '48 Mpx Fusion, makro'], ['Teleobjektiv', '48 Mpx, periskop'], ['Přední', '18 Mpx Center Stage, ƒ/1,9']],
        'Baterie a nabíjení' => [['Nabíjení', 'USB-C, rychlé nabíjení'], ['Bezdrátové', 'MagSafe a Qi2']],
        'Konektivita' => [['Síť', '5G, modem Apple C2, eSIM'], ['Bezdrát', 'Wi-Fi 7, Bluetooth 6, Thread (čip N1)'], ['Konektor', 'USB-C'], ['Další', 'NFC, Apple Pay, Ultra Wideband, satelitní SOS']],
        'Tělo a odolnost' => [['Odolnost', 'IP68 (voda a prach)'], ['Systém', 'iOS 27']],
        'Úložiště a barvy' => [['Úložiště', '256 GB, 512 GB, 1 TB, 2 TB'], ['Barvy', 'Černá, Stříbrná, Burgundsky červená, Ledovcově modrá']],
    ],
    'compare' => ['Displej' => '6,9" OLED, 120 Hz', 'Čip' => 'A20 Pro', 'Fotoaparát' => '3× 48 Mpx, variabilní clona', 'Odolnost' => 'IP68'],
],

'iphone-18-pro' => [
    'intro' => [
        'iPhone 18 Pro má stejný čip A20 Pro, modem C2 a fotoaparáty s variabilní clonou jako Pro Max, ale v kompaktním 6,3" těle do jedné ruky.',
        'Menší Dynamic Island dává víc prostoru obsahu, 2nm čip je rychlejší a úspornější a hlavní 48Mpx fotoaparát sám mění clonu podle světla a scény.',
        'Pro fotografy a tvůrce, kteří chtějí nejnovější technologie bez velkého telefonu v kapse.',
    ],
    'keyfacts' => [['6,3"', 'ProMotion 120 Hz'], ['A20 Pro', '2 nm'], ['f/1,5–4', 'variabilní clona'], ['3× 48 Mpx', 'periskopový zoom'], ['IP68', 'voda a prach']],
    'features' => $pro18['features'],
    'specs' => [
        'Displej' => [['Úhlopříčka', '6,3" Super Retina XDR (OLED)'], ['Obnovovací frekvence', 'ProMotion, až 120 Hz, Always-On'], ['Dynamic Island', 'Ano, menší výřez']],
        'Čip a výkon' => [['Čip', 'A20 Pro (2 nm), 6jádrové CPU, 7jádrové GPU'], ['Neural Engine', 'dvojitý 16jádrový'], ['Apple Intelligence', 'Ano']],
        'Fotoaparáty' => [['Hlavní', '48 Mpx Fusion, variabilní clona'], ['Ultraširokoúhlý', '48 Mpx Fusion, makro'], ['Teleobjektiv', '48 Mpx, periskop'], ['Přední', '18 Mpx Center Stage, ƒ/1,9']],
        'Baterie a nabíjení' => [['Nabíjení', 'USB-C, rychlé nabíjení'], ['Bezdrátové', 'MagSafe a Qi2']],
        'Konektivita' => [['Síť', '5G, modem Apple C2, eSIM'], ['Bezdrát', 'Wi-Fi 7, Bluetooth 6, Thread (čip N1)'], ['Konektor', 'USB-C'], ['Další', 'NFC, Apple Pay, Ultra Wideband, satelitní SOS']],
        'Tělo a odolnost' => [['Odolnost', 'IP68 (voda a prach)'], ['Systém', 'iOS 27']],
        'Úložiště a barvy' => [['Úložiště', '256 GB, 512 GB, 1 TB, 2 TB'], ['Barvy', 'Černá, Stříbrná, Burgundsky červená, Ledovcově modrá']],
    ],
    'compare' => ['Displej' => '6,3" OLED, 120 Hz', 'Čip' => 'A20 Pro', 'Fotoaparát' => '3× 48 Mpx, variabilní clona', 'Odolnost' => 'IP68'],
],

'iphone-17-pro-max' => [
    'intro' => [
        'iPhone 17 Pro Max je nejvybavenější iPhone současné nabídky. Spojuje 6,9" displej ProMotion, čip A19 Pro s parním chlazením a trojici 48Mpx fotoaparátů, ve které poprvé najdete teleobjektiv s 8× přiblížením v optické kvalitě.',
        'Hliníkové unibody odvádí teplo lépe než dřívější titan, takže výkon nepadá ani při dlouhém natáčení nebo hraní. Baterie vydrží až 37 hodin přehrávání videa, nejvíc ze všech iPhonů.',
        'Volba pro ty, kdo na telefonu pracují, natáčejí a chtějí největší displej bez kompromisů. Pouze tento model je k dispozici i ve verzi se 2 TB úložiště.',
    ],
    'keyfacts' => [['6,9"', 'ProMotion 120 Hz'], ['A19 Pro', 's parním chlazením'], ['3× 48 Mpx', 'zoom až 8×'], ['až 37 h', 'přehrávání videa'], ['až 2 TB', 'úložiště']],
    'features' => $pro['features'],
    'specs' => [
        'Displej' => [['Úhlopříčka', '6,9" Super Retina XDR (OLED)'], ['Obnovovací frekvence', 'ProMotion, až 120 Hz, Always-On'], ['Jas', 'až 3000 nitů venku'], ['Ochrana', 'Ceramic Shield 2 na přední straně'], ['Dynamic Island', 'Ano']],
        'Čip a výkon' => [['Čip', 'A19 Pro'], ['Chlazení', 'komora s odpařovací kapalinou (vapor chamber)'], ['Apple Intelligence', 'Ano']],
        'Fotoaparáty' => [['Hlavní', '48 Mpx Fusion'], ['Ultraširokoúhlý', '48 Mpx Fusion, makro'], ['Teleobjektiv', '48 Mpx, 4×, 8× v optické kvalitě'], ['Přední', '18 Mpx Center Stage'], ['Video', '4K Dolby Vision až 120 fps, ProRes RAW, Apple Log 2, genlock']],
        'Baterie a nabíjení' => [['Výdrž', 'až 37 h přehrávání videa'], ['Rychlé nabíjení', '50 % za 20 min (40W adaptér)'], ['Bezdrátové', 'MagSafe a Qi2']],
        'Konektivita' => [['Síť', '5G, eSIM i nanoSIM'], ['Bezdrát', 'Wi-Fi 7, Bluetooth 6, Thread (čip N1)'], ['Konektor', 'USB-C, USB 3 až 10 Gb/s'], ['Další', 'NFC, Apple Pay, Ultra Wideband, satelitní SOS']],
        'Tělo a odolnost' => [['Materiál', 'hliníkové unibody, zadní strana Ceramic Shield'], ['Odolnost', 'IP68 (voda a prach)'], ['Ovládání', 'tlačítko Akce, Ovládání fotoaparátu']],
        'Úložiště a barvy' => [['Úložiště', '256 GB, 512 GB, 1 TB, 2 TB'], ['Barvy', 'Kosmická oranžová, Tmavě modrá, Stříbrná']],
    ],
    'compare' => ['Displej' => '6,9" OLED, 120 Hz', 'Čip' => 'A19 Pro', 'Fotoaparát' => '3× 48 Mpx, zoom až 8×', 'Odolnost' => 'IP68'],
],

'iphone-17-pro' => [
    'intro' => [
        'iPhone 17 Pro nabízí stejný výkon a fotoaparáty jako Pro Max, ale v kompaktním 6,3" těle, které pohodlně ovládáte jednou rukou.',
        'Čip A19 Pro chlazený komorou s odpařovací kapalinou, tři 48Mpx fotoaparáty včetně nového teleobjektivu 4× / 8× a video na úrovni filmových kamer. Hliníkové unibody je lehčí a lépe odvádí teplo.',
        'Pro fotografy, tvůrce a všechny, kdo chtějí to nejlepší z iPhonu bez velkého telefonu v kapse.',
    ],
    'keyfacts' => [['6,3"', 'ProMotion 120 Hz'], ['A19 Pro', 's parním chlazením'], ['3× 48 Mpx', 'zoom až 8×'], ['až 31 h', 'přehrávání videa'], ['IP68', 'voda a prach']],
    'features' => $pro['features'],
    'specs' => [
        'Displej' => [['Úhlopříčka', '6,3" Super Retina XDR (OLED)'], ['Obnovovací frekvence', 'ProMotion, až 120 Hz, Always-On'], ['Jas', 'až 3000 nitů venku'], ['Ochrana', 'Ceramic Shield 2 na přední straně'], ['Dynamic Island', 'Ano']],
        'Čip a výkon' => [['Čip', 'A19 Pro'], ['Chlazení', 'komora s odpařovací kapalinou (vapor chamber)'], ['Apple Intelligence', 'Ano']],
        'Fotoaparáty' => [['Hlavní', '48 Mpx Fusion'], ['Ultraširokoúhlý', '48 Mpx Fusion, makro'], ['Teleobjektiv', '48 Mpx, 4×, 8× v optické kvalitě'], ['Přední', '18 Mpx Center Stage'], ['Video', '4K Dolby Vision až 120 fps, ProRes RAW, Apple Log 2, genlock']],
        'Baterie a nabíjení' => [['Výdrž', 'až 31 h přehrávání videa'], ['Rychlé nabíjení', '50 % za 20 min (40W adaptér)'], ['Bezdrátové', 'MagSafe a Qi2']],
        'Konektivita' => [['Síť', '5G, eSIM i nanoSIM'], ['Bezdrát', 'Wi-Fi 7, Bluetooth 6, Thread (čip N1)'], ['Konektor', 'USB-C, USB 3 až 10 Gb/s'], ['Další', 'NFC, Apple Pay, Ultra Wideband, satelitní SOS']],
        'Tělo a odolnost' => [['Materiál', 'hliníkové unibody, zadní strana Ceramic Shield'], ['Odolnost', 'IP68 (voda a prach)'], ['Ovládání', 'tlačítko Akce, Ovládání fotoaparátu']],
        'Úložiště a barvy' => [['Úložiště', '256 GB, 512 GB, 1 TB'], ['Barvy', 'Kosmická oranžová, Tmavě modrá, Stříbrná']],
    ],
    'compare' => ['Displej' => '6,3" OLED, 120 Hz', 'Čip' => 'A19 Pro', 'Fotoaparát' => '3× 48 Mpx, zoom až 8×', 'Odolnost' => 'IP68'],
],

'iphone-air' => [
    'intro' => [
        'iPhone Air je nejtenčí iPhone, jaký kdy vznikl: jen 5,6 mm. Přesto má velký 6,5" displej ProMotion a stejný čip A19 Pro jako řada Pro.',
        'Titanový rám a Ceramic Shield 2 na přední i zadní straně dávají tenkému tělu pevnost. Veškerá elektronika je soustředěná v plošině fotoaparátu, zbytek těla tvoří hlavně baterie.',
        'Pro ty, kdo chtějí lehký, elegantní telefon s velkým displejem a vlajkovým výkonem a nepotřebují teleobjektiv. Funguje pouze s eSIM, kterou vám při převzetí rádi pomůžeme nastavit.',
    ],
    'keyfacts' => [['5,6 mm', 'nejtenčí iPhone'], ['6,5"', 'ProMotion 120 Hz'], ['A19 Pro', 'výkon řady Pro'], ['48 Mpx', 'Fusion s 2× zoomem'], ['až 27 h', 'přehrávání videa']],
    'features' => [
        ['feather', 'Tenký jako nic jiného', 'Tělo silné 5,6 mm a titanový rám. V ruce i v kapse ho skoro necítíte, přesto nabízí velký displej.'],
        ['chip', 'A19 Pro, N1 a C1X', 'Čip z řady Pro doplňují vlastní bezdrátový čip N1 (Wi-Fi 7, Bluetooth 6) a úsporný modem C1X od Applu.'],
        ['display', 'Velký displej ProMotion', '6,5" Super Retina XDR s frekvencí až 120 Hz, Always-On a jasem až 3000 nitů. Ceramic Shield 2 chrání přední i zadní stranu.'],
        ['camera', '48Mpx Fusion fotoaparát', 'Jeden fotoaparát, dvě ohniskové vzdálenosti: klasický záběr i 2× teleobjektiv v optické kvalitě. Přední 18Mpx kamera s Center Stage.'],
        ['battery', 'Výdrž na celý den', 'Až 27 hodin přehrávání videa. S volitelnou baterií MagSafe pro iPhone Air prodloužíte výdrž ještě výrazně.'],
        ['shield', 'Titan a IP68', 'Titanový rám z leštěného titanu, odolnost IP68 proti vodě a prachu.'],
    ],
    'specs' => [
        'Displej' => [['Úhlopříčka', '6,5" Super Retina XDR (OLED)'], ['Obnovovací frekvence', 'ProMotion, až 120 Hz, Always-On'], ['Jas', 'až 3000 nitů venku'], ['Ochrana', 'Ceramic Shield 2 vpředu i vzadu'], ['Dynamic Island', 'Ano']],
        'Čip a výkon' => [['Čip', 'A19 Pro'], ['Bezdrátový čip', 'Apple N1'], ['Modem', 'Apple C1X'], ['Apple Intelligence', 'Ano']],
        'Fotoaparáty' => [['Hlavní', '48 Mpx Fusion, 2× v optické kvalitě'], ['Přední', '18 Mpx Center Stage'], ['Video', '4K Dolby Vision až 60 fps']],
        'Baterie a nabíjení' => [['Výdrž', 'až 27 h přehrávání videa'], ['Bezdrátové', 'MagSafe a Qi2'], ['Příslušenství', 'kompatibilní s baterií MagSafe pro iPhone Air']],
        'Konektivita' => [['Síť', '5G, pouze eSIM'], ['Bezdrát', 'Wi-Fi 7, Bluetooth 6, Thread'], ['Konektor', 'USB-C (USB 2)'], ['Další', 'NFC, Apple Pay, satelitní SOS']],
        'Tělo a odolnost' => [['Tloušťka', '5,6 mm'], ['Materiál', 'titanový rám, Ceramic Shield 2'], ['Odolnost', 'IP68 (voda a prach)'], ['Ovládání', 'tlačítko Akce, Ovládání fotoaparátu']],
        'Úložiště a barvy' => [['Úložiště', '256 GB, 512 GB, 1 TB'], ['Barvy', 'Vesmírně černá, Bílá jako oblak, Světle zlatá, Nebesky modrá']],
    ],
    'compare' => ['Displej' => '6,5" OLED, 120 Hz', 'Čip' => 'A19 Pro', 'Fotoaparát' => '48 Mpx Fusion, 2×', 'Odolnost' => 'IP68, titan'],
],

'iphone-17' => [
    'intro' => [
        'iPhone 17 je pro většinu lidí nejlepší volba. Poprvé má i základní model displej ProMotion s frekvencí 120 Hz a Always-On, který byl dřív jen u řady Pro.',
        'Duální 48Mpx systém fotí ostře i ultraširokoúhlým objektivem a přední 18Mpx kamera Center Stage umí selfie na výšku i na šířku, aniž byste telefon otáčeli. Čip A19 zvládne hry i Apple Intelligence.',
        'Výborný poměr ceny a výbavy: vlajkový displej, skvělý foťák a výdrž až 30 hodin videa. Základní úložiště začíná na 256 GB.',
    ],
    'keyfacts' => [['6,3"', 'ProMotion 120 Hz'], ['A19', 'Apple Intelligence'], ['2× 48 Mpx', 'Fusion + ultraširokoúhlý'], ['18 Mpx', 'přední Center Stage'], ['až 30 h', 'přehrávání videa']],
    'features' => [
        ['display', 'ProMotion i u základního modelu', 'Plynulý 6,3" displej s frekvencí až 120 Hz, Always-On a jasem až 3000 nitů. Ceramic Shield 2 je třikrát odolnější proti poškrábání.'],
        ['camera', 'Duální 48Mpx systém', 'Hlavní Fusion i ultraširokoúhlý fotoaparát mají 48 Mpx. Ultraširokoúhlý zvládá i makro, hlavní nabízí 2× přiblížení v optické kvalitě.'],
        ['ai', 'Přední kamera Center Stage', 'Čtvercový 18Mpx senzor umí selfie na šířku i na výšku bez otáčení telefonu a při videohovoru drží všechny v záběru.'],
        ['chip', 'Čip A19', 'Rychlý a úsporný čip pro hry, střih videa i funkce Apple Intelligence.'],
        ['battery', 'Rychlé nabíjení', 'Až 30 hodin videa a 50 % baterie za 20 minut s 40W adaptérem. Bezdrátově přes MagSafe a Qi2.'],
        ['button', 'Ovládání fotoaparátu', 'Tlačítko pro rychlé focení a nastavení zoomu i expozice posunutím prstu. K tomu tlačítko Akce.'],
    ],
    'specs' => [
        'Displej' => [['Úhlopříčka', '6,3" Super Retina XDR (OLED)'], ['Obnovovací frekvence', 'ProMotion, až 120 Hz, Always-On'], ['Jas', 'až 3000 nitů venku'], ['Ochrana', 'Ceramic Shield 2'], ['Dynamic Island', 'Ano']],
        'Čip a výkon' => [['Čip', 'A19'], ['Bezdrátový čip', 'Apple N1'], ['Apple Intelligence', 'Ano']],
        'Fotoaparáty' => [['Hlavní', '48 Mpx Fusion, 2× v optické kvalitě'], ['Ultraširokoúhlý', '48 Mpx, makro'], ['Přední', '18 Mpx Center Stage'], ['Video', '4K Dolby Vision až 60 fps']],
        'Baterie a nabíjení' => [['Výdrž', 'až 30 h přehrávání videa'], ['Rychlé nabíjení', '50 % za 20 min (40W adaptér)'], ['Bezdrátové', 'MagSafe a Qi2']],
        'Konektivita' => [['Síť', '5G, eSIM i nanoSIM'], ['Bezdrát', 'Wi-Fi 7, Bluetooth 6, Thread'], ['Konektor', 'USB-C (USB 2)'], ['Další', 'NFC, Apple Pay, satelitní SOS']],
        'Tělo a odolnost' => [['Materiál', 'hliníkový rám, sklo s barvou ve hmotě'], ['Odolnost', 'IP68 (voda a prach)'], ['Ovládání', 'tlačítko Akce, Ovládání fotoaparátu']],
        'Úložiště a barvy' => [['Úložiště', '256 GB, 512 GB'], ['Barvy', 'Černá, Bílá, Mlžně modrá, Šalvějová, Levandulová']],
    ],
    'compare' => ['Displej' => '6,3" OLED, 120 Hz', 'Čip' => 'A19', 'Fotoaparát' => '2× 48 Mpx', 'Odolnost' => 'IP68'],
],

'iphone-16' => [
    'intro' => [
        'iPhone 16 je loňská generace za výrazně nižší cenu. Má čip A18 s podporou Apple Intelligence, tlačítko Ovládání fotoaparátu a tlačítko Akce.',
        'Hlavní 48Mpx fotoaparát Fusion nabízí 2× přiblížení v optické kvalitě, ultraširokoúhlý objektiv zvládne makro a prostorové fotky a videa pro Apple Vision Pro.',
        'Ideální pro ty, kdo chtějí spolehlivý moderní iPhone s USB-C a dlouhou podporou aktualizací, ale nepotřebují 120Hz displej.',
    ],
    'keyfacts' => [['6,1"', 'Super Retina XDR'], ['A18', 'Apple Intelligence'], ['48 Mpx', 'Fusion, 2× zoom'], ['až 22 h', 'přehrávání videa'], ['od 128 GB', 'úložiště']],
    'features' => [
        ['chip', 'Čip A18', 'Výkonný čip postavený pro Apple Intelligence. Plynulý chod i v náročnějších hrách a aplikacích.'],
        ['button', 'Ovládání fotoaparátu', 'Fotoaparát spustíte jedním stiskem a posunutím prstu měníte zoom nebo expozici. K tomu programovatelné tlačítko Akce.'],
        ['camera', '48Mpx Fusion fotoaparát', 'Ostré fotky v plném rozlišení a 2× přiblížení v optické kvalitě. Ultraširokoúhlý 12Mpx objektiv fotí i makro.'],
        ['display', 'Super Retina XDR', 'Jasný 6,1" OLED displej s jasem až 2000 nitů venku a Dynamic Island.'],
        ['battery', 'Výdrž na celý den', 'Až 22 hodin přehrávání videa. Nabíjení přes USB-C, MagSafe i Qi2.'],
        ['shield', 'Odolnost IP68', 'Ceramic Shield na přední straně a odolnost proti vodě a prachu podle IP68.'],
    ],
    'specs' => [
        'Displej' => [['Úhlopříčka', '6,1" Super Retina XDR (OLED)'], ['Obnovovací frekvence', '60 Hz'], ['Jas', 'až 2000 nitů venku'], ['Ochrana', 'Ceramic Shield'], ['Dynamic Island', 'Ano']],
        'Čip a výkon' => [['Čip', 'A18'], ['Apple Intelligence', 'Ano']],
        'Fotoaparáty' => [['Hlavní', '48 Mpx Fusion, 2× v optické kvalitě'], ['Ultraširokoúhlý', '12 Mpx, makro'], ['Přední', '12 Mpx TrueDepth'], ['Video', '4K Dolby Vision až 60 fps, prostorové video']],
        'Baterie a nabíjení' => [['Výdrž', 'až 22 h přehrávání videa'], ['Bezdrátové', 'MagSafe a Qi2']],
        'Konektivita' => [['Síť', '5G, eSIM i nanoSIM'], ['Bezdrát', 'Wi-Fi 7, Bluetooth 5.3'], ['Konektor', 'USB-C (USB 2)'], ['Další', 'NFC, Apple Pay, satelitní SOS']],
        'Tělo a odolnost' => [['Materiál', 'hliníkový rám, sklo s barvou ve hmotě'], ['Odolnost', 'IP68 (voda a prach)'], ['Ovládání', 'tlačítko Akce, Ovládání fotoaparátu']],
        'Úložiště a barvy' => [['Úložiště', '128 GB, 256 GB, 512 GB'], ['Barvy', 'Černá, Bílá, Růžová, Modrozelená, Ultramarínová']],
    ],
    'compare' => ['Displej' => '6,1" OLED, 60 Hz', 'Čip' => 'A18', 'Fotoaparát' => '48 Mpx + 12 Mpx', 'Odolnost' => 'IP68'],
],

];
