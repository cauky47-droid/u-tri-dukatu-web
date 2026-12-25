# Ohryzek

Ukázkový e-shop s iPhony a příslušenstvím. Obchod, firma i kontakty jsou smyšlené a objednávku nejde odeslat.

- Sestavení: `node build.mjs` (Node 20+, bez závislostí). Výsledek je ve složce `web/`.
- Na hosting patří **obsah složky `web/`**. Stačí obyčejný webový prostor, PHP ani databáze nejsou potřeba.
- Hosting: push do pracovní větve nahraje `web/` do `/ohryzek/` (`.github/workflows/deploy-ohryzek.yml`).
- Značka, termín a výše slev, doprava a platby: `src/config.mjs`
- Platby: každý způsob má v `src/config.mjs` přepínač `zapnuto`, limity a příplatek. Vypnutý zmizí i z textů.
- Běžné ceny a jejich zdroj: `src/data/ceny.json`
- Produkty a varianty: `src/data/zaklad.json`, `src/data/zanovni.json`
- Texty: `src/data/texty-*.mjs`, stránky `src/pages/`

Ceny jsou orientační podle výsledků hledání z 25. 12. 2026, položky s `"overeno": false` jsou odhad. Právní texty jsou vzor, před skutečným použitím je musí projít právník.
