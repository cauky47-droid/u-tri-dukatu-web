<?php
// Zkopírujte na config.php a vyplňte. config.php se nenahrává do gitu.
return [
  // Cesta k SQLite souboru MIMO veřejnou složku (aby ho nešlo stáhnout přes web).
  'db'          => __DIR__ . '/../../penezenka-data/backup.sqlite',
  // Otisk správcovského tokenu: php -r "echo hash('sha256','VAS_TOKEN');"
  'admin_hash'  => '',
  // Povolené originy aplikace (CORS). Capacitor běží na https://localhost a capacitor://localhost.
  'origins'     => ['https://localhost', 'capacitor://localhost', 'http://localhost:5173'],
  'max_vault'   => 8192,   // strop velikosti šifry (B)
  'rate_per_min'=> 30,     // dotazů za minutu na jednu IP
];
