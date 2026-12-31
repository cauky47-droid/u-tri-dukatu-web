# Ohryzek

Ukázkový e-shop s iPhony a příslušenstvím. Obchod, firma i kontakty jsou smyšlené a objednávku nejde odeslat.

- Sestavení: `node build.mjs` (Node 20+, bez závislostí). Výsledek je ve složce `web/`.
- Na hosting patří **obsah složky `web/`**. Potřebuje PHP 8 s povoleným `.htaccess`, databázi ne.
- Hosting: push do pracovní větve nahraje `web/` do `/ohryzek/` (`.github/workflows/deploy-ohryzek.yml`).
- Značka, termín a výše slev, doprava a platby: `src/config.mjs`
- Platby: každý způsob má v `src/config.mjs` přepínač `zapnuto`, limity a příplatek. Vypnutý zmizí i z textů.
- Běžné ceny a jejich zdroj: `src/data/ceny.json`
- Produkty a varianty: `src/data/zaklad.json`, `src/data/zanovni.json`
- Texty: `src/data/texty-*.mjs`, stránky `src/pages/`

Ceny jsou orientační podle výsledků hledání z 25. 12. 2026, položky s `"overeno": false` jsou odhad. Právní texty jsou vzor, před skutečným použitím je musí projít právník.

## Hosting ohryzkarna.cz

- Běží na VEDOS. V kořeni webu je Ohryzek (`ohryzkarna.cz`), ve složce `elektrodum/` Elektrodům (`elektrodum.ohryzkarna.cz`).
- VEDOS vydává existující soubory mimo `.htaccess`. Nahrává se proto balíček, ne přímo `web/`: `node build.mjs && node balicek.mjs <prázdná složka>`.
- Balíček přesune stránky a katalog do zamčené složky `ukazka/`, takže je vydá jen `brana.php`. CSS a JS dostanou `?v=otisk`, protože je CDN drží až 30 dní.
- Složka `data/` na hostingu drží heslo, nastavení a objednávky. Při nahrávání se nesmí mazat ani přepisovat. Soubory `.vedos-*` patří hostingu.
- `www` přesměruje `.htaccess` na adresu bez `www`.
- E-mail pro zákazníky: `obchod@ohryzkarna.cz`, předvyplní ho `firma()` v `src/server/spolecne.php`.

## Feedy pro srovnávače

- `feed/heureka.xml` a `feed/zbozi.xml` skládá `src/server/feed.php` živě: ceny, sklad i skryté zboží podle správy.
- Vydávají se jen v ostrém provozu, v ukázce vrací 404. Zánovní telefony a vyprodané varianty v nich nejsou.
- Kategorie odpovídají stromu Heureky. Kódy dopravců se berou z volby dopravce ve správě (Doprava a platba). EAN v datech zatím chybí.

## Správa

- Adresa `sprava.php`. Při prvním otevření se zadá zakládací kód a vlastní heslo. V repozitáři je jen otisk kódu.
- Nabídka je po nahrání **skrytá**. Zapíná se ve správě, celá i po jednotlivých produktech.
- **Zboží**: běžná a výprodejová cena podle úložiště, sklad po variantách, krátký popis i texty v detailu. Jedním tlačítkem se vrátí původní hodnoty.
- **Firma**: prodávající, kontakty a otevírací doba, název a sídlo se doplní z ARES podle IČO. Dokud běží ukázka, vidí je jen správce v náhledu.
  Za ostrého provozu projde změna názvu nebo IČO jen tehdy, když souhlasí s ARES.
- **Ostrý provoz**: náhled webu bez zmínek o ukázce a tlačítko, které web přepne. Jde to na jakékoli doméně. Server předtím ověří úplné údaje, IČO v ARES a https. Zpátky na ukázku se vrátí stejně snadno.
- V ostrém provozu se objednává formulářem na webu (`objednat.php`). Ceny počítá server, objednávku uloží do `data/`, ubere kusy ze skladu a pošle e-mail zákazníkovi i firmě. V ukázce se nic neodesílá ani neukládá.
- **Objednávky**: potvrzení, odeslání, zaplaceno, zrušení (vrátí zboží na sklad), smazání. První e-mail odejde sám a účet v něm není. Druhý, s účtem a variabilním symbolem, si správce u každé objednávky upraví, prohlédne a odešle ručně, tím objednávku potvrdí.
- Vzhled e-mailů je v `src/server/mail-vzhled.php`, logo a zmenšené fotky zboží (144 × 144 px, stejný název jako v `src/img`) v `src/email/`. Nové zboží potřebuje fotku i tam, jinak se v e-mailu ukáže bez ní.
- **Doprava a platba**: zapnutí, ceny, doprava zdarma od, limit dobírky, splatnost faktury a datum, kdy otevře prodejna. Do toho dne stojí vyzvednutí, platba na prodejně i výkup. Texty na webu se přepíšou samy.
- **E-maily a účet**: číslo účtu, texty o platbě a objednávce, předměty, zkušební e-mail. Posílá se funkcí `mail()`, hosting ji musí mít povolenou.
- Karta, Apple Pay, Google Pay, splátky a zákaznické účty se naostro neukážou, dokud nejsou napojené.
- Web se sestavuje dvakrát: ukázka do `web/`, ostrá podoba do `web/ostre/` (přímo nedostupná). Rozdíly v textech řídí `ukazka` v `src/config.mjs`, sestavení skončí chybou, když v ostré podobě zbude zmínka o ukázce.
- `src/server/brana.php` vydává stránky a skryté zboží z nich vynechá. Na lokálním disku (bez PHP) je vidět vše.
- `src/server/pocitadlo.php` počítá návštěvy bez cookies a bez uložení IP adresy, záznamy maže po 90 dnech.
- Nastavení a návštěvy leží na hostingu v `data/`, nahrávání webu je nepřepisuje.
- Zapomenuté heslo: přes FTP smazat `data/spravce.php` a založit ho znovu stejným kódem.
