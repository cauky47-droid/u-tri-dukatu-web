# /szn – podložka pro samostatný web

Obsah této složky se nasazuje na **http://ads-site.byethost7.com/szn/** (na FTP `htdocs/szn/`).
Hlavní web U tří dukátů se tím nemění a jeho deploy složku `szn/` přeskakuje.

## Jak nahrát web
1. Celý web (soubory, které mají ležet v kořeni webu) zkopíruj do `szn/` – `index.html` nebo `index.php` přepiš.
2. Commit + push do `main` (nebo do vývojové větve, viz `on.push.branches` v `.github/workflows/deploy-szn.yml`).
3. Workflow **Deploy /szn** nahraje soubory, ověří velikosti na FTP a web otevře v prohlížeči (screenshot v artefaktech běhu).

Ručně: Actions → *Deploy /szn* → Run workflow. Volba **Vyčistit** nejdřív smaže celou složku `szn/` na hostingu
(použij, když ze starého webu zůstaly soubory, které už v repozitáři nejsou).

## Pozor
- Odkazy v nahraném webu musí být **relativní** (`css/style.css`) nebo začínat `/szn/` – absolutní `/css/...` by mířily na hlavní web.
  Build nástroje: Vite `base: '/szn/'`, Next `basePath: '/szn'`, CRA `"homepage": "/szn"`.
- SPA nebo PHP router: v `szn/.htaccess` přepni na připravený blok s `RewriteEngine On`.
- Nenahrává se: `README.md`, `CLAUDE.md`, `.gitkeep`, `*.sqlite`.
- PHP: hosting má PHP 7.4+; přihlašovací údaje do DB nedávej do repozitáře (je veřejný), použij GitHub secret jako u `/iphone`.
