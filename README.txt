U TŘÍ DUKÁTŮ – kompletní web (katalog, aukce, příhozy, úschova, administrace)

NASAZENÍ NA BYETHOST (asi 10 minut)
1) VistaPanel -> MySQL Databases: vytvořte databázi. Poznamenejte si server (např. sql123.byethost7.com),
   název databáze (např. b7_12345678_utd), uživatele a heslo.
2) Nahrajte CELÝ obsah složky na hosting přes FTP (FileZilla) do složky htdocs.
   Pokud tam je výchozí index soubor hostingu, smažte ho.
3) V prohlížeči otevřete  vasedomena.byethost7.com/install.php  a vyplňte údaje z kroku 1
   a nové heslo do administrace. Tlačítko "Nainstalovat" vytvoří tabulky a naplní nabídku.
4) Smažte soubor install.php. Hotovo.

Administrace: vasedomena/admin/  (obchod, aukční položky, příhozy, kalendář aukcí,
úschovy a platební pokyny, uživatelé, nahrávání obrázků).

POZNÁMKY
- Nevyžaduje mod_rewrite ani Node. Stačí PHP 7.4+ a MySQL (nebo SQLite, pokud ho hosting má).
- Příhozy jsou nezávazné a aukce fiktivní, jak web uvádí. Ukázkové položky a ceny upravíte v administraci.
- Texty stránek (úvod, patička, podmínky) jsou součástí zkompilovaného front-endu. Jejich změna vyžaduje zdrojové kódy.
