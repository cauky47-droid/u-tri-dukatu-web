# Bazoš – vyplňovač inzerátů (rozšíření do Chrome / Edge)

Inzerát vyplní za vás: nadpis, text, cenu, kontakt, rubriku Apple a fotky. **Odeslání, heslo, kontrolní kód a SMS kód zadáváte vy.** Nic se neodesílá samo.

## Instalace (jednou)
1. Stáhněte si složku `_bazos/rozsireni` (z větve `ccr-dcf0205c-b5j0zv`).
2. Chrome → `chrome://extensions` → zapněte **Režim pro vývojáře** → **Načíst rozbalené** → vyberte složku `rozsireni`.
   (Firefox nebo Safari: obsah `content.js` vložte jako nový skript do Tampermonkey.)

## Použití (po jednom inzerátu)
1. Otevřete https://mobil.bazos.cz → **Přidat inzerát**.
2. Vpravo dole se objeví panel **Fenix Mobile → Bazoš**.
3. Napoprvé rozbalte **Kontakt** a vyplňte jméno, telefon, e-mail a PSČ. Uloží se v prohlížeči.
4. Vyberte model, kapacitu pro cenu v inzerátu a barvu na fotce. Volitelně zaškrtněte fotky všech barev.
5. Klikněte na **Vyplnit inzerát**, zkontrolujte ho, doplňte heslo a odešlete. Pak opište SMS kód.

Když Bazoš změní formulář a některé pole se nevyplní, panel napíše které. Text pak vložíte tlačítkem **Zkopírovat text**.
Ceny jsou v `content.js` (pole `DATA`). Fotky se stahují z GitHubu, z větve e-shopu.
