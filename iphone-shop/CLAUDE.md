# iPhone obchod (byethost) – předávací dokument

Jazyk komunikace: čeština, stručně, věcně, bez zbytečných dotazů (rozhodni sám, předpoklad uveď). Odborné termíny a kód anglicky.
Uživatel dělá weby a aukční portály na míru, projekty jsou jen pro jeho potřebu. Nevypadat jako od AI (vlastní vizuální styl, žádné fialové gradienty).
Šetřit kredity: nespouštět zbytečné agenty, psát rovnou funkční celé soubory.

## Cíl
Kompletní e-shop s iPhony běžící na **byethost** (PHP + MySQL přes FTP, bez SSH, bez Composeru, bez cronu, bez odchozích spojení ze serveru). Kód psát kompatibilní s **PHP 7.4+** (žádné `match`, `str_contains` bez polyfillu, union types, `never`).

## Stav (2026-12-18)
HOTOVO (soubory v této složce):
- `config.php` – DB, název, doprava/platba, bankovní účet
- `install.sql` – schéma + seed (5 modelů, 55 variant, admin `admin` / `ZmenMe-2026!`). Generuje se z `../tools/gen_seed.php` (pokud chybí, upravuj SQL přímo)
- `includes/helpers.php` – db(), q(), csrf, flash, košík v session, `phone_svg()` (telefon kreslený v SVG, barva přes CSS proměnné `--p --pd --pl`), `product_art()`, `mail_utf8()`
- `includes/layout.php` – `render_header()` / `render_footer()`, SEO meta, session start
- Veřejné stránky: `index.php` (hero, filtr, řazení, prázdný stav), `product.php` (varianty + JSON-LD), `cart.php`, `checkout.php` (transakce, FOR UPDATE, odečet skladu, e-maily), `thanks.php` (stav objednávky přes token), `info.php`, `404.php`, `sitemap.php`
- `.htaccess` (root, includes, assets/img/products)

HOTOVO TAKÉ (2026-12-18): style.css, app.js, celý admin + admin.css, README, robots.txt, kategorie příslušenství (12 produktů),
sloupce products.brand/category/opt1_label/opt2_label, variants.image (fotka podle barvy), 50 fotek z Datartu v assets/img/products.
Otestováno na MariaDB 10.11 + php -S + Playwright (katalog, filtry, varianty, košík, checkout, admin, storno).
tools/gen_seed.php odstraněn – install.sql se upravuje přímo.

DALŠÍ KROKY (volitelné): QR platba (SPAYD), Zásilkovna widget, faktury PDF, galerie více fotek na produkt.

## Rozhodnutí a omezení
- Bez mod_rewrite (URL `product.php?p=slug`), aby to běželo i bez něj.
- Platba: převod a dobírka, bez platební brány (byethost blokuje odchozí spojení). QR platba a brána = další krok.
- `mail()` může na byethost nefungovat; objednávka je vždy v DB a v adminu.
- Ceny a sklad v seedu jsou ukázkové, uživatel je upraví v adminu.
- Fotky: SVG telefon je výchozí; skutečná fotka se přidá přes admin (pole `image`).

## Detail iPhonu (2026-12-18)
Rozšířený obsah (klíčové parametry, „Co umí“, kompletní parametry ve skupinách, hodnoty pro srovnání) je v `includes/phone_content.php`, klíč = slug.
Produkt bez záznamu tam (příslušenství, nový model z adminu) používá pole description/specs z DB. Mobil: spodní nákupní lišta `.buybar`.

## Použité iPhony (2026-12-18)
Kategorie `used` (15 kusů z Aukra), data v `install_used.sql` (migrace v3), texty v `update_used_v4.sql` (migrace v4).
Cena varianty = původní cena; zákazník platí o `used_discount` % méně (config, nyní 30 %, platí i po Vánocích). Ostatní zboží má vánoční `sale`.

## Ceny proti Alze, iPhone 18 (2026-12-21)
Migrace v5 = `update_v5.sql`: všechny nové zboží o ≥ 21 % levněji než Alza.cz (telefony zaokrouhleno dolů na …90, příslušenství na …9),
nové produkty `iphone-18-pro-max` (featured) a `iphone-18-pro` (256 GB – 2 TB, 4 barvy, fotky z Datartu + výřezy .webp).
Základní iPhone 18 zatím není v prodeji (čeká se jaro 2027). Použité kusy (bazar) se nemění. Alza blokuje roboty – ceny zjištěny přes vyhledávání.

## Návštěvnost (v7)
- `track_visit()` v `includes/helpers.php`, volá se z `render_header()`; tabulka `visits` (SQLite migrace v7, MySQL: `update_v7_mysql.sql`).
- Admin → Návštěvnost (`admin/visits.php`): IP, stránky, zdroje, zařízení; roboti a přihlášený admin se nepočítají; drží se 180 dní.
- Deploy nahrává jen soubory změněné v pushi; celý web jen ručně (Run workflow → „Nahrát celý web“).
