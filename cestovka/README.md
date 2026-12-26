# Obratník

Ukázkový web cestovní kanceláře s 18 luxusnějšími cestami. Firma, ceny, termíny a volná místa jsou smyšlené, místa, trasy, sezóny a vstupní podmínky skutečné. Rezervace ani formuláře nic neodesílají.

## Spuštění

```
node build.mjs                              # Node 20+, bez závislostí, výstup ve web/
python3 -m http.server -d web 8000          # a otevřít http://localhost:8000
```

Složku `web/` jde nahrát na jakýkoli statický hosting. Web má `noindex` a `robots.txt` zakazuje vyhledávače.

## Nasazení

Push do větve `claude/great-newton-80v7uj` spustí `.github/workflows/deploy-cestovka.yml`. Ten nahraje `web/` do složky `cestovka/` na hostingu (http://ads-site.byethost7.com/cestovka/) a pak celý web projde v prohlížeči. Před nahráním je nutné spustit `node build.mjs` a commitnout i `web/`. Při přesunu na vlastní subdoménu změňte `koren` v `src/config.mjs` a cílovou složku ve workflow.

## Kde co změnit

| Co | Soubor |
| --- | --- |
| Název, kontakty, kategorie, záloha, storno, příplatky, platby | `src/config.mjs` |
| Cesty: texty, ceny, termíny, pokoje, sezóna, fotky | `src/data/cesty-1.mjs` až `cesty-3.mjs` |
| Pořadí cest ve výpisu | `poradi` v `src/data/katalog.mjs` |
| Články průvodce | `src/data/clanky.mjs` |
| Autoři a licence fotek | `src/data/fotky.json` |
| Hlavička, patička, karta cesty, ikony | `src/lib/html.mjs` |
| Barvy a písma | `src/css/zaklad.css` |
| Výpočet ceny | funkce `cena` v `src/js/app.js` |

Termín se zapisuje jako `'2027-04-23:2:-5000:174900'`: datum odletu, volná místa, příplatek k základní ceně a cena po slevě. Poslední dvě hodnoty jsou nepovinné. Odlety za méně než tři dny se samy skryjí.

Každá cesta má pět fotek `src/img/<slug>-<1 až 5>-<720|1600>.webp`. První je hlavní.

Build skončí chybou, když některý odkaz, obrázek nebo ikona chybí, nebo když se na stránce opakuje `id`.

## Co ukázka nemá

Správu obsahu, databázi, skutečné platby, odesílání e-mailů ani přihlášení. Vybrané cesty, oblíbené a zkušební rezervace jsou jen v `localStorage` prohlížeče. Před skutečným provozem je potřeba koncese cestovní kanceláře, pojištění proti úpadku, podmínky od právníka a jména autorů u fotek podle jejich licencí.
