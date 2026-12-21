# Bazoš – vyplňovač inzerátů (rozšíření do Chrome / Edge)

Inzerát vyplní za vás: nadpis, text, cenu, kontakt, rubriku Apple a fotky. **Odeslání, heslo, kontrolní kód a SMS kód zadáváte vy.** Nic se neodesílá samo.

## Instalace na Androidu (jednou, cca 3 minuty)
1. Z Google Play nainstalujte **Firefox**.
2. Ve Firefoxu: menu ⋮ → **Doplňky** → najděte **Tampermonkey** → **Přidat**.
3. Ve Firefoxu otevřete tento odkaz a klepněte na **Instalovat**:
   https://raw.githubusercontent.com/cauky47-droid/u-tri-dukatu-web/ccr-dcf0205c-b5j0zv/_bazos/rozsireni/bazos-fenix.user.js
   Aktualizace se pak stahují samy.

## Instalace na počítači (jednou)
1. Stáhněte si složku `_bazos/rozsireni` (z větve `ccr-dcf0205c-b5j0zv`).
2. Chrome → `chrome://extensions` → zapněte **Režim pro vývojáře** → **Načíst rozbalené** → vyberte složku `rozsireni`.
   (Firefox nebo Safari: obsah `content.js` vložte jako nový skript do Tampermonkey.)

## Použití (po jednom inzerátu)
1. Otevřete https://mobil.bazos.cz → **Přidat inzerát**.
2. Vpravo dole se objeví tlačítko **📱 Vyplnit inzerát**. Klepnutím otevřete panel.
3. Napoprvé rozbalte **Kontakt** a vyplňte jméno, telefon, e-mail a PSČ. Uloží se v prohlížeči.
4. Vyberte model, kapacitu pro cenu v inzerátu a barvu na fotce. Volitelně zaškrtněte fotky všech barev.
5. Klikněte na **Vyplnit inzerát**, zkontrolujte ho, doplňte heslo a odešlete. Pak opište SMS kód.

Když Bazoš změní formulář a některé pole se nevyplní, panel napíše které. Text pak vložíte tlačítkem **Zkopírovat text**.
Ceny jsou v `content.js` (pole `DATA`). Fotky se stahují z GitHubu, z větve e-shopu.
