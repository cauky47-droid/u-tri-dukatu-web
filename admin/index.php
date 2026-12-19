<?php
// Zachycení chyb: místo bílé stránky ukáže hlášku a zapíše ji do data/error.log
function utd_fail(string $m): void {
  @file_put_contents(__DIR__ . '/../data/error.log', date('c') . " $m\n", FILE_APPEND);
  if (!headers_sent()) { http_response_code(500); header('Content-Type: text/html; charset=utf-8'); }
  echo '<!doctype html><meta charset="utf-8"><title>Chyba</title><div style="font:15px/1.5 sans-serif;max-width:760px;margin:40px auto;padding:20px;border:1px solid #d7d0c3;background:#fbf8f2"><h1 style="font:400 22px Georgia,serif">Web se nepodařilo načíst</h1><p>Technická zpráva:</p><pre style="white-space:pre-wrap;background:#fff;padding:10px;border:1px solid #eee">' . htmlspecialchars($m, ENT_QUOTES, 'UTF-8') . '</pre><p>PHP ' . PHP_VERSION . '</p></div>';
  exit;
}
set_exception_handler(function ($e) { utd_fail(get_class($e) . ': ' . $e->getMessage() . ' @ ' . basename($e->getFile()) . ':' . $e->getLine()); });
register_shutdown_function(function () { $e = error_get_last(); if ($e && in_array($e['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) utd_fail($e['message'] . ' @ ' . basename($e['file']) . ':' . $e['line']); });
require __DIR__ . '/../app/bootstrap.php';
if (!installed()) { header('Location: ../install.php'); exit; }
start_session('utd_admin');
header('X-Frame-Options: DENY');
$pdo = db();
close_expired_lots(); end_expired_sale();
function a_url(string $q = ''): string { return url('admin/' . ($q ? '?' . $q : '')); }
function inp(string $n, $v = '', string $t = 'text', string $l = '', string $extra = ''): string { return '<label>' . e($l ?: $n) . '<input name="' . $n . '" type="' . $t . '" value="' . e($v) . '"' . $extra . '></label>'; }
function sel(string $n, array $o, $v, string $l = ''): string { $x = ''; foreach ($o as $k => $t) $x .= '<option value="' . e($k) . '"' . ((string)$k === (string)$v ? ' selected' : '') . '>' . e($t) . '</option>'; return '<label>' . e($l ?: $n) . '<select name="' . $n . '">' . $x . '</select></label>'; }
/** Vodoznak „U Tří dukátů“ (brand/vodoznak.png) do pravého dolního rohu, šířka ~32 % fotky. */
function watermark($img): void {
  static $wm = null; if ($wm === null) $wm = @imagecreatefrompng(APP_ROOT . '/brand/vodoznak.png') ?: false;
  if (!$wm || setting('watermark', '1') !== '1') return;
  $W = imagesx($img); $H = imagesy($img); $w = (int)($W * .32); $h = (int)(imagesy($wm) * $w / imagesx($wm));
  imagealphablending($img, true);
  imagecopyresampled($img, $wm, $W - $w - (int)($W * .03), $H - $h - (int)($H * .03), 0, 0, $w, $h, imagesx($wm), imagesy($wm));
}
function save_upload(array $f, string $base): ?string {
  if (empty($f['tmp_name']) || !function_exists('imagecreatefromstring')) return null;
  $im = @imagecreatefromstring((string)file_get_contents($f['tmp_name'])); if (!$im) return null;
  @mkdir(APP_ROOT . '/images/p', 0775, true);
  foreach ([480, 1200] as $s) {
    $w = imagesx($im); $h = imagesy($im); $k = min(1, $s / max($w, $h));
    $r = imagescale($im, max(1, (int)($w * $k)), max(1, (int)($h * $k)));
    watermark($r);
    function_exists('imagewebp') ? imagewebp($r, APP_ROOT . "/images/p/$base-$s.webp", 82) : imagejpeg($r, APP_ROOT . "/images/p/$base-$s.webp", 85);
  }
  return $base;
}
function uploads(string $prefix, array $current): array {
  if (empty($_FILES['img']['name'][0])) return $current;
  foreach ($_FILES['img']['tmp_name'] as $i => $tmp) { $b = save_upload(['tmp_name' => $tmp], $prefix . '-' . substr(bin2hex(random_bytes(3)), 0, 6)); if ($b) $current[] = $b; }
  return $current;
}

if (isset($_POST['pw'])) {
  usleep(400000);
  $ah = (string)setting('admin_hash') ?: (defined('ADMIN_HASH') ? ADMIN_HASH : ''); // heslo z administrace má přednost před config.php
  if ($ah !== '' && password_verify((string)$_POST['pw'], $ah)) { session_regenerate_id(true); $_SESSION['admin'] = 1; header('Location: ' . a_url()); exit; }
  $err = 'Nesprávné heslo.';
}
if (isset($_GET['logout'])) { session_destroy(); header('Location: ' . a_url()); exit; }
$S = $_GET['s'] ?? 'orders';
$tabs = ['orders' => 'Objednávky', 'products' => 'Produkty', 'auctions' => 'Aukce', 'lots' => 'Aukční položky', 'users' => 'Zákazníci', 'settings' => 'Nastavení'];
?><!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Administrace · <?= e(setting('shop_name')) ?></title>
<link rel="icon" href="<?= url('brand/favicon.svg') ?>"><style>
body{font:14px/1.5 "Helvetica Neue",Arial,sans-serif;margin:0;background:#f6f3ec;color:#172420}a{color:#1b3229}
.top{background:#172c24;color:#e9dfc8;display:flex;gap:4px;align-items:center;padding:0 16px;flex-wrap:wrap}.top b{font-family:Georgia,serif;font-weight:400;margin-right:18px;font-size:16px}
.top a{color:#e9dfc8;text-decoration:none;padding:13px 10px;display:block}.top a.on{background:#a07f3b;color:#fff}.top .r{margin-left:auto}
main{max-width:1200px;margin:20px auto;padding:0 16px}h1{font:400 24px Georgia,serif}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #d7d0c3}th,td{padding:8px 10px;border-bottom:1px solid #eee7da;text-align:left;vertical-align:top}th{font-size:11px;text-transform:uppercase;color:#666;letter-spacing:.05em}
.box{background:#fff;border:1px solid #d7d0c3;padding:16px;margin-bottom:16px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px 14px}
label{display:block;font-size:12px;color:#555}input,select,textarea{display:block;width:100%;box-sizing:border-box;padding:7px;border:1px solid #c9c0b0;font:inherit;margin-top:3px;background:#fff}textarea{min-height:90px}
button,.btn{background:#172c24;color:#fff;border:0;padding:9px 16px;cursor:pointer;font:600 13px inherit;text-decoration:none;display:inline-block}.btn2{background:#a07f3b}.del{background:#8a2b1f}
.ok{background:#e4f1e6;padding:10px;border-left:3px solid #2e6b45}.er{background:#fbe9e7;padding:10px;border-left:3px solid #8a2b1f}.muted{color:#777}.tag{background:#eee7da;padding:2px 6px;font-size:11px;text-transform:uppercase}
.imgs{display:flex;gap:8px;flex-wrap:wrap}.imgs label{width:90px;text-align:center}.imgs img{width:90px;height:90px;object-fit:contain;background:#fff;border:1px solid #ddd}
.kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:18px}.kpi div{background:#fff;border:1px solid #d7d0c3;padding:12px}.kpi b{display:block;font:400 26px Georgia,serif}
</style></head><body>
<?php if (empty($_SESSION['admin'])): ?>
<main style="max-width:380px"><h1>Administrace</h1><?= isset($err) ? '<p class="er">' . e($err) . '</p>' : '' ?><form method="post" class="box"><?= inp('pw', '', 'password', 'Heslo', ' autofocus required') ?><br><button>Přihlásit</button></form></main>
<?php exit; endif;

$msg = ''; $bad = '';
if (is_post()) {
  if (!hash_equals(csrf_token(), (string)($_POST['csrf'] ?? ''))) exit('Neplatný požadavek.');
  $P = $_POST; $do = $P['do'] ?? '';
  try {
    if ($do === 'order') {
      $o = row('SELECT * FROM orders WHERE id=?', [(int)$P['id']]);
      if ($P['status'] !== $o['status']) {
        if ($P['status'] === 'stornovana') foreach (order_items((int)$o['id']) as $i) { if ($i['kind'] === 'product') q('UPDATE products SET stock=stock+? WHERE id=?', [$i['qty'], $i['ref_id']]); else q('UPDATE lots SET order_id=NULL WHERE id=?', [$i['ref_id']]); }
        q('INSERT INTO order_log(order_id, status, note, created_at) VALUES(?,?,?,?)', [$o['id'], $P['status'], 'Změna stavu v administraci', db_now()]);
        // e-mail zákazníkovi o změně stavu se automaticky neposílá (obchod komunikuje ručně)
      }
      q('UPDATE orders SET status=?, tracking=?, admin_note=?, paid_at=? WHERE id=?', [$P['status'], $P['tracking'], $P['admin_note'], in_array($P['status'], ['zaplacena', 'uschova'], true) && !$o['paid_at'] ? db_now() : $o['paid_at'], $o['id']]);
      $msg = 'Objednávka uložena.';
    }
    if ($do === 'product') {
      $id = (int)$P['id']; $cur = $id ? product_images(row('SELECT images FROM products WHERE id=?', [$id])) : [];
      $cur = array_values(array_diff($cur, (array)($P['rmimg'] ?? [])));
      $slug = $P['slug'] !== '' ? slugify($P['slug']) : slugify($P['name']);
      $imgs = json_encode(uploads($slug, $cur));
      $f = [$P['name'], $slug, $P['category'], $P['yr'], $P['issuer'], $P['mint'], (float)str_replace(',', '.', $P['weight_g']), $P['fineness'], $P['diameter'], $P['grade'], $P['mintage'], (int)$P['price_czk'], ((int)($P['price_before'] ?? 0)) ?: null, (int)$P['stock'], $P['badge'], (int)!empty($P['preorder']), (int)!empty($P['featured']), (int)!empty($P['active']), $P['description'], $imgs];
      if ($id) q('UPDATE products SET name=?,slug=?,category=?,yr=?,issuer=?,mint=?,weight_g=?,fineness=?,diameter=?,grade=?,mintage=?,price_czk=?,price_before=?,stock=?,badge=?,preorder=?,featured=?,active=?,description=?,images=? WHERE id=?', array_merge($f, [$id]));
      else q('INSERT INTO products(name,slug,category,yr,issuer,mint,weight_g,fineness,diameter,grade,mintage,price_czk,price_before,stock,badge,preorder,featured,active,description,images,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', array_merge($f, [db_now()]));
      $pid = $id ?: (int)db()->lastInsertId(); q('UPDATE products SET price_list=? WHERE id=?', [((int)($P['price_before'] ?? 0)) ?: (int)$P['price_czk'], $pid]);
      $msg = 'Produkt uložen.';
    }
    if ($do === 'auction') {
      $f = [(int)$P['no'], $P['title'], $P['intro'], str_replace('T', ' ', $P['starts_at']) . ':00', str_replace('T', ' ', $P['ends_at']) . ':00', (int)!empty($P['published'])];
      if ((int)$P['id']) q('UPDATE auctions SET no=?,title=?,intro=?,starts_at=?,ends_at=?,published=? WHERE id=?', array_merge($f, [(int)$P['id']]));
      else q('INSERT INTO auctions(no,title,intro,starts_at,ends_at,published) VALUES(?,?,?,?,?,?)', $f);
      if (!empty($P['restagger'])) { $a = row('SELECT * FROM auctions WHERE no=?', [(int)$P['no']]); foreach (rows('SELECT id, lot_no FROM lots WHERE auction_id=? AND closed=0', [$a['id']]) as $l) q('UPDATE lots SET ends_at=? WHERE id=?', [db_now(strtotime($a['ends_at']) + ($l['lot_no'] - 1) * 60), $l['id']]); }
      $msg = 'Aukce uložena.';
    }
    if ($do === 'lot') {
      $id = (int)$P['id']; $cur = $id ? lot_images(row('SELECT images FROM lots WHERE id=?', [$id])) : [];
      $cur = array_values(array_diff($cur, (array)($P['rmimg'] ?? [])));
      $a = row('SELECT * FROM auctions WHERE id=?', [(int)$P['auction_id']]);
      $ends = $P['ends_at'] !== '' ? str_replace('T', ' ', $P['ends_at']) . ':00' : db_now(strtotime($a['ends_at']) + ((int)$P['lot_no'] - 1) * 60);
      $f = [(int)$P['auction_id'], (int)$P['lot_no'], slugify($P['title']), $P['title'], $P['category'], $P['yr'], (float)str_replace(',', '.', $P['weight_g']), $P['grade'], $P['description'], json_encode(uploads('lot-' . slugify($P['title']), $cur)), (int)$P['start_czk'], (int)$P['est_low'], (int)$P['est_high'], $ends];
      if ($id) q('UPDATE lots SET auction_id=?,lot_no=?,slug=?,title=?,category=?,yr=?,weight_g=?,grade=?,description=?,images=?,start_czk=?,est_low=?,est_high=?,ends_at=?, closed=CASE WHEN ?>? THEN 0 ELSE closed END WHERE id=?', array_merge($f, [$ends, db_now(), $id]));
      else q('INSERT INTO lots(auction_id,lot_no,slug,title,category,yr,weight_g,grade,description,images,start_czk,est_low,est_high,ends_at,closed) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)', $f);
      $msg = 'Položka uložena.';
    }
    if ($do === 'bid_del') { $b = row('SELECT * FROM bids WHERE id=?', [(int)$P['id']]); q('DELETE FROM bids WHERE lot_id=? AND user_id=?', [$b['lot_id'], $b['user_id']]); q('DELETE FROM maxbids WHERE lot_id=? AND user_id=?', [$b['lot_id'], $b['user_id']]); $msg = 'Příhozy dražitele u položky smazány.'; }
    if ($do === 'del') { $t = ['product' => 'products', 'lot' => 'lots', 'auction' => 'auctions'][$P['what']]; q("DELETE FROM $t WHERE id=?", [(int)$P['id']]); $msg = 'Smazáno.'; }
    if ($do === 'user') { q('UPDATE users SET blocked=? WHERE id=?', [(int)!empty($P['blocked']), (int)$P['id']]); if ($P['pw'] !== '') q('UPDATE users SET pass_hash=? WHERE id=?', [password_hash($P['pw'], PASSWORD_DEFAULT), (int)$P['id']]); $msg = 'Uživatel uložen.'; }
    if ($do === 'adminpw') {
      $n = (string)($P['npw'] ?? '');
      if (strlen($n) < 10) throw new Exception('Nové heslo musí mít aspoň 10 znaků.');
      if ($n !== (string)($P['npw2'] ?? '')) throw new Exception('Hesla se neshodují.');
      set_setting('admin_hash', password_hash($n, PASSWORD_DEFAULT)); session_regenerate_id(true);
      $msg = 'Heslo do administrace změněno.';
    }
    if ($do === 'settings') {
      foreach (['shop_name', 'company', 'ico', 'dic', 'address', 'email', 'phone', 'hours', 'bank_account', 'iban', 'free_shipping_from', 'premium_pct', 'payment_days', 'packeta_api_key', 'escrow_name', 'escrow_ico', 'escrow_account', 'escrow_iban', 'escrow_days', 'sale_label', 'sale_until', 'sale_pct', 'gold_czk_g', 'xmas_by', 'notify_email', 'smtp_host', 'smtp_port', 'smtp_user'] as $k) set_setting($k, trim((string)($P[$k] ?? '')));
      foreach (['shipping', 'payment'] as $k) { $j = json_decode((string)$P[$k], true); if (!is_array($j)) throw new Exception("Pole „$k“ není platný JSON – neuloženo."); set_setting($k, json_encode($j, JSON_UNESCAPED_UNICODE)); }
      if (($P['smtp_pass'] ?? '') !== '') set_setting('smtp_pass', (string)$P['smtp_pass']);
      $fl = reprice_by_gold();
      $msg = 'Nastavení uloženo, ceny přepočteny podle ceny zlata.' . ($fl ? ' Na hodnotě zlata (bez slevy pod ni): ' . count($fl) . ' ks.' : '');
    }
    if ($do === 'testmail') {
      $to = setting('notify_email') ?: setting('email');
      $r = setting('smtp_host') !== '' ? smtp_send($to, 'Test upozornění – ' . setting('shop_name'), "Upozornění na objednávky fungují.\n\nOdesláno " . date('j. n. Y H:i')) : (@mail($to, 'Test upozornění', 'Upozornění na objednávky fungují.') ?: 'Funkce mail() na hostingu selhala – vyplňte SMTP server.');
      if ($r === true) $msg = "Testovací e-mail odeslán na $to."; else $bad = (string)$r;
    }
  } catch (Throwable $ex) { $bad = $ex->getMessage(); }
}
$T = csrf_field();
echo '<nav class="top"><b>U Tří dukátů</b>';
foreach ($tabs as $k => $l) echo '<a href="' . a_url('s=' . $k) . '"' . ($S === $k ? ' class="on"' : '') . '>' . $l . '</a>';
echo '<a class="r" href="' . url('') . '" target="_blank">Web ↗</a><a href="' . a_url('logout=1') . '">Odhlásit</a></nav><main>';
echo $msg ? '<p class="ok">' . e($msg) . '</p>' : ''; echo $bad ? '<p class="er">' . e($bad) . '</p>' : '';
$cats = array_map(function ($c) { return $c['name']; }, categories());

if ($S === 'orders') {
  if (!empty($_GET['id'])) {
    $o = row('SELECT * FROM orders WHERE id=?', [(int)$_GET['id']]);
    echo '<p><a href="' . a_url() . '">← Objednávky</a></p><h1>Objednávka ' . e($o['code']) . ' <span class="tag">' . e(status_label($o['status'])) . '</span></h1><div class="grid" style="grid-template-columns:2fr 1fr"><div>';
    echo '<table><tr><th>Položka</th><th>Ks</th><th>Cena</th></tr>';
    foreach (order_items((int)$o['id']) as $i) echo '<tr><td>' . e($i['name']) . ' <span class="muted">(' . ($i['kind'] === 'lot' ? 'aukce' : 'obchod') . ')</span></td><td>' . (int)$i['qty'] . '</td><td>' . czk($i['unit_price'] * $i['qty']) . '</td></tr>';
    echo '<tr><td>' . e($o['shipping_name']) . ($o['pickup_point'] ? '<br><span class="muted">' . e($o['pickup_point']) . '</span>' : '') . '</td><td></td><td>' . czk($o['shipping_price']) . '</td></tr><tr><td>' . e($o['payment_name']) . '</td><td></td><td>' . czk($o['payment_price']) . '</td></tr><tr><th>Celkem</th><td></td><th>' . czk($o['total']) . '</th></tr></table>';
    echo '<div class="box" style="margin-top:14px"><b>Zákazník</b><br>' . e($o['name']) . ($o['company'] ? '<br>' . e($o['company']) . ', IČO ' . e($o['ico']) . ' DIČ ' . e($o['dic']) : '') . '<br>' . e($o['street']) . ', ' . e($o['zip'] . ' ' . $o['city']) . '<br>' . e($o['email']) . ' · ' . e($o['phone'])
      . ($o['d_street'] ? '<br><br><b>Doručit na</b><br>' . e($o['d_name']) . ', ' . e($o['d_street']) . ', ' . e($o['d_zip'] . ' ' . $o['d_city']) : '') . ($o['note'] ? '<br><br><b>Poznámka</b><br>' . nl2br(e($o['note'])) : '') . '</div>';
    echo '<h3>Historie</h3><table>'; foreach (rows('SELECT * FROM order_log WHERE order_id=? ORDER BY id DESC', [$o['id']]) as $g) echo '<tr><td>' . dt($g['created_at']) . '</td><td>' . e(status_label($g['status'])) . '</td><td>' . e($g['note']) . '</td></tr>'; echo '</table></div>';
    echo '<form method="post" class="box">' . $T . '<input type="hidden" name="do" value="order"><input type="hidden" name="id" value="' . $o['id'] . '">' . sel('status', order_statuses(), $o['status'], 'Stav (zákazník dostane e-mail)') . inp('tracking', $o['tracking'], 'text', 'Číslo zásilky') . '<label>Interní poznámka<textarea name="admin_note">' . e($o['admin_note']) . '</textarea></label><br><button>Uložit</button>'
      . ($o['payment_code'] === 'uschova' ? '<p class="muted">Úschova: stav „Platba v úschově“ nastavte po potvrzení správce úschovy, pak „Odeslaná“. Kupující potom potvrdí převzetí.</p>' : '') . '<p><a href="' . e(order_public_url($o)) . '" target="_blank">Zobrazit jako zákazník ↗</a></p></form></div>';
  } else {
    $st = $_GET['st'] ?? '';
    echo '<div class="kpi"><div><b>' . (int)val("SELECT COUNT(*) FROM orders WHERE status='nova'") . '</b>nových objednávek</div><div><b>' . czk((int)val("SELECT COALESCE(SUM(total),0) FROM orders WHERE status<>'stornovana' AND created_at>=?", [date('Y-m-01')])) . '</b>obrat tento měsíc</div><div><b>' . (int)val('SELECT COUNT(*) FROM lots WHERE closed=0') . '</b>položek v dražbě</div><div><b>' . (int)val('SELECT COUNT(*) FROM lots WHERE closed=1 AND winner_id IS NOT NULL AND order_id IS NULL') . '</b>vydraženo, neobjednáno</div></div>';
    echo '<h1>Objednávky</h1><p>Filtr: <a href="' . a_url() . '">vše</a>'; foreach (order_statuses() as $k => $l) echo ' · <a href="' . a_url('st=' . $k) . '">' . $l . '</a>'; echo '</p><table><tr><th>Číslo</th><th>Datum</th><th>Zákazník</th><th>Doprava / platba</th><th>Celkem</th><th>Stav</th></tr>';
    $list = $st ? rows('SELECT * FROM orders WHERE status=? ORDER BY id DESC LIMIT 300', [$st]) : rows('SELECT * FROM orders ORDER BY id DESC LIMIT 300');
    if (!$list) echo '<tr><td colspan="6" class="muted">Zatím žádné objednávky.</td></tr>';
    foreach ($list as $o) echo '<tr><td><a href="' . a_url('id=' . $o['id']) . '"><b>' . e($o['code']) . '</b></a></td><td>' . dt($o['created_at']) . '</td><td>' . e($o['name']) . '<br><span class="muted">' . e($o['email']) . '</span></td><td>' . e($o['shipping_name']) . '<br><span class="muted">' . e($o['payment_name']) . '</span></td><td>' . czk($o['total']) . '</td><td><span class="tag">' . e(status_label($o['status'])) . '</span></td></tr>';
    echo '</table>';
  }
}
if ($S === 'products') {
  if (isset($_GET['id'])) {
    $p = (int)$_GET['id'] ? row('SELECT * FROM products WHERE id=?', [(int)$_GET['id']]) : ['id' => 0, 'active' => 1, 'stock' => 1, 'fineness' => '999,9/1000', 'mint' => 'Česká mincovna', 'issuer' => 'Česká národní banka', 'category' => array_key_first(categories())];
    $g = function ($k) use ($p) { return $p[$k] ?? ''; };
    echo '<p><a href="' . a_url('s=products') . '">← Produkty</a></p><h1>' . ($p['id'] ? e($p['name']) : 'Nový produkt') . '</h1><form method="post" enctype="multipart/form-data" class="box">' . $T . '<input type="hidden" name="do" value="product"><input type="hidden" name="id" value="' . (int)$p['id'] . '"><div class="grid">'
      . inp('name', $g('name'), 'text', 'Název', ' required') . inp('slug', $g('slug'), 'text', 'URL (prázdné = z názvu)') . sel('category', $cats, $g('category'), 'Kategorie') . inp('price_czk', $g('price_czk'), 'number', 'Cena Kč') . inp('price_before', $g('price_before'), 'number', 'Původní cena Kč (přeškrtnutá, prázdné = bez slevy)') . inp('stock', $g('stock'), 'number', 'Skladem ks')
      . inp('grade', $g('grade'), 'text', 'Provedení') . inp('yr', $g('yr'), 'text', 'Ročník') . inp('weight_g', $g('weight_g'), 'text', 'Hmotnost g') . inp('fineness', $g('fineness'), 'text', 'Ryzost') . inp('diameter', $g('diameter'), 'text', 'Průměr') . inp('mintage', $g('mintage'), 'text', 'Náklad')
      . inp('issuer', $g('issuer'), 'text', 'Emitent') . inp('mint', $g('mint'), 'text', 'Mincovna') . inp('badge', $g('badge'), 'text', 'Štítek (Novinka…)') . '</div><p>'
      . '<label style="display:inline"><input type="checkbox" name="active" value="1" style="display:inline;width:auto"' . ($g('active') ? ' checked' : '') . '> Zobrazit na webu</label> &nbsp; <label style="display:inline"><input type="checkbox" name="featured" value="1" style="display:inline;width:auto"' . ($g('featured') ? ' checked' : '') . '> Doporučený (úvodní strana)</label> &nbsp; <label style="display:inline"><input type="checkbox" name="preorder" value="1" style="display:inline;width:auto"' . ($g('preorder') ? ' checked' : '') . '> Připravujeme (nelze koupit)</label></p>'
      . '<label>Popis<textarea name="description" rows="5">' . e($g('description')) . '</textarea></label><h3>Fotografie</h3><div class="imgs">';
    foreach ($p['id'] ? product_images($p) : [] as $im) echo '<label><img src="' . img_url($im) . '" alt=""><input type="checkbox" name="rmimg[]" value="' . e($im) . '" style="display:inline;width:auto"> smazat</label>';
    echo '</div><label>Přidat fotografie (první = hlavní)<input type="file" name="img[]" accept="image/*" multiple></label><br><button>Uložit produkt</button></form>';
    if ($p['id']) echo '<form method="post" onsubmit="return confirm(\'Smazat produkt?\')">' . $T . '<input type="hidden" name="do" value="del"><input type="hidden" name="what" value="product"><input type="hidden" name="id" value="' . $p['id'] . '"><button class="del">Smazat produkt</button></form>';
  } else {
    echo '<h1>Produkty <a class="btn btn2" href="' . a_url('s=products&id=0') . '">+ Nový produkt</a></h1><table><tr><th></th><th>Název</th><th>Kategorie</th><th>Cena</th><th>Sklad</th><th>Stav</th></tr>';
    foreach (rows('SELECT * FROM products ORDER BY category, name') as $p) echo '<tr><td><img src="' . img_url(product_images($p)[0] ?? null) . '" width="44" height="44" style="object-fit:contain" alt=""></td><td><a href="' . a_url('s=products&id=' . $p['id']) . '">' . e($p['name']) . '</a></td><td>' . e($cats[$p['category']] ?? $p['category']) . '</td><td>' . czk($p['price_czk']) . '</td><td' . ((int)$p['stock'] < 1 ? ' style="color:#8a2b1f"' : '') . '>' . (int)$p['stock'] . '</td><td>' . ($p['active'] ? '' : '<span class="tag">skrytý</span>') . ($p['preorder'] ? '<span class="tag">připravujeme</span>' : '') . '</td></tr>';
    echo '</table>';
  }
}
if ($S === 'auctions') {
  echo '<h1>Aukce</h1>';
  $list = rows('SELECT * FROM auctions ORDER BY no DESC'); $list[] = ['id' => 0, 'no' => (int)val('SELECT COALESCE(MAX(no),0)+1 FROM auctions'), 'title' => '', 'intro' => '', 'starts_at' => db_now(strtotime('+7 days 10:00')), 'ends_at' => db_now(strtotime('+14 days 19:00')), 'published' => 0];
  foreach ($list as $a) {
    echo '<form method="post" class="box">' . $T . '<input type="hidden" name="do" value="auction"><input type="hidden" name="id" value="' . $a['id'] . '"><h3>' . ($a['id'] ? 'Aukce č. ' . (int)$a['no'] . ' <span class="tag">' . auction_state_label(auction_state($a)) . '</span> <a href="' . a_url('s=lots&a=' . $a['id']) . '">položky (' . (int)val('SELECT COUNT(*) FROM lots WHERE auction_id=?', [$a['id']]) . ')</a>' : 'Nová aukce') . '</h3><div class="grid">'
      . inp('no', $a['no'], 'number', 'Číslo') . inp('title', $a['title'], 'text', 'Název', ' required') . inp('starts_at', substr(str_replace(' ', 'T', $a['starts_at']), 0, 16), 'datetime-local', 'Zahájení') . inp('ends_at', substr(str_replace(' ', 'T', $a['ends_at']), 0, 16), 'datetime-local', 'Konec 1. položky') . '</div>'
      . '<label>Úvodní text<textarea name="intro" rows="2">' . e($a['intro']) . '</textarea></label><p><label style="display:inline"><input type="checkbox" name="published" value="1" style="display:inline;width:auto"' . ($a['published'] ? ' checked' : '') . '> Zveřejněná</label> &nbsp; <label style="display:inline"><input type="checkbox" name="restagger" value="1" style="display:inline;width:auto"> Přepočítat konce neuzavřených položek (po 1 min)</label></p><button>Uložit</button></form>';
  }
}
if ($S === 'lots') {
  $auctions = []; foreach (rows('SELECT id, no, title FROM auctions ORDER BY no DESC') as $a) $auctions[$a['id']] = 'č. ' . $a['no'] . ' – ' . $a['title'];
  if (isset($_GET['id'])) {
    $aid = (int)($_GET['a'] ?? array_key_first($auctions));
    $l = (int)$_GET['id'] ? row('SELECT * FROM lots WHERE id=?', [(int)$_GET['id']]) : ['id' => 0, 'auction_id' => $aid, 'lot_no' => (int)val('SELECT COALESCE(MAX(lot_no),0)+1 FROM lots WHERE auction_id=?', [$aid]), 'category' => array_key_first(categories())];
    $g = function ($k) use ($l) { return $l[$k] ?? ''; };
    echo '<p><a href="' . a_url('s=lots&a=' . $l['auction_id']) . '">← Položky</a></p><h1>' . ($l['id'] ? 'Položka ' . (int)$l['lot_no'] : 'Nová položka') . '</h1><form method="post" enctype="multipart/form-data" class="box">' . $T . '<input type="hidden" name="do" value="lot"><input type="hidden" name="id" value="' . (int)$l['id'] . '"><div class="grid">'
      . sel('auction_id', $auctions, $g('auction_id'), 'Aukce') . inp('lot_no', $g('lot_no'), 'number', 'Číslo položky') . inp('title', $g('title'), 'text', 'Název', ' required') . sel('category', $cats, $g('category'), 'Kategorie') . inp('yr', $g('yr'), 'text', 'Ročník') . inp('grade', $g('grade'), 'text', 'Zachovalost') . inp('weight_g', $g('weight_g'), 'text', 'Hmotnost g')
      . inp('start_czk', $g('start_czk'), 'number', 'Vyvolávací cena') . inp('est_low', $g('est_low'), 'number', 'Odhad od') . inp('est_high', $g('est_high'), 'number', 'Odhad do') . inp('ends_at', $g('ends_at') ? substr(str_replace(' ', 'T', $g('ends_at')), 0, 16) : '', 'datetime-local', 'Konec (prázdné = podle aukce)') . '</div>'
      . '<label>Popis<textarea name="description" rows="4">' . e($g('description')) . '</textarea></label><h3>Fotografie</h3><div class="imgs">';
    foreach ($l['id'] ? lot_images($l) : [] as $im) echo '<label><img src="' . img_url($im) . '" alt=""><input type="checkbox" name="rmimg[]" value="' . e($im) . '" style="display:inline;width:auto"> smazat</label>';
    echo '</div><label>Přidat fotografie<input type="file" name="img[]" accept="image/*" multiple></label><br><button>Uložit položku</button></form>';
    if ($l['id']) {
      echo '<h3>Příhozy</h3><table><tr><th>Částka</th><th>Dražitel</th><th>Čas</th><th></th></tr>';
      foreach (rows('SELECT b.*, u.alias, u.email, m.max_czk FROM bids b LEFT JOIN users u ON u.id=b.user_id LEFT JOIN maxbids m ON m.lot_id=b.lot_id AND m.user_id=b.user_id WHERE b.lot_id=? ORDER BY b.amount DESC', [$l['id']]) as $b)
        echo '<tr><td>' . czk($b['amount']) . ($b['auto'] ? ' <span class="muted">auto</span>' : '') . '</td><td>' . e($b['alias']) . ' <span class="muted">' . e($b['email']) . ' · maximum ' . czk($b['max_czk']) . '</span></td><td>' . dt($b['created_at']) . '</td><td><form method="post" onsubmit="return confirm(\'Smazat všechny příhozy tohoto dražitele u položky?\')">' . $T . '<input type="hidden" name="do" value="bid_del"><input type="hidden" name="id" value="' . $b['id'] . '"><button class="del">×</button></form></td></tr>';
      echo '</table><br><form method="post" onsubmit="return confirm(\'Smazat položku?\')">' . $T . '<input type="hidden" name="do" value="del"><input type="hidden" name="what" value="lot"><input type="hidden" name="id" value="' . $l['id'] . '"><button class="del">Smazat položku</button></form>';
    }
  } else {
    $aid = (int)($_GET['a'] ?? array_key_first($auctions));
    echo '<h1>Aukční položky <a class="btn btn2" href="' . a_url('s=lots&id=0&a=' . $aid) . '">+ Nová položka</a></h1><p>Aukce: '; foreach ($auctions as $k => $t) echo ($k === $aid ? '<b>' . e($t) . '</b>' : '<a href="' . a_url('s=lots&a=' . $k) . '">' . e($t) . '</a>') . ' · '; echo '</p><table><tr><th>Č.</th><th>Název</th><th>Vyvolávací</th><th>Aktuálně</th><th>Konec</th><th>Stav</th></tr>';
    foreach (rows('SELECT * FROM lots WHERE auction_id=? ORDER BY lot_no', [$aid]) as $l) { $st = lot_state($l); $w = $l['winner_id'] ? row('SELECT alias, email FROM users WHERE id=?', [$l['winner_id']]) : null;
      echo '<tr><td>' . (int)$l['lot_no'] . '</td><td><a href="' . a_url('s=lots&id=' . $l['id']) . '">' . e($l['title']) . '</a></td><td>' . czk($l['start_czk']) . '</td><td>' . czk($st['price']) . ' (' . $st['count'] . ')</td><td>' . dt($l['ends_at']) . '</td><td>' . ($l['closed'] ? ($w ? 'Vydražil ' . e($w['alias']) . ' <span class="muted">' . e($w['email']) . '</span>' . ($l['order_id'] ? ' · objednáno' : '') : 'Neprodáno') : 'V dražbě') . '</td></tr>'; }
    echo '</table>';
  }
}
if ($S === 'users') {
  echo '<h1>Zákazníci</h1><table><tr><th>E-mail</th><th>Jméno / přezdívka</th><th>Adresa</th><th>Objednávky</th><th>Akce</th></tr>';
  foreach (rows("SELECT u.*, (SELECT COUNT(*) FROM orders o WHERE o.user_id=u.id) AS n FROM users u WHERE u.login NOT LIKE '%.invalid' ORDER BY u.id DESC") as $u)
    echo '<tr><td>' . e($u['email'] ?: $u['login']) . '<br><span class="muted">' . dt($u['created_at'], 'j. n. Y') . '</span></td><td>' . e($u['name']) . '<br><span class="muted">' . e($u['alias']) . '</span></td><td>' . e(trim($u['street'] . ', ' . $u['zip'] . ' ' . $u['city'], ', ')) . '<br>' . e($u['phone']) . '</td><td>' . (int)$u['n'] . '</td><td><form method="post">' . $T . '<input type="hidden" name="do" value="user"><input type="hidden" name="id" value="' . $u['id'] . '"><input name="pw" placeholder="nové heslo"><label><input type="checkbox" name="blocked" value="1" style="display:inline;width:auto"' . ($u['blocked'] ? ' checked' : '') . '> blokovat</label><button>Uložit</button></form></td></tr>';
  echo '</table>';
}
if ($S === 'settings') {
  $s = settings();
  echo '<h1>Nastavení</h1><form method="post" class="box">' . $T . '<input type="hidden" name="do" value="settings"><h3>Firma a kontakt</h3><div class="grid">';
  foreach (['shop_name' => 'Název obchodu', 'company' => 'Firma', 'ico' => 'IČO', 'dic' => 'DIČ', 'address' => 'Adresa', 'email' => 'E-mail', 'phone' => 'Telefon', 'hours' => 'Otevírací doba'] as $k => $l) echo inp($k, $s[$k], 'text', $l);
  echo '</div><h3>Platby a aukce</h3><div class="grid">';
  foreach (['bank_account' => 'Číslo účtu', 'iban' => 'IBAN (pro QR platbu)', 'payment_days' => 'Splatnost (dny)', 'free_shipping_from' => 'Doprava zdarma od (Kč)', 'premium_pct' => 'Aukční přirážka %', 'packeta_api_key' => 'Zásilkovna API klíč (widget)'] as $k => $l) echo inp($k, $s[$k], 'text', $l);
  echo '</div><h3>Úschova kupní ceny (escrow)</h3><p class="muted">Platba přes úschovu se zákazníkům zobrazí, až vyplníte správce a číslo účtu úschovy. Správcem musí být nezávislý subjekt (advokát, notář nebo banka), se kterým máte uzavřenou smlouvu o úschově.</p><div class="grid">';
  foreach (['escrow_name' => 'Správce úschovy', 'escrow_ico' => 'IČO správce', 'escrow_account' => 'Číslo účtu úschovy', 'escrow_iban' => 'IBAN úschovy', 'escrow_days' => 'Automatické uvolnění po (dnech)'] as $k => $l) echo inp($k, $s[$k], 'text', $l);
  echo '</div><h3>Upozornění na objednávky (e-mail)</h3><p class="muted">Při každé nové objednávce přijde e-mail se zákazníkem, položkami a odkazem do administrace. Free hosting Byethost funkci mail() neposílá spolehlivě – vyplňte SMTP svého e-mailu (Seznam: smtp.seznam.cz, port 465; Gmail: smtp.gmail.com, port 465 a heslo aplikace).</p><div class="grid">'
    . inp('notify_email', setting('notify_email'), 'email', 'Posílat upozornění na (prázdné = e-mail obchodu)') . inp('smtp_host', setting('smtp_host'), 'text', 'SMTP server') . inp('smtp_port', setting('smtp_port') ?: '465', 'number', 'SMTP port (465 SSL / 587 STARTTLS)')
    . inp('smtp_user', setting('smtp_user'), 'text', 'SMTP uživatel (celý e-mail)') . inp('smtp_pass', '', 'password', setting('smtp_pass') !== '' ? 'SMTP heslo (uloženo – prázdné = beze změny)' : 'SMTP heslo');
  echo '</div><h3>Akce v e-shopu</h3><div class="grid">' . inp('sale_label', setting('sale_label'), 'text', 'Název akce (např. Vánoční akce)') . inp('sale_pct', setting('sale_pct'), 'number', 'Sleva akce v % (nikdy pod hodnotu zlata)') . inp('gold_czk_g', setting('gold_czk_g'), 'text', 'Cena zlata Kč/g (ryzí) – minimum pro cenu mince') . inp('xmas_by', setting('xmas_by'), 'text', 'Doručení do Vánoc při objednávce do (text v liště, např. 20. 12.)') . inp('sale_until', setting('sale_until'), 'date', 'Akce platí do (po tomto dni se přeškrtnuté ceny skryjí)');
  echo '</div><h3>Doprava a platba (JSON)</h3><p class="muted">price = cena Kč, max = max. hodnota objednávky (0 = bez limitu), free = 1 → zdarma nad limitem, pickup = 1 → výběr výdejního místa, only = povolené kódy dopravy.</p>'
    . '<label>Doprava<textarea name="shipping" rows="10" style="font-family:monospace;font-size:12px">' . e(json_encode(json_decode($s['shipping']), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)) . '</textarea></label><label>Platby<textarea name="payment" rows="10" style="font-family:monospace;font-size:12px">' . e(json_encode(json_decode($s['payment']), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)) . '</textarea></label><br><button>Uložit nastavení</button></form><form method="post" class="box">' . $T . '<input type="hidden" name="do" value="testmail"><b>Test upozornění:</b> odešle zkušební e-mail na adresu pro upozornění. <button>Poslat testovací e-mail</button></form>';
  echo '<h3>Heslo do administrace</h3><form method="post" class="box">' . $T . '<input type="hidden" name="do" value="adminpw"><div class="grid">' . inp('npw', '', 'password', 'Nové heslo (min. 10 znaků)', ' autocomplete="new-password" required minlength="10"') . inp('npw2', '', 'password', 'Nové heslo znovu', ' autocomplete="new-password" required minlength="10"') . '</div><button>Změnit heslo</button></form>';
}
echo '</main></body></html>';
