<?php
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function out($d, $c = 200) { http_response_code($c); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fail($c, $m) { out(['message' => $m], $c); }

function session_user($tok) {
  if (!is_string($tok) || $tok === '') return null;
  $s = db()->prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?');
  $s->execute([$tok, time() * 1000]);
  return $s->fetch() ?: null;
}
function new_session($u) {
  $tok = bin2hex(random_bytes(24));
  $exp = (time() + 7 * 86400) * 1000;
  db()->prepare('INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)')->execute([$tok, $u['id'], $exp]);
  return ['token' => $tok, 'login' => $u['login'], 'alias' => $u['alias'], 'expires' => $exp];
}
function need_user($b) { $u = session_user($b['token'] ?? null); if (!$u) fail(401, 'Přihlaste se prosím.'); return $u; }

try {
  if (!installed()) fail(503, 'Web ještě není nainstalován. Otevřete install.php.');
  $pdo = db();
  $body = json_decode(file_get_contents('php://input'), true);
  if (!is_array($body)) $body = [];
  $p = explode('/', trim($_GET['r'] ?? '', '/'));
  $m = $_SERVER['REQUEST_METHOD'];
  $a = $p[0] ?? ''; $b = $p[1] ?? ''; $c = $p[2] ?? '';

  if ($m === 'GET' && $a === 'products') {
    if ($b === '') out(array_map('product_json', $pdo->query('SELECT * FROM products ORDER BY id')->fetchAll()));
    $s = $pdo->prepare('SELECT * FROM products WHERE slug=?'); $s->execute([$b]);
    $r = $s->fetch(); if (!$r) fail(404, 'Položka nenalezena.');
    out(product_json($r));
  }
  if ($m === 'GET' && $a === 'lots') {
    if ($b === '') out(array_map('lot_json', $pdo->query('SELECT * FROM lots ORDER BY lot_no')->fetchAll()));
    $s = $pdo->prepare('SELECT * FROM lots WHERE lot_no=?'); $s->execute([$b]);
    $r = $s->fetch(); if (!$r) fail(404, 'Položka nenalezena.');
    out(lot_json($r, true));
  }
  if ($m === 'GET' && $a === 'auctions') {
    out(array_map(function ($r) { return ['id' => $r['id'], 'date' => $r['at_date'], 'title' => $r['title'], 'status' => $r['status']]; },
      $pdo->query('SELECT * FROM auctions ORDER BY at_date')->fetchAll()));
  }

  if ($m === 'POST' && $a === 'lots' && $c === 'bids') {
    $s = $pdo->prepare('SELECT * FROM lots WHERE lot_no=?'); $s->execute([$b]);
    $lot = $s->fetch(); if (!$lot) fail(404, 'Položka nenalezena.');
    if (strtotime($lot['ends_at']) <= time()) fail(409, 'Čas pro přihazování vypršel.');
    $amount = $body['amountCzk'] ?? null;
    if (!is_int($amount)) fail(400, 'Zadejte částku v celých korunách.');
    $u = session_user($body['token'] ?? null);
    $name = $u ? $u['alias'] : trim(mb_substr(preg_replace('/[^\p{L}\p{N} ._-]/u', '', (string)($body['bidder'] ?? '')), 0, 40));
    if ($name === '') $name = 'Sběratel';
    $pdo->beginTransaction();
    $cur = lot_json($lot)['currentBidCzk'];
    if (isset($body['expectedCurrentBidCzk']) && (int)$body['expectedCurrentBidCzk'] !== $cur) { $pdo->rollBack(); fail(409, 'Aktuální příhoz se mezitím změnil. Zkontrolujte novou cenu a odešlete příhoz znovu.'); }
    $min = $cur + step_for($cur);
    if ($amount < $min || $amount > 1000000000) { $pdo->rollBack(); fail(400, 'Minimální příhoz je ' . number_format($min, 0, ',', ' ') . ' Kč.'); }
    $pdo->prepare('INSERT INTO bids(lot_no,bidder,amount,created_at,user_id) VALUES(?,?,?,?,?)')->execute([$lot['lot_no'], $name, $amount, now_iso(), $u ? $u['id'] : null]);
    $pdo->commit();
    out(lot_json($lot, true));
  }

  if ($m === 'POST' && $a === 'account') {
    if ($b === 'register' || $b === 'login') {
      $login = trim((string)($body['login'] ?? '')); $pw = (string)($body['password'] ?? '');
      if ($b === 'register') {
        if (mb_strlen($login) < 3 || mb_strlen($login) > 32 || !preg_match('/^[\p{L}\p{N}._-]+$/u', $login)) fail(400, 'Uživatelské jméno musí mít 3 až 32 znaků (písmena, číslice, tečka, pomlčka, podtržítko).');
        if (strlen($pw) < 12 || strlen($pw) > 128) fail(400, 'Heslo musí mít 12 až 128 znaků.');
        $s = $pdo->prepare('SELECT id FROM users WHERE LOWER(login)=LOWER(?)'); $s->execute([$login]);
        if ($s->fetch()) fail(409, 'Toto uživatelské jméno už existuje.');
        $alias = 'Sběratel ' . strtoupper(bin2hex(random_bytes(3)));
        $pdo->prepare('INSERT INTO users(login,pass_hash,alias,created_at) VALUES(?,?,?,?)')->execute([$login, password_hash($pw, PASSWORD_DEFAULT), $alias, now_iso()]);
        $id = $pdo->lastInsertId();
        out(new_session(['id' => $id, 'login' => $login, 'alias' => $alias]), 201);
      }
      $s = $pdo->prepare('SELECT * FROM users WHERE LOWER(login)=LOWER(?)'); $s->execute([$login]);
      $u = $s->fetch();
      if (!$u || !password_verify($pw, $u['pass_hash'])) fail(401, 'Nesprávné uživatelské jméno nebo heslo.');
      out(new_session($u));
    }
    if ($b === 'logout') { $pdo->prepare('DELETE FROM sessions WHERE token=?')->execute([(string)($body['token'] ?? '')]); out(['ok' => true]); }
    if ($b === 'bids') {
      $u = need_user($body);
      $s = $pdo->prepare('SELECT b.id, b.lot_no, l.title, b.amount FROM bids b JOIN lots l ON l.lot_no=b.lot_no WHERE b.user_id=? ORDER BY b.id DESC');
      $s->execute([$u['id']]);
      out(array_map(function ($r) { return ['id' => (int)$r['id'], 'lotNo' => $r['lot_no'], 'title' => $r['title'], 'amount' => (int)$r['amount']]; }, $s->fetchAll()));
    }
  }

  if ($m === 'POST' && $a === 'escrow') {
    $u = need_user($body);
    if ($b === 'request') {
      $fees = ['kuryr' => 149, 'pojistene' => 390, 'osobne' => 0];
      $ship = (string)($body['shipping'] ?? '');
      $items = $body['items'] ?? [];
      if (!isset($fees[$ship]) || !is_array($items) || !$items || count($items) > 50) fail(400, 'Neplatná žádost o úschovu.');
      $total = 0; $lines = [];
      foreach ($items as $it) {
        $qty = $it['qty'] ?? 0; $id = $it['id'] ?? 0;
        if (!is_int($qty) || !is_int($id) || $qty < 1 || $qty > 100) fail(400, 'Neplatné množství.');
        $s = $pdo->prepare('SELECT * FROM products WHERE id=?'); $s->execute([$id]);
        $r = $s->fetch();
        if (!$r) fail(404, 'Položka už v nabídce není.');
        if ((int)$r['stock'] < $qty) fail(409, 'Položka „' . $r['name'] . '“ není skladem v požadovaném množství.');
        $total += $qty * (int)$r['price_czk'];
        $lines[] = ['id' => (int)$r['id'], 'slug' => $r['slug'], 'name' => $r['name'], 'qty' => $qty, 'priceCzk' => (int)$r['price_czk'], 'image' => $r['image'], 'year' => $r['yr'], 'metal' => $r['metal'], 'weightG' => (float)$r['weight_g'], 'grade' => $r['grade']];
      }
      if ($ship === 'kuryr' && $total > 100000 || $ship === 'pojistene' && $total <= 100000) fail(400, 'Zvolený způsob dopravy neodpovídá hodnotě zásilky.');
      $id = 'UTD-' . strtoupper(bin2hex(random_bytes(6)));
      $pdo->prepare('INSERT INTO escrow(id,user_id,items,amount,shipping,created_at) VALUES(?,?,?,?,?,?)')->execute([$id, $u['id'], json_encode($lines, JSON_UNESCAPED_UNICODE), $total + $fees[$ship], $ship, now_iso()]);
      out(['id' => $id], 201);
    }
    if ($b === 'mine') {
      $s = $pdo->prepare('SELECT * FROM escrow WHERE user_id=? ORDER BY created_at DESC'); $s->execute([$u['id']]);
      out(array_map(function ($r) {
        return ['id' => $r['id'], 'items' => json_decode($r['items'], true), 'amount' => (int)$r['amount'], 'shipping' => $r['shipping'], 'createdAt' => $r['created_at'],
          'instructions' => $r['instructions'] ? json_decode($r['instructions'], true) : null];
      }, $s->fetchAll()));
    }
  }
  fail(404, 'Neznámá adresa API.');
} catch (Throwable $e) {
  if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
  fail(500, 'Chyba serveru. Zkuste to prosím znovu.');
}
