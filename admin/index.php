<?php
require __DIR__ . '/../api/lib.php';
if (!installed()) { header('Location: ../install.php'); exit; }
session_start();
function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function utc($s) { if (!$s) return now_iso(); $d = new DateTime($s, new DateTimeZone('Europe/Prague')); $d->setTimezone(new DateTimeZone('UTC')); return $d->format('Y-m-d\TH:i:s\Z'); }
function prague($s) { $d = new DateTime($s ?: 'now', new DateTimeZone('UTC')); $d->setTimezone(new DateTimeZone('Europe/Prague')); return $d->format('Y-m-d\TH:i'); }
function slugify($s) { $t = @iconv('UTF-8', 'ASCII//TRANSLIT', $s); $t = strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '-', $t ?: $s), '-')); return $t !== '' ? $t : 'polozka-' . time(); }
function i($n, $v = '', $t = 'text', $ph = '', $sz = 18) { return '<input name="' . $n . '" type="' . $t . '" value="' . h($v) . '" placeholder="' . h($ph ?: $n) . '" size="' . $sz . '" title="' . h($ph ?: $n) . '">'; }
function sel($n, $opts, $v) { $o = ''; foreach ($opts as $k => $l) $o .= '<option value="' . h($k) . '"' . ($k == $v ? ' selected' : '') . '>' . h($l) . '</option>'; return '<select name="' . $n . '">' . $o . '</select>'; }
function images() { $o = []; foreach (glob(__DIR__ . '/../images/*.jpg') as $f) { $b = basename($f, '.jpg'); $o[$b] = $b; } return $o; }
function save_image($tmp, $name) {
  if (!function_exists('imagecreatefromstring')) return 'Server nemá knihovnu GD, obrázky nahrajte přes FTP.';
  $im = @imagecreatefromstring(@file_get_contents($tmp)); if (!$im) return 'Soubor není platný obrázek.';
  $w = imagesx($im); $hh = imagesy($im); $s = min($w, $hh);
  $sq = imagecrop($im, ['x' => (int)(($w - $s) / 2), 'y' => (int)(($hh - $s) / 2), 'width' => $s, 'height' => $s]); if (!$sq) return 'Obrázek se nepodařilo zpracovat.';
  $root = __DIR__ . '/../images/'; @mkdir($root . 'catalog', 0775, true);
  imagejpeg(imagescale($sq, 1254), $root . $name . '.jpg', 85);
  foreach ([640, 384] as $z) { $f = $root . 'catalog/' . $name . '-' . $z . '.webp'; $r = imagescale($sq, $z); if (function_exists('imagewebp')) imagewebp($r, $f, 82); else imagejpeg($r, $f, 82); }
  return '';
}
echo '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Administrace · U Tří dukátů</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:1040px;margin:1.5rem auto;padding:0 1rem;color:#172c24}nav a{margin-right:14px}input,select,textarea{padding:5px;margin:2px 2px 2px 0;max-width:100%}textarea{width:100%;height:90px}button{padding:6px 12px;background:#172c24;color:#fff;border:0;cursor:pointer}button.d{background:#8a2b1f}details,.box{border:1px solid #cfd8d3;padding:8px 12px;margin:8px 0}summary{cursor:pointer}.ok{background:#e6f3e6;padding:8px}.er{background:#fbe9e7;padding:8px}</style>';
if (isset($_POST['pw'])) { if (password_verify((string)$_POST['pw'], ADMIN_HASH)) { session_regenerate_id(true); $_SESSION['ok'] = 1; $_SESSION['csrf'] = bin2hex(random_bytes(16)); header('Location: ./'); exit; } $err = 'Špatné heslo.'; }
if (isset($_GET['logout'])) { session_destroy(); header('Location: ./'); exit; }
if (empty($_SESSION['ok'])) { echo '<h1>Administrace</h1>' . (isset($err) ? '<p class="er">' . h($err) . '</p>' : '') . '<form method="post"><input type="password" name="pw" placeholder="Heslo" autofocus> <button>Přihlásit</button></form>'; exit; }
$pdo = db(); $msg = ''; $bad = '';
$T = '<input type="hidden" name="csrf" value="' . h($_SESSION['csrf']) . '">';
if (isset($_POST['do'])) {
  if (!hash_equals($_SESSION['csrf'], (string)($_POST['csrf'] ?? ''))) { http_response_code(403); exit('Neplatný požadavek.'); }
  $P = $_POST; $do = $P['do'];
  try {
    if ($do === 'prod_save' || $do === 'prod_add') {
      $spec = []; foreach (preg_split('/\r?\n/', (string)($P['specs'] ?? '')) as $ln) if (strpos($ln, ':') !== false) { list($k, $v) = explode(':', $ln, 2); $spec[trim($k)] = trim($v); }
      $row = [$P['name'], $P['category'], $P['image'], $P['year'], $P['mint'], (float)$P['weight'], $P['fineness'], $P['metal'], $P['description'], $P['grade'], (int)$P['stock'], (int)$P['price'], json_encode($spec ?: new stdClass, JSON_UNESCAPED_UNICODE)];
      if ($do === 'prod_save') { $pdo->prepare('UPDATE products SET name=?,category=?,image=?,yr=?,mint=?,weight_g=?,fineness=?,metal=?,description=?,grade=?,stock=?,price_czk=?,specs=? WHERE id=?')->execute(array_merge($row, [(int)$P['id']])); $msg = 'Produkt uložen.'; }
      else { $pdo->prepare('INSERT INTO products(name,category,image,yr,mint,weight_g,fineness,metal,description,grade,stock,price_czk,specs,slug) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute(array_merge($row, [slugify($P['name']) . '-' . substr(bin2hex(random_bytes(2)), 0, 3)])); $msg = 'Produkt přidán.'; }
    }
    if ($do === 'prod_del') { $pdo->prepare('DELETE FROM products WHERE id=?')->execute([(int)$P['id']]); $msg = 'Produkt smazán.'; }
    if ($do === 'lot_save' || $do === 'lot_add') {
      $row = [$P['title'], $P['subtitle'], $P['category'], $P['image'], $P['metal'], $P['year'], $P['grade'], (float)$P['weight'], (int)$P['lo'], (int)$P['hi'], (int)$P['start'], utc($P['ends'])];
      if ($do === 'lot_save') { $pdo->prepare('UPDATE lots SET title=?,subtitle=?,category=?,image=?,metal=?,yr=?,grade=?,weight_g=?,est_low=?,est_high=?,start_czk=?,ends_at=? WHERE lot_no=?')->execute(array_merge($row, [$P['no']])); $msg = 'Položka uložena.'; }
      else { $pdo->prepare('INSERT INTO lots(title,subtitle,category,image,metal,yr,grade,weight_g,est_low,est_high,start_czk,ends_at,lot_no) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute(array_merge($row, [trim($P['no'])])); $msg = 'Položka přidána.'; }
    }
    if ($do === 'lot_del') { $pdo->prepare('DELETE FROM bids WHERE lot_no=?')->execute([$P['no']]); $pdo->prepare('DELETE FROM lots WHERE lot_no=?')->execute([$P['no']]); $msg = 'Položka i její příhozy smazány.'; }
    if ($do === 'bid_del') { $pdo->prepare('DELETE FROM bids WHERE id=?')->execute([(int)$P['id']]); $msg = 'Příhoz smazán.'; }
    if ($do === 'auc_save' || $do === 'auc_add') {
      if ($do === 'auc_save') $pdo->prepare('UPDATE auctions SET title=?,at_date=?,status=? WHERE id=?')->execute([$P['title'], utc($P['date']), $P['status'], $P['id']]);
      else $pdo->prepare('INSERT INTO auctions(title,at_date,status,id) VALUES(?,?,?,?)')->execute([$P['title'], utc($P['date']), $P['status'], 'aukce-' . (int)$P['id']]);
      $msg = 'Aukce uložena.';
    }
    if ($do === 'auc_del') { $pdo->prepare('DELETE FROM auctions WHERE id=?')->execute([$P['id']]); $msg = 'Aukce smazána.'; }
    if ($do === 'user_pw') { if (strlen($P['pw']) < 12) throw new Exception('Heslo musí mít aspoň 12 znaků.'); $pdo->prepare('UPDATE users SET pass_hash=? WHERE id=?')->execute([password_hash($P['pw'], PASSWORD_DEFAULT), (int)$P['id']]); $pdo->prepare('DELETE FROM sessions WHERE user_id=?')->execute([(int)$P['id']]); $msg = 'Heslo změněno.'; }
    if ($do === 'user_del') { foreach (['DELETE FROM sessions WHERE user_id=?', 'UPDATE bids SET user_id=NULL WHERE user_id=?', 'DELETE FROM escrow WHERE user_id=?', 'DELETE FROM users WHERE id=?'] as $q) $pdo->prepare($q)->execute([(int)$P['id']]); $msg = 'Uživatel smazán.'; }
    if ($do === 'esc_save') {
      $ins = null;
      if (trim($P['provider']) !== '') { $ins = []; foreach (['provider', 'providerId', 'beneficiary', 'account', 'reference', 'providerCaseUrl', 'termsUrl', 'contactUrl'] as $k) $ins[$k] = trim($P[$k]); $ins['feeCzk'] = (int)$P['feeCzk']; $ins['expiresAt'] = utc($P['expiresAt']); }
      $pdo->prepare('UPDATE escrow SET instructions=? WHERE id=?')->execute([$ins ? json_encode($ins, JSON_UNESCAPED_UNICODE) : null, $P['id']]); $msg = 'Úschova uložena.';
    }
    if ($do === 'esc_del') { $pdo->prepare('DELETE FROM escrow WHERE id=?')->execute([$P['id']]); $msg = 'Žádost smazána.'; }
    if ($do === 'upload') {
      $n = slugify(pathinfo($_FILES['f']['name'] ?? '', PATHINFO_FILENAME)); if (!empty($P['name'])) $n = slugify($P['name']);
      if (empty($_FILES['f']['tmp_name'])) throw new Exception('Vyberte soubor.');
      $e = save_image($_FILES['f']['tmp_name'], $n); if ($e) throw new Exception($e); $msg = 'Obrázek nahrán pod názvem „' . $n . '“ – vyberte ho u produktu nebo aukční položky.';
    }
  } catch (Throwable $e) { $bad = $e->getMessage(); }
}
$S = $_GET['s'] ?? 'products';
$tabs = ['products' => 'Obchod', 'lots' => 'Aukční položky', 'bids' => 'Příhozy', 'auctions' => 'Kalendář aukcí', 'escrow' => 'Úschovy', 'users' => 'Uživatelé', 'images' => 'Obrázky'];
echo '<h1>Administrace · U Tří dukátů</h1><nav>'; foreach ($tabs as $k => $l) echo '<a href="?s=' . $k . '"' . ($k === $S ? ' style="font-weight:700"' : '') . '>' . $l . '</a>'; echo '<a href="../">Web</a><a href="?logout=1">Odhlásit</a></nav>';
echo $msg ? '<p class="ok">' . h($msg) . '</p>' : ''; echo $bad ? '<p class="er">' . h($bad) . '</p>' : '';
function form($do, $hid, $body, $btn = 'Uložit', $del = null) {
  global $T; $x = '<form method="post" style="display:inline">' . $T . '<input type="hidden" name="do" value="' . $do . '">'; foreach ($hid as $k => $v) $x .= '<input type="hidden" name="' . $k . '" value="' . h($v) . '">';
  $x .= $body . '<button>' . $btn . '</button></form>';
  if ($del) { $x .= ' <form method="post" style="display:inline" onsubmit="return confirm(\'Opravdu smazat?\')">' . $T . '<input type="hidden" name="do" value="' . $del[0] . '">'; foreach ($del[1] as $k => $v) $x .= '<input type="hidden" name="' . $k . '" value="' . h($v) . '">'; $x .= '<button class="d">Smazat</button></form>'; }
  return $x;
}
function prod_body($r) {
  $sp = ''; foreach (json_decode($r['specs'] ?? '{}', true) ?: [] as $k => $v) $sp .= $k . ': ' . $v . "\n";
  return '<div>' . i('name', $r['name'] ?? '', 'text', 'Název', 40) . sel('category', ['investice' => 'Investiční zlato', 'numismatika' => 'Historické zlato', 'stribro' => 'Investiční stříbro', 'pametni' => 'České pamětní mince'], $r['category'] ?? 'investice') . sel('metal', ['zlato' => 'zlato', 'stříbro' => 'stříbro'], $r['metal'] ?? 'zlato') . sel('image', images(), $r['image'] ?? 'gold-bar') . '</div><div>'
    . i('year', $r['yr'] ?? '', 'text', 'Ročník', 12) . i('mint', $r['mint'] ?? '', 'text', 'Mincovna', 20) . i('weight', $r['weight_g'] ?? '', 'text', 'Hmotnost g', 8) . i('fineness', $r['fineness'] ?? '', 'text', 'Ryzost', 12) . i('grade', $r['grade'] ?? '', 'text', 'Provedení', 16) . i('price', $r['price_czk'] ?? '', 'number', 'Cena Kč', 8) . i('stock', $r['stock'] ?? 1, 'number', 'Sklad ks', 5) . '</div>'
    . '<textarea name="description" placeholder="Popis">' . h($r['description'] ?? '') . '</textarea><textarea name="specs" placeholder="Parametry, každý na řádek: Klíč: hodnota">' . h($sp) . '</textarea>';
}
function lot_body($r, $new = false) {
  return '<div>' . ($new ? i('no', '', 'text', 'Číslo (např. 149-001)', 14) : '') . i('title', $r['title'] ?? '', 'text', 'Název', 30) . i('subtitle', $r['subtitle'] ?? '', 'text', 'Podtitul', 30) . '</div><div>' . sel('category', ['numismatika' => 'Numismatika', 'investice' => 'Investiční mince', 'sety' => 'Sety a medaile'], $r['category'] ?? 'numismatika') . sel('metal', ['zlato' => 'zlato', 'stříbro' => 'stříbro'], $r['metal'] ?? 'zlato') . sel('image', images(), $r['image'] ?? 'gold-bar')
    . i('year', $r['yr'] ?? '', 'text', 'Ročník', 10) . i('grade', $r['grade'] ?? '', 'text', 'Zachovalost', 12) . i('weight', $r['weight_g'] ?? '', 'text', 'Hmotnost g', 8) . '</div><div>' . i('start', $r['start_czk'] ?? '', 'number', 'Vyvolávací cena', 10) . i('lo', $r['est_low'] ?? '', 'number', 'Odhad od', 10) . i('hi', $r['est_high'] ?? '', 'number', 'Odhad do', 10) . ' Konec (Praha): ' . i('ends', prague($r['ends_at'] ?? now_iso(time() + 7 * 86400)), 'datetime-local', 'Konec') . '</div>';
}
if ($S === 'products') {
  foreach ($pdo->query('SELECT * FROM products ORDER BY id')->fetchAll() as $r) echo '<details><summary><b>' . h($r['name']) . '</b> · ' . (int)$r['price_czk'] . ' Kč · sklad ' . (int)$r['stock'] . '</summary>' . form('prod_save', ['id' => $r['id']], prod_body($r), 'Uložit', ['prod_del', ['id' => $r['id']]]) . '</details>';
  echo '<h3>Přidat produkt</h3><div class="box">' . form('prod_add', [], prod_body([]), 'Přidat') . '</div>';
}
if ($S === 'lots') {
  foreach ($pdo->query('SELECT * FROM lots ORDER BY lot_no')->fetchAll() as $r) echo '<details><summary><b>' . h($r['lot_no']) . '</b> ' . h($r['title']) . '</summary>' . form('lot_save', ['no' => $r['lot_no']], lot_body($r), 'Uložit', ['lot_del', ['no' => $r['lot_no']]]) . '</details>';
  echo '<h3>Přidat položku</h3><div class="box">' . form('lot_add', [], lot_body([], true), 'Přidat') . '</div>';
}
if ($S === 'bids') {
  echo '<table width="100%">'; foreach ($pdo->query('SELECT * FROM bids ORDER BY id DESC LIMIT 100')->fetchAll() as $r) echo '<tr><td>' . h($r['lot_no']) . '</td><td>' . h($r['bidder']) . '</td><td>' . (int)$r['amount'] . ' Kč</td><td>' . h(prague($r['created_at'])) . '</td><td>' . form('bid_del', ['id' => $r['id']], '', 'Smazat') . '</td></tr>'; echo '</table>';
}
if ($S === 'auctions') {
  $st = ['upcoming' => 'připravovaná', 'open' => 'probíhá', 'closed' => 'ukončená'];
  foreach ($pdo->query('SELECT * FROM auctions ORDER BY at_date')->fetchAll() as $r) echo '<div class="box">' . h($r['id']) . ' ' . form('auc_save', ['id' => $r['id']], i('title', $r['title'], 'text', 'Název (Aukce 149 - …)', 40) . i('date', prague($r['at_date']), 'datetime-local', 'Datum') . sel('status', $st, $r['status']), 'Uložit', ['auc_del', ['id' => $r['id']]]) . '</div>';
  echo '<h3>Přidat aukci</h3><div class="box">' . form('auc_add', [], i('id', '', 'number', 'Číslo aukce', 6) . i('title', '', 'text', 'Aukce 151 - Název', 40) . i('date', '', 'datetime-local', 'Datum') . sel('status', $st, 'upcoming'), 'Přidat') . '</div>';
}
if ($S === 'escrow') {
  foreach ($pdo->query('SELECT e.*, u.login FROM escrow e LEFT JOIN users u ON u.id=e.user_id ORDER BY e.created_at DESC')->fetchAll() as $r) {
    $in = $r['instructions'] ? json_decode($r['instructions'], true) : []; $nm = array_map(function ($x) { return $x['qty'] . '× ' . $x['name']; }, json_decode($r['items'], true) ?: []);
    $f = ''; foreach (['provider' => 'Poskytovatel (prázdné = pokyny nezobrazovat)', 'providerId' => 'ID u poskytovatele', 'beneficiary' => 'Majitel účtu', 'account' => 'Číslo účtu', 'reference' => 'Identifikace platby', 'feeCzk' => 'Poplatek Kč', 'providerCaseUrl' => 'Odkaz na případ https://…', 'termsUrl' => 'Odkaz na podmínky', 'contactUrl' => 'Odkaz na řešení sporu'] as $k => $l) $f .= i($k, $in[$k] ?? '', 'text', $l, 32);
    echo '<div class="box"><b>' . h($r['id']) . '</b> · ' . h($r['login']) . ' · ' . (int)$r['amount'] . ' Kč · ' . h(implode(', ', $nm)) . '<br>' . form('esc_save', ['id' => $r['id']], $f . i('expiresAt', prague($in['expiresAt'] ?? now_iso(time() + 7 * 86400)), 'datetime-local', 'Platnost pokynů'), 'Uložit', ['esc_del', ['id' => $r['id']]]) . '</div>';
  }
}
if ($S === 'users') {
  foreach ($pdo->query('SELECT u.*, (SELECT COUNT(*) FROM bids b WHERE b.user_id=u.id) AS n FROM users u ORDER BY u.id DESC')->fetchAll() as $r) echo '<div class="box"><b>' . h($r['login']) . '</b> (' . h($r['alias']) . ') · příhozů: ' . (int)$r['n'] . ' · ' . h(prague($r['created_at'])) . '<br>' . form('user_pw', ['id' => $r['id']], i('pw', '', 'text', 'Nové heslo (min. 12 znaků)', 26), 'Změnit heslo', ['user_del', ['id' => $r['id']]]) . '</div>';
}
if ($S === 'images') {
  echo '<div class="box"><form method="post" enctype="multipart/form-data">' . $T . '<input type="hidden" name="do" value="upload"><input type="file" name="f" accept="image/*" required> ' . i('name', '', 'text', 'Název (volitelné, např. dukat-1915)', 30) . ' <button>Nahrát</button></form><p>Obrázek se ořízne na čtverec a vytvoří se všechny velikosti. Pak ho vyberete u produktu nebo aukční položky.</p></div><p>';
  foreach (images() as $b) echo '<img src="../images/' . h($b) . '.jpg" width="90" height="90" title="' . h($b) . '" style="object-fit:cover;margin:3px"> '; echo '</p>';
}
