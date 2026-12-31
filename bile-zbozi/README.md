# Elektrodům

Ukázkový e-shop s bílým zbožím a malými spotřebiči (pračky, chlazení, myčky, sporáky, mikrovlnky). Obchod, firma i kontakty jsou smyšlené a objednávku nejde odeslat.

- Sestavení: `node build.mjs` (Node 20+, bez závislostí). Výsledek je ve složce `web/`.
- Na hosting patří **obsah složky `web/`**. Potřebuje PHP 8 s povoleným `.htaccess`, databázi ne.
- Hosting: push do pracovní větve nahraje `web/` do `/bile-zbozi/` (`.github/workflows/deploy-bile-zbozi.yml`).
- Značka, termín a výše slev, doprava, montáž a platby: `src/config.mjs`
- Platby: každý způsob má v `src/config.mjs` přepínač `zapnuto`, limity a příplatek. Vypnutý zmizí i z textů.
- Běžné ceny a jejich zdroj: `src/data/ceny.json`
- Produkty a varianty: `src/data/zaklad.json`, rozbalené kusy `src/data/rozbalene.json`
- Texty: `src/data/texty-*.mjs`, stránky `src/pages/`

Ceny jsou orientační podle výsledků hledání z 26. 12. 2026, položky s `"overeno": false` jsou odhad. Právní texty jsou vzor, před skutečným použitím je musí projít právník.

## Hosting elektrodum.ohryzkarna.cz

- Běží na VEDOS ve složce `elektrodum/`. Nahrává se balíček: `node build.mjs && node balicek.mjs <prázdná složka>`, důvody jsou v `ohryzek/README.md`.
- Složka `data/` na hostingu drží heslo, nastavení a objednávky. Při nahrávání se nesmí mazat ani přepisovat.
- E-mail pro zákazníky: `elektrodum@ohryzkarna.cz`, předvyplní ho `firma()` v `src/server/spolecne.php`.

## Feedy pro srovnávače

- `feed/heureka.xml` a `feed/zbozi.xml` skládá `src/server/feed.php` živě: ceny, sklad i skryté zboží podle správy.
- Vydávají se jen v ostrém provozu, v ukázce vrací 404. Rozbalené kusy a vyprodané varianty v nich nejsou.
- Parametry (náplň, třída, hlučnost, rozměry) připraví sestavení do `ostre/feed.json` ze `src/data/feed.mjs`.
- Párování: `MANUFACTURER` + `PRODUCTNO` (modelové označení z názvu). EAN se neuvádí, dokud nejsou ověřené kódy.
- Dopravce se volí ve správě (Doprava a platba), výchozí je vlastní rozvoz.

## Správa

- Adresa `sprava.php`. Při prvním otevření se zadá zakládací kód a vlastní heslo. V repozitáři je jen otisk kódu.
- Nabídka je po nahrání **skrytá**. Zapíná se ve správě, celá i po jednotlivých produktech.
- **Zboží**: běžná a výprodejová cena podle úložiště, sklad po variantách, krátký popis i texty v detailu. Jedním tlačítkem se vrátí původní hodnoty.
- **Firma**: prodávající, kontakty a otevírací doba, název a sídlo se doplní z ARES podle IČO. Dokud běží ukázka, vidí je jen správce v náhledu.
  Za ostrého provozu projde změna názvu nebo IČO jen tehdy, když souhlasí s ARES.
- **Ostrý provoz**: náhled webu bez zmínek o ukázce a tlačítko, které web přepne. Jde to na jakékoli doméně. Server předtím ověří úplné údaje, IČO v ARES a https. Zpátky na ukázku se vrátí stejně snadno.
- V ostrém provozu se objednává formulářem, objednávky jsou ve správě a chodí i e-mailem. První e-mail odejde sám a účet v něm není, druhý s účtem a variabilním symbolem si správce u každé objednávky upraví a odešle ručně. Vzhled e-mailů je v `src/server/mail-vzhled.php`, logo a malé fotky zboží v `src/email/`. Karta, splátky a zákaznické účty se neukážou, dokud nejsou napojené.
- Web se sestavuje dvakrát: ukázka do `web/`, ostrá podoba do `web/ostre/` (přímo nedostupná). Rozdíly v textech řídí `ukazka` v `src/config.mjs`, sestavení skončí chybou, když v ostré podobě zbude zmínka o ukázce.
- `src/server/brana.php` vydává stránky a skryté zboží z nich vynechá. Na lokálním disku (bez PHP) je vidět vše.
- `src/server/pocitadlo.php` počítá návštěvy bez cookies a bez uložení IP adresy, záznamy maže po 90 dnech.
- Nastavení a návštěvy leží na hostingu v `data/`, nahrávání webu je nepřepisuje.
- Zapomenuté heslo: přes FTP smazat `data/spravce.php` a založit ho znovu stejným kódem.
