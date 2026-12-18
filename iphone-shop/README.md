# Fenix Mobile – e-shop s iPhony a příslušenstvím

PHP 7.4+ a MySQL/MariaDB. Běží na byethostu (bez SSH, Composeru, cronu a mod_rewrite).

## Instalace na byethost
1. **vPanel → MySQL Databases**: vytvoř databázi (např. `iphone`) a poznač si host (`sqlXXX.byethost7.com`), název (`b7_..._iphone`), uživatele a heslo.
2. **vPanel → phpMyAdmin**: vyber databázi a v záložce **Import** nahraj `install.sql`. Skript vytvoří tabulky, 5 iPhonů, 12 kusů příslušenství a admin účet.
   Pozor: `install.sql` na začátku tabulky maže (`DROP TABLE`). Na ostré databázi ho už znovu nespouštěj.
3. Do `config.php` doplň údaje k DB, název obchodu, e-mail, telefon, firmu, číslo účtu a IBAN. `base_url` nech `''`, pokud web leží přímo v `htdocs`.
4. Přes **FTP** (např. FileZilla) nahraj obsah složky do `htdocs`. Složka `assets/img/products/` musí být zapisovatelná (práva 755), jinak nepůjde nahrávat fotky z adminu.
5. Otevři `/admin/` a přihlas se jako **admin / `ZmenMe-2026!`**. Heslo hned změň v **Účet**. Dokud je výchozí, admin na to upozorňuje.
6. V `robots.txt` nahraď `VASE-DOMENA.cz` svou doménou.

## Administrace
- **Přehled**: nové a zaplacené objednávky, tržby za 30 dní, varianty s nízkým skladem (≤ 2 ks).
- **Produkty**: kategorie iPhony / Příslušenství, značka a názvy obou voleb varianty (např. „Úložiště + Barva“ nebo „Pro model + Barva“). Ve variantách se nastavuje cena, sklad, SKU a fotka konkrétní barvy. Fotky (JPG, PNG, WebP do 2 MB) se nahrávají po více najednou a pak se přiřadí variantám. Do řádků dole se přidávají nové varianty.
- **Objednávky**: filtr podle stavu, hledání a stránkování. Storno vrací kusy na sklad a ze storna už nejde přejít zpět.
- Zákazník vidí stav objednávky přes odkaz `thanks.php?t=…`, který dostane i e-mailem.

## Fotky
V `assets/img/products/` je 50 produktových fotek 800×800 (bílé pozadí) z Datartu. Na webu se díky `mix-blend-mode: multiply` „usadí“ na papírové pozadí.
Pokud produkt nebo varianta fotku nemá, zobrazí se vektorová kresba telefonu v barvě varianty (u příslušenství jednoduchá ikona).

## Omezení hostingu
- **E-maily**: `mail()` na byethostu často nefunguje. Objednávka se ale vždy uloží do DB a je vidět v adminu.
- **Platby**: převod (číslo účtu a VS na děkovací stránce), dobírka a hotově na prodejně. Platební brána a QR platba jsou další krok, protože byethost blokuje odchozí spojení.
- Ceny a sklad v seedu jsou ukázkové, uprav je v adminu.
