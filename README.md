# U Tří dukátů – e-shop a aukční portál

PHP 7.4+ (server-rendered, bez buildu), MySQL nebo SQLite. Hosting: Byethost (FTP deploy z větve `main`).

## Funkce
- **Obchod:** kategorie, filtry (provedení, cena, skladem), řazení, vyhledávání, detail s galerií a zoomem, schema.org Product
- **Košík a pokladna (4 kroky):** košík → doprava a platba → dodací údaje → potvrzení s QR platbou
  - Doprava: osobní odběr, Zásilkovna (s widgetem, pokud je vyplněný API klíč), PPL, Česká pošta Cenný balík; doprava zdarma nad limitem
  - Platba: převod (QR), dobírka, na prodejně, **úschova kupní ceny (escrow)** pro vydražené položky
- **Aukce:** katalog aukce s filtry, automatické přihazování (maximum), tabulka kroků, prodloužení konce při příhozu v posledních 2 min, živá aktualizace, sledování položek, e-mail při přehození a výhře, vydražené položky → košík
- **Účet:** objednávky, příhozy, vydražené položky, sledované, osobní údaje
- **Administrace** (`/admin/`): objednávky a jejich stavy, produkty s fotkami, aukce, aukční položky a příhozy, zákazníci, nastavení (firma, účet, doprava a platby, přirážka, escrow)

## Instalace
1. Nahrát na hosting, otevřít `install.php`, vyplnit DB a heslo do administrace, pak `install.php` smazat.
2. Při upgradu z původní verze se při prvním načtení provede migrace: katalog se načte znovu z `app/catalog.json`, účty zůstanou.
3. V administraci → Nastavení doplnit telefon, e-mail, číslo účtu a IBAN, případně Zásilkovna API klíč a údaje správce úschovy.

Originální fotografie jsou v `_zdroje/foto` (nenahrávají se na hosting). Web používá WebP v `images/p/`.

## Podsložka `/szn`
Složka `szn/` je samostatný web na `http://ads-site.byethost7.com/szn/` s vlastním deployem (`.github/workflows/deploy-szn.yml`). Návod v `szn/README.md`.
