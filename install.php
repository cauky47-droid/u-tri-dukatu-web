<?php
header('Content-Type: text/html; charset=utf-8');
$cfg = __DIR__ . '/api/config.php';
function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
$done = is_file($cfg) && strpos(file_get_contents($cfg), 'NOT_INSTALLED') === false;
$css = '<style>body{font:16px/1.55 system-ui,sans-serif;max-width:560px;margin:3rem auto;padding:0 1rem;color:#172c24}input{width:100%;padding:9px;margin:4px 0 14px;box-sizing:border-box}button{padding:11px 20px;background:#172c24;color:#fff;border:0;font-size:16px;cursor:pointer}.e{background:#fbe9e7;padding:10px}textarea{width:100%;height:150px}</style>';
echo '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Instalace · U Tří dukátů</title>' . $css;
if ($done) { echo '<h1>Web je nainstalován</h1><p>Z bezpečnostních důvodů nyní <b>smažte soubor install.php</b> z hostingu. <a href="./">Otevřít web</a> · <a href="admin/">Administrace</a></p>'; exit; }
$err = ''; $manual = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $sqlite = !empty($_POST['sqlite']);
  $pw = (string)($_POST['adminpw'] ?? '');
  if (strlen($pw) < 10) $err = 'Heslo do administrace musí mít aspoň 10 znaků.';
  elseif ($sqlite) { $dsn = 'sqlite:' . __DIR__ . '/data/utd.sqlite'; $u = ''; $pass = ''; @mkdir(__DIR__ . '/data', 0775, true); @file_put_contents(__DIR__ . '/data/.htaccess', "Require all denied\nDeny from all\n"); }
  else { $dsn = 'mysql:host=' . trim($_POST['host']) . ';dbname=' . trim($_POST['db']) . ';charset=utf8mb4'; $u = trim($_POST['user']); $pass = (string)$_POST['pass']; }
  if (!$err) {
    try { new PDO($dsn, $u, $pass, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]); }
    catch (Throwable $e) { $err = 'Nepodařilo se připojit k databázi: ' . $e->getMessage(); }
  }
  if (!$err) {
    $code = "<?php\ndefine('DB_DSN', " . var_export($dsn, true) . ");\ndefine('DB_USER', " . var_export($u, true) . ");\ndefine('DB_PASS', " . var_export($pass, true) . ");\ndefine('ADMIN_HASH', " . var_export(password_hash($pw, PASSWORD_DEFAULT), true) . ");\n";
    if (@file_put_contents($cfg, $code) === false) { $manual = $code; }
    else {
      try { require __DIR__ . '/app/bootstrap.php'; db(); header('Location: install.php'); exit; }
      catch (Throwable $e) { file_put_contents($cfg, "<?php\n// NOT_INSTALLED\n"); $err = 'Vytvoření tabulek selhalo: ' . $e->getMessage(); }
    }
  }
}
if ($manual) { echo '<h1>Skoro hotovo</h1><p>Hosting nepovolil zápis. Otevřete soubor <b>api/config.php</b> (FTP, Správce souborů), smažte jeho obsah a vložte tento text. Potom načtěte web.</p><textarea readonly>' . h($manual) . '</textarea>'; exit; }
echo '<h1>Instalace · U Tří dukátů</h1>' . ($err ? '<p class="e">' . h($err) . '</p>' : '') . '<p>Údaje o MySQL najdete ve VistaPanelu v části MySQL Databases.</p><form method="post">
<label>MySQL server (např. sql123.byethost7.com)<input name="host" value="' . h($_POST['host'] ?? '') . '"></label>
<label>Název databáze (např. b7_12345678_utd)<input name="db" value="' . h($_POST['db'] ?? '') . '"></label>
<label>Uživatel databáze<input name="user" value="' . h($_POST['user'] ?? '') . '"></label>
<label>Heslo databáze<input name="pass" type="password"></label>
<label>Nové heslo do administrace (min. 10 znaků)<input name="adminpw" type="password" required></label>
<label><input type="checkbox" name="sqlite" style="width:auto;display:inline"> Nemám MySQL, použít SQLite (jen pokud hosting podporuje)</label><br><br>
<button>Nainstalovat</button></form>';
