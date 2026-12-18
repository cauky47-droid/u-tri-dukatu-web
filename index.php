<?php
// Zachycení chyb: místo bílé stránky ukáže hlášku a zapíše ji do data/error.log
function utd_fail(string $m): void {
  @file_put_contents(__DIR__ . '/data/error.log', date('c') . " $m\n", FILE_APPEND);
  if (!headers_sent()) { http_response_code(500); header('Content-Type: text/html; charset=utf-8'); }
  echo '<!doctype html><meta charset="utf-8"><title>Chyba</title><div style="font:15px/1.5 sans-serif;max-width:760px;margin:40px auto;padding:20px;border:1px solid #d7d0c3;background:#fbf8f2"><h1 style="font:400 22px Georgia,serif">Web se nepodařilo načíst</h1><p>Technická zpráva:</p><pre style="white-space:pre-wrap;background:#fff;padding:10px;border:1px solid #eee">' . htmlspecialchars($m, ENT_QUOTES, 'UTF-8') . '</pre><p>PHP ' . PHP_VERSION . '</p></div>';
  exit;
}
set_exception_handler(function ($e) { utd_fail(get_class($e) . ': ' . $e->getMessage() . ' @ ' . basename($e->getFile()) . ':' . $e->getLine()); });
register_shutdown_function(function () { $e = error_get_last(); if ($e && in_array($e['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) utd_fail($e['message'] . ' @ ' . basename($e['file']) . ':' . $e['line']); });
require __DIR__ . '/app/bootstrap.php';
if (!installed()) { header('Location: install.php'); exit; }
start_session();
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('X-Frame-Options: SAMEORIGIN');

$route = trim((string)($_GET['route'] ?? ''), '/');
$seg = $route === '' ? [] : explode('/', $route);
db();
close_expired_lots(); end_expired_sale();

function view(string $name, array $vars = []): void {
  extract($vars);
  ob_start();
  require __DIR__ . "/app/views/$name.php";
  $content = ob_get_clean();
  require __DIR__ . '/app/views/layout.php';
  exit;
}
function not_found(): void { http_response_code(404); view('404', ['title' => 'Stránka nenalezena']); }

$s0 = $seg[0] ?? '';
switch ($s0) {
  case '':
    view('home', ['title' => 'Zlaté mince, dukáty a numismatické aukce', 'home' => true]);

  case 'obchod':
  case 'hledat':
    $cat = $seg[1] ?? '';
    if ($cat !== '' && !isset(categories()[$cat])) not_found();
    if ($cat === 'historicke-mince') {
      $lots = rows("SELECT l.*, a.no AS auction_no, a.title AS auction_title FROM lots l JOIN auctions a ON a.id=l.auction_id AND a.published=1 WHERE l.category='historicke-mince' AND l.closed=1 ORDER BY a.ends_at DESC, l.lot_no");
      foreach ($lots as &$l) $l['st'] = lot_state($l, current_user()); unset($l);
      view('history', ['title' => 'Historické mince', 'cat' => categories()[$cat], 'lots' => $lots]);
    }
    $f = ['cat' => $cat, 'q' => trim((string)($_GET['q'] ?? '')), 'grade' => (array)($_GET['provedeni'] ?? []), 'pmin' => $_GET['od'] ?? '', 'pmax' => $_GET['do'] ?? '', 'stock' => !empty($_GET['skladem']), 'sort' => $_GET['razeni'] ?? ''];
    $title = $s0 === 'hledat' ? 'Hledání: ' . $f['q'] : ($cat ? categories()[$cat]['name'] : 'Obchod');
    view('category', ['title' => $title, 'f' => $f, 'products' => product_search($f), 'cat' => $cat ? categories()[$cat] : null, 'isSearch' => $s0 === 'hledat']);

  case 'produkt':
    $p = row('SELECT * FROM products WHERE slug=? AND active=1', [$seg[1] ?? '']);
    if (!$p) not_found();
    $related = rows('SELECT * FROM products WHERE active=1 AND category=? AND id<>? AND stock>0 ORDER BY featured DESC, id DESC LIMIT 4', [$p['category'], $p['id']]);
    view('product', ['title' => $p['name'], 'p' => $p, 'related' => $related, 'metaDesc' => mb_substr($p['description'], 0, 155), 'ogImage' => img_url(product_images($p)[0] ?? null, 1200)]);

  case 'kosik':
    $step = $seg[1] ?? '';
    if (is_post() && $step === '') {
      csrf_check();
      foreach ((array)($_POST['qty'] ?? []) as $k => $v) if (isset(cart()[$k])) cart_set($k, max(0, min(99, (int)$v)));
      if (!empty($_POST['remove'])) cart_set((string)$_POST['remove'], 0);
      redirect(isset($_POST['next']) ? 'kosik/doprava' : 'kosik');
    }
    $lines = cart_lines(); $total = lines_total($lines);
    if ($step === '') view('cart', ['title' => 'Košík', 'lines' => $lines, 'total' => $total, 'noindex' => true]);
    if (!lines_ok($lines)) { if ($lines) flash('Upravte prosím položky v košíku.', 'error'); redirect('kosik'); }
    if ($step === 'doprava') {
      if (is_post()) {
        csrf_check();
        $sh = find_method(shipping_methods(), post('shipping')); $pa = find_method(payment_methods(), post('payment'));
        $_SESSION['checkout'] = array_merge(checkout(), ['shipping' => post('shipping'), 'payment' => post('payment'), 'pickup' => post('pickup')]);
        if (!$sh || !shipping_available($sh, $total)) flash('Vyberte prosím způsob dopravy.', 'error');
        elseif (!$pa || !payment_available($pa, $sh['code'], $total, lines_have_lot($lines))) flash('Vyberte prosím platbu dostupnou pro zvolenou dopravu.', 'error');
        elseif ($sh['pickup'] && post('pickup') === '') flash('Vyberte prosím výdejní místo Zásilkovny.', 'error');
        else redirect('kosik/udaje');
        redirect('kosik/doprava');
      }
      view('checkout-shipping', ['title' => 'Doprava a platba', 'lines' => $lines, 'total' => $total, 'noindex' => true]);
    }
    if ($step === 'udaje') {
      $c = checkout();
      if (empty($c['shipping']) || empty($c['payment'])) redirect('kosik/doprava');
      $errors = [];
      if (is_post()) {
        csrf_check();
        $fields = ['email', 'phone', 'name', 'company', 'ico', 'dic', 'street', 'city', 'zip', 'd_name', 'd_street', 'd_city', 'd_zip', 'note'];
        foreach ($fields as $k) $c[$k] = mb_substr(post($k), 0, $k === 'note' ? 1000 : 160);
        $c['other_delivery'] = !empty($_POST['other_delivery']); $c['is_company'] = !empty($_POST['is_company']);
        if (!$c['other_delivery']) foreach (['d_name', 'd_street', 'd_city', 'd_zip'] as $k) $c[$k] = '';
        if (!$c['is_company']) foreach (['company', 'ico', 'dic'] as $k) $c[$k] = '';
        $_SESSION['checkout'] = $c;
        if (!filter_var($c['email'], FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Zadejte platný e-mail.';
        if (!preg_match('/^\+?[0-9 ]{9,16}$/', $c['phone'])) $errors['phone'] = 'Zadejte telefon, např. +420 777 123 456.';
        foreach (['name' => 'Vyplňte jméno a příjmení.', 'street' => 'Vyplňte ulici a číslo popisné.', 'city' => 'Vyplňte město.'] as $k => $m) if ($c[$k] === '') $errors[$k] = $m;
        if (!preg_match('/^\d{3} ?\d{2}$/', $c['zip'])) $errors['zip'] = 'PSČ ve tvaru 702 00.';
        if ($c['is_company'] && !preg_match('/^\d{8}$/', $c['ico'])) $errors['ico'] = 'IČO má 8 číslic.';
        if ($c['other_delivery']) foreach (['d_name', 'd_street', 'd_city', 'd_zip'] as $k) if ($c[$k] === '') $errors[$k] = 'Vyplňte doručovací adresu.';
        if (empty($_POST['terms'])) $errors['terms'] = 'Pro odeslání objednávky je nutný souhlas s obchodními podmínkami.';
        if (!$errors) {
          [$o, $err] = create_order($c, $lines);
          if ($o) {
            $_SESSION['cart'] = [];
            unset($_SESSION['checkout']['note']);
            $_SESSION['orders'][] = $o['code'];
            redirect('objednavka/' . $o['code'] . '?t=' . $o['token'] . '&nova=1');
          }
          flash($err, 'error');
        }
      } else {
        $u = current_user();
        if ($u) foreach (['email', 'phone', 'name', 'street', 'city', 'zip', 'company', 'ico', 'dic'] as $k) if (empty($c[$k])) $c[$k] = (string)($u[$k] ?? '');
        if ($u && !empty($u['company'])) $c['is_company'] = true;
      }
      view('checkout-details', ['title' => 'Dodací údaje', 'lines' => $lines, 'total' => $total, 'c' => $c, 'errors' => $errors, 'noindex' => true]);
    }
    not_found();

  case 'objednavka':
    $o = row('SELECT * FROM orders WHERE code=?', [$seg[1] ?? '']);
    $u = current_user();
    if (!$o || !(hash_equals($o['token'], (string)($_GET['t'] ?? '')) || ($u && (int)$o['user_id'] === (int)$u['id']))) not_found();
    if (is_post() && $o['payment_code'] === 'uschova') {
      csrf_check();
      if (isset($_POST['release']) && $o['status'] === 'odeslana') {
        q('UPDATE orders SET status=? WHERE id=?', ['vyrizena', $o['id']]);
        q('INSERT INTO order_log(order_id, status, note, created_at) VALUES(?,?,?,?)', [$o['id'], 'vyrizena', 'Kupující potvrdil převzetí – pokyn k uvolnění úschovy', db_now()]);
        send_mail(setting('email'), 'Úschova k uvolnění: ' . $o['code'], "Kupující potvrdil převzetí objednávky {$o['code']}. Předejte správci úschovy pokyn k výplatě.");
        flash('Děkujeme. Převzetí je potvrzené, správce úschovy uvolní platbu prodávajícímu.');
      }
      if (isset($_POST['dispute']) && in_array($o['status'], ['uschova', 'odeslana'], true)) {
        $msg = mb_substr(post('reason'), 0, 1000);
        q('INSERT INTO order_log(order_id, status, note, created_at) VALUES(?,?,?,?)', [$o['id'], $o['status'], 'Reklamace kupujícího: ' . $msg, db_now()]);
        send_mail(setting('email'), 'Problém s objednávkou v úschově: ' . $o['code'], $msg);
        flash('Problém jsme zaznamenali. Úschova zůstává zablokovaná, dokud se věc nevyřeší.', 'info');
      }
      redirect('objednavka/' . $o['code'] . '?t=' . $o['token']);
    }
    view('order', ['title' => 'Objednávka č. ' . $o['code'], 'o' => $o, 'items' => order_items((int)$o['id']), 'isNew' => !empty($_GET['nova']), 'noindex' => true]);

  case 'aukce':
    if (!isset($seg[1])) {
      $auctions = rows('SELECT * FROM auctions WHERE published=1 ORDER BY starts_at DESC');
      view('auctions', ['title' => 'Aukce', 'auctions' => $auctions]);
    }
    $a = row('SELECT * FROM auctions WHERE no=? AND published=1', [(int)$seg[1]]);
    if (!$a) not_found();
    if (!isset($seg[2])) {
      $f = ['q' => trim((string)($_GET['q'] ?? '')), 'cat' => $_GET['kategorie'] ?? '', 'stav' => $_GET['stav'] ?? '', 'razeni' => $_GET['razeni'] ?? ''];
      $w = ['auction_id=?']; $p = [$a['id']];
      if ($f['q'] !== '') { $w[] = 'LOWER(title) LIKE ?'; $p[] = '%' . mb_strtolower($f['q']) . '%'; }
      if ($f['cat'] !== '') { $w[] = 'category=?'; $p[] = $f['cat']; }
      $order = ['cena' => 'start_czk ASC', 'cena-desc' => 'start_czk DESC', 'konec' => 'ends_at ASC'][$f['razeni']] ?? 'lot_no ASC';
      $lots = rows('SELECT * FROM lots WHERE ' . implode(' AND ', $w) . " ORDER BY $order", $p);
      foreach ($lots as &$l) { $l['auction_no'] = $a['no']; $l['st'] = lot_state($l, current_user()); } unset($l);
      if ($f['stav'] === 'bez') $lots = array_values(array_filter($lots, function ($l) { return !$l['st']['hasBids']; }));
      if ($f['stav'] === 'moje') $lots = array_values(array_filter($lots, function ($l) { return $l['st']['you'] !== null; }));
      view('auction', ['title' => 'Aukce č. ' . $a['no'] . ' – ' . $a['title'], 'a' => $a, 'lots' => $lots, 'f' => $f]);
    }
    $lot = row('SELECT * FROM lots WHERE auction_id=? AND lot_no=?', [$a['id'], (int)$seg[2]]);
    if (!$lot) not_found();
    $lot['auction_no'] = $a['no'];
    $u = current_user();
    if (is_post()) {
      csrf_check();
      if (!$u) redirect('prihlaseni?next=' . rawurlencode(lot_url($lot)));
      if (isset($_POST['watch'])) {
        if (row('SELECT 1 FROM watchlist WHERE user_id=? AND lot_id=?', [$u['id'], $lot['id']])) q('DELETE FROM watchlist WHERE user_id=? AND lot_id=?', [$u['id'], $lot['id']]);
        else q('INSERT INTO watchlist(user_id, lot_id) VALUES(?,?)', [$u['id'], $lot['id']]);
        redirect(lot_url($lot));
      }
      if (!profile_complete($u)) { flash('Před prvním příhozem prosím doplňte kontaktní a doručovací údaje.', 'info'); redirect('ucet/udaje?next=' . rawurlencode(lot_url($lot))); }
      if (empty($_POST['confirm'])) flash('Potvrďte prosím, že příhoz je závazný.', 'error');
      else { [$ok, $msg] = place_bid((int)$lot['id'], $u, (int)preg_replace('/\D/', '', post('amount'))); flash($msg, $ok ? 'ok' : 'error'); }
      redirect(lot_url($lot) . '#prihoz');
    }
    $prev = row('SELECT lot_no, slug FROM lots WHERE auction_id=? AND lot_no<? ORDER BY lot_no DESC LIMIT 1', [$a['id'], $lot['lot_no']]);
    $next = row('SELECT lot_no, slug FROM lots WHERE auction_id=? AND lot_no>? ORDER BY lot_no ASC LIMIT 1', [$a['id'], $lot['lot_no']]);
    $watch = $u ? (bool)row('SELECT 1 FROM watchlist WHERE user_id=? AND lot_id=?', [$u['id'], $lot['id']]) : false;
    view('lot', ['title' => 'Položka ' . $lot['lot_no'] . ': ' . $lot['title'], 'a' => $a, 'lot' => $lot, 'st' => lot_state($lot, $u), 'history' => bid_history((int)$lot['id'], $u),
      'prev' => $prev, 'next' => $next, 'watch' => $watch, 'ogImage' => img_url(lot_images($lot)[0] ?? null, 1200), 'metaDesc' => mb_substr($lot['description'], 0, 155)]);

  case 'ajax':
    $what = $seg[1] ?? '';
    if ($what === 'lot') {
      $lot = row('SELECT * FROM lots WHERE id=?', [(int)($seg[2] ?? 0)]);
      if (!$lot) json_out(['error' => 'not found'], 404);
      $u = current_user();
      json_out(lot_state($lot, $u) + ['history' => bid_history((int)$lot['id'], $u, 10), 'serverTs' => time()]);
    }
    if ($what === 'kosik' && is_post()) {
      csrf_check();
      $id = (int)($_POST['id'] ?? 0); $qty = max(1, min(99, (int)($_POST['qty'] ?? 1)));
      $p = row('SELECT * FROM products WHERE id=? AND active=1', [$id]);
      if (!$p || $p['preorder'] || (int)$p['stock'] < 1) json_out(['ok' => false, 'message' => 'Produkt není skladem.'], 409);
      $key = 'p:' . $id; $had = cart()[$key] ?? 0; $new = min((int)$p['stock'], $had + $qty);
      cart_set($key, $new);
      $limited = $new < $had + $qty;
      json_out(['ok' => true, 'count' => cart_count(), 'total' => czk(lines_total(cart_lines())), 'name' => $p['name'], 'image' => img_url(product_images($p)[0] ?? null), 'price' => czk($p['price_czk']),
        'message' => $limited ? 'V košíku je maximální skladové množství (' . $p['stock'] . ' ks).' : 'Přidáno do košíku']);
    }
    if ($what === 'vydrazeno' && is_post()) {
      csrf_check(); $u = require_login();
      $l = row('SELECT * FROM lots WHERE id=? AND winner_id=? AND order_id IS NULL', [(int)($_POST['id'] ?? 0), $u['id']]);
      if ($l) cart_set('l:' . $l['id'], 1);
      redirect('kosik');
    }
    json_out(['error' => 'not found'], 404);

  case 'prihlaseni':
    if (current_user()) redirect('ucet');
    $err = '';
    if (is_post()) {
      csrf_check();
      $u = row('SELECT * FROM users WHERE LOWER(login)=LOWER(?) OR LOWER(email)=LOWER(?)', [post('email'), post('email')]);
      usleep(200000);
      if ($u && !$u['blocked'] && password_verify((string)($_POST['password'] ?? ''), $u['pass_hash'])) { login_user($u); redirect(safe_next(post('next'))); }
      $err = 'Nesprávný e-mail nebo heslo.';
    }
    view('login', ['title' => 'Přihlášení', 'err' => $err, 'noindex' => true]);

  case 'registrace':
    if (current_user()) redirect('ucet');
    $errors = []; $d = ['email' => '', 'name' => '', 'phone' => ''];
    if (is_post()) {
      csrf_check();
      foreach ($d as $k => $_) $d[$k] = mb_substr(post($k), 0, 160);
      $pw = (string)($_POST['password'] ?? '');
      if (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Zadejte platný e-mail.';
      elseif (row('SELECT id FROM users WHERE LOWER(login)=LOWER(?) OR LOWER(email)=LOWER(?)', [$d['email'], $d['email']])) $errors['email'] = 'Účet s tímto e-mailem už existuje. Přihlaste se.';
      if ($d['name'] === '') $errors['name'] = 'Vyplňte jméno a příjmení.';
      if (strlen($pw) < 10) $errors['password'] = 'Heslo musí mít alespoň 10 znaků.';
      if (empty($_POST['terms'])) $errors['terms'] = 'Je nutný souhlas s obchodními podmínkami a aukčním řádem.';
      if (!$errors) {
        $alias = 'Dražitel ' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));
        q('INSERT INTO users(login, email, pass_hash, alias, name, phone, created_at, newsletter) VALUES(?,?,?,?,?,?,?,?)', [$d['email'], $d['email'], password_hash($pw, PASSWORD_DEFAULT), $alias, $d['name'], $d['phone'], db_now(), !empty($_POST['newsletter']) ? 1 : 0]);
        login_user(row('SELECT * FROM users WHERE id=?', [db()->lastInsertId()]));
        flash('Vítejte! Účet je založen. Pro dražení doplňte adresu.');
        redirect(safe_next(post('next'), 'ucet/udaje'));
      }
    }
    view('register', ['title' => 'Registrace', 'errors' => $errors, 'd' => $d, 'noindex' => true]);

  case 'odhlaseni':
    if (is_post()) { csrf_check(); unset($_SESSION['uid'], $_SESSION['checkout']); session_regenerate_id(true); flash('Byli jste odhlášeni.'); }
    redirect('');

  case 'ucet':
    $u = require_login();
    $tab = $seg[1] ?? '';
    $data = ['title' => 'Můj účet', 'u' => $u, 'tab' => $tab, 'noindex' => true];
    if ($tab === 'udaje') {
      $errors = [];
      if (is_post()) {
        csrf_check();
        $d = [];
        foreach (['name', 'phone', 'street', 'city', 'zip', 'company', 'ico', 'dic', 'alias'] as $k) $d[$k] = mb_substr(post($k), 0, 160);
        if ($d['name'] === '') $errors['name'] = 'Vyplňte jméno.';
        if (!preg_match('/^\+?[0-9 ]{9,16}$/', $d['phone'])) $errors['phone'] = 'Zadejte platný telefon.';
        if ($d['street'] === '') $errors['street'] = 'Vyplňte ulici.';
        if ($d['city'] === '') $errors['city'] = 'Vyplňte město.';
        if (!preg_match('/^\d{3} ?\d{2}$/', $d['zip'])) $errors['zip'] = 'PSČ ve tvaru 702 00.';
        if ($d['ico'] !== '' && !preg_match('/^\d{8}$/', $d['ico'])) $errors['ico'] = 'IČO má 8 číslic.';
        if (mb_strlen($d['alias']) < 3 || !preg_match('/^[\p{L}\p{N} ._-]+$/u', $d['alias'])) $errors['alias'] = 'Přezdívka 3–24 znaků (písmena, číslice, mezera).';
        elseif (row('SELECT id FROM users WHERE LOWER(alias)=LOWER(?) AND id<>?', [$d['alias'], $u['id']])) $errors['alias'] = 'Přezdívka je obsazená.';
        if (!$errors) {
          q('UPDATE users SET name=?, phone=?, street=?, city=?, zip=?, company=?, ico=?, dic=?, alias=? WHERE id=?', array_merge(array_values($d), [$u['id']]));
          if (($_POST['password'] ?? '') !== '') {
            if (strlen($_POST['password']) < 10) { flash('Nové heslo musí mít alespoň 10 znaků – nebylo změněno.', 'error'); redirect('ucet/udaje'); }
            q('UPDATE users SET pass_hash=? WHERE id=?', [password_hash($_POST['password'], PASSWORD_DEFAULT), $u['id']]);
          }
          flash('Údaje jsou uložené.');
          redirect(safe_next(post('next'), 'ucet/udaje'));
        }
        $u = array_merge($u, $d);
      }
      $data += ['errors' => $errors, 'u' => $u, 'title' => 'Osobní údaje'];
    }
    view('account', $data);

  case 'vysledky-trhu':
    $items = json_decode((string)@file_get_contents(__DIR__ . '/app/market.json'), true) ?: [];
    view('market', ['title' => 'Výsledky trhu – vydražené zlaté mince', 'items' => $items, 'metaDesc' => 'Přehled vydražených zlatých mincí od 100 000 Kč: stokoruny 1908, svatováclavské dukáty a desetidukáty s datem a dosaženou cenou.']);

  case 'stranka':
    $pages = require __DIR__ . '/app/pages.php';
    $pg = $pages[$seg[1] ?? ''] ?? null;
    if (!$pg) not_found();
    view('page', ['title' => $pg['title'], 'pg' => $pg, 'slug' => $seg[1]]);

  case 'sitemap.xml':
    header('Content-Type: application/xml; charset=utf-8');
    $h = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost');
    $urls = [url(''), url('obchod'), url('aukce'), url('vysledky-trhu')];
    foreach (categories() as $c) $urls[] = url('obchod/' . $c['slug']);
    foreach (rows('SELECT slug FROM products WHERE active=1') as $p) $urls[] = product_url($p);
    foreach (rows('SELECT l.*, a.no AS auction_no FROM lots l JOIN auctions a ON a.id=l.auction_id WHERE a.published=1') as $l) $urls[] = lot_url($l);
    foreach (array_keys(require __DIR__ . '/app/pages.php') as $s) $urls[] = url('stranka/' . $s);
    echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    foreach ($urls as $x) echo '<url><loc>' . e($h . $x) . '</loc></url>';
    echo '</urlset>'; exit;
}
not_found();
