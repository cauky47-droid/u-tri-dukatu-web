<?php
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function out($d, $c = 200) { http_response_code($c); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function fail($c, $m) { out(['message' => $m], $c); }
try {
  if (!installed()) fail(503, 'Web ještě není nainstalován.');
  if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'Nepovolená metoda.');
  $pdo = db();
  $sqlite = strpos(DB_DSN, 'sqlite:') === 0;
  $t = $sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
  $pdo->exec("CREATE TABLE IF NOT EXISTS profiles(user_id INT PRIMARY KEY, full_name VARCHAR(120), street VARCHAR(160), city VARCHAR(100), zip VARCHAR(12), phone VARCHAR(40), email VARCHAR(160), updated_at VARCHAR(30))$t");
  $body = json_decode(file_get_contents('php://input'), true);
  if (!is_array($body)) $body = [];
  $tok = (string)($body['token'] ?? '');
  $s = $pdo->prepare('SELECT u.id, u.alias FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?');
  $s->execute([$tok, time() * 1000]);
  $u = $s->fetch();
  if (!$u) fail(401, 'Přihlaste se prosím.');
  $a = $_GET['a'] ?? '';
  if ($a === 'get') {
    $s = $pdo->prepare('SELECT full_name AS fullName, street, city, zip, phone, email FROM profiles WHERE user_id=?');
    $s->execute([$u['id']]);
    $r = $s->fetch();
    out(($r ? $r + ['complete' => true] : ['complete' => false]) + ['alias' => $u['alias']]);
  }
  if ($a === 'save') {
    $f = [];
    foreach (['fullName' => 120, 'street' => 160, 'city' => 100, 'zip' => 12, 'phone' => 40, 'email' => 160] as $k => $max) {
      $v = trim((string)($body[$k] ?? ''));
      if ($v === '' || mb_strlen($v) > $max) fail(400, 'Vyplňte prosím všechna pole.');
      $f[$k] = $v;
    }
    if (!filter_var($f['email'], FILTER_VALIDATE_EMAIL)) fail(400, 'Zadejte platný e-mail.');
    if (!preg_match('/^[0-9 +()-]{9,20}$/', $f['phone'])) fail(400, 'Zadejte platné telefonní číslo.');
    $alias = trim((string)($body['alias'] ?? ''));
    $alias = preg_replace('/\s+/u', ' ', $alias);
    if ($alias !== '' && $alias !== $u['alias']) {
      if (mb_strlen($alias) < 3 || mb_strlen($alias) > 24 || !preg_match('/^[\p{L}\p{N} ._-]+$/u', $alias)) fail(400, 'Přezdívka musí mít 3 až 24 znaků (písmena, číslice, mezera, tečka, pomlčka, podtržítko).');
      if (preg_match('/^Sběratel [0-9A-F]{6}$/iu', $alias)) fail(400, 'Tuto přezdívku nelze použít, zvolte jinou.');
      $s = $pdo->prepare('SELECT id FROM users WHERE LOWER(alias)=LOWER(?) AND id<>?');
      $s->execute([$alias, $u['id']]);
      if ($s->fetch()) fail(409, 'Tato přezdívka je už obsazená.');
    }
    $pdo->beginTransaction();
    $pdo->prepare('DELETE FROM profiles WHERE user_id=?')->execute([$u['id']]);
    $pdo->prepare('INSERT INTO profiles(user_id,full_name,street,city,zip,phone,email,updated_at) VALUES(?,?,?,?,?,?,?,?)')
        ->execute([$u['id'], $f['fullName'], $f['street'], $f['city'], $f['zip'], $f['phone'], $f['email'], now_iso()]);
    if ($alias !== '' && $alias !== $u['alias']) $pdo->prepare('UPDATE users SET alias=? WHERE id=?')->execute([$alias, $u['id']]);
    $pdo->commit();
    out(['complete' => true, 'alias' => $alias !== '' ? $alias : $u['alias']]);
  }
  fail(404, 'Neznámá akce.');
} catch (Throwable $e) {
  if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
  fail(500, 'Chyba serveru. Zkuste to prosím znovu.');
}
