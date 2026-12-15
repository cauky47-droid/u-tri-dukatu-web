<?php
require __DIR__ . '/config.php';
date_default_timezone_set('UTC');
function installed() { return defined('DB_DSN') && DB_DSN !== ''; }

function now_iso($ts = null) { return gmdate('Y-m-d\TH:i:s\Z', $ts === null ? time() : $ts); }
function step_for($n) { return $n < 5000 ? 200 : ($n < 20000 ? 500 : ($n < 50000 ? 1000 : ($n < 100000 ? 2000 : 5000))); }

function db() {
  static $pdo = null;
  if ($pdo) return $pdo;
  $sqlite = strpos(DB_DSN, 'sqlite:') === 0;
  if ($sqlite && !is_dir(__DIR__ . '/../data')) @mkdir(__DIR__ . '/../data', 0775, true);
  $pdo = new PDO(DB_DSN, DB_USER, DB_PASS, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  if (!$sqlite) $pdo->exec('SET NAMES utf8mb4');
  $ai = $sqlite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'INT AUTO_INCREMENT PRIMARY KEY';
  $t = $sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
  $q = [
    "CREATE TABLE IF NOT EXISTS products(id $ai, slug VARCHAR(190) UNIQUE, name VARCHAR(255), category VARCHAR(40), image VARCHAR(100), yr VARCHAR(60), mint VARCHAR(120), weight_g DOUBLE, fineness VARCHAR(40), metal VARCHAR(20), description TEXT, grade VARCHAR(60), stock INT, price_czk INT, specs TEXT)$t",
    "CREATE TABLE IF NOT EXISTS lots(id $ai, lot_no VARCHAR(40) UNIQUE, title VARCHAR(255), subtitle VARCHAR(255), category VARCHAR(40), image VARCHAR(100), metal VARCHAR(20), yr VARCHAR(60), grade VARCHAR(60), weight_g DOUBLE, est_low INT, est_high INT, start_czk INT, ends_at VARCHAR(30))$t",
    "CREATE TABLE IF NOT EXISTS bids(id $ai, lot_no VARCHAR(40), bidder VARCHAR(60), amount INT, created_at VARCHAR(30), user_id INT NULL)$t",
    "CREATE TABLE IF NOT EXISTS users(id $ai, login VARCHAR(40) UNIQUE, pass_hash VARCHAR(255), alias VARCHAR(40), created_at VARCHAR(30))$t",
    "CREATE TABLE IF NOT EXISTS sessions(token VARCHAR(64) PRIMARY KEY, user_id INT, expires BIGINT)$t",
    "CREATE TABLE IF NOT EXISTS escrow(id VARCHAR(40) PRIMARY KEY, user_id INT, items TEXT, amount INT, shipping VARCHAR(20), created_at VARCHAR(30), instructions TEXT NULL)$t",
    "CREATE TABLE IF NOT EXISTS auctions(id VARCHAR(40) PRIMARY KEY, at_date VARCHAR(30), title VARCHAR(255), status VARCHAR(20))$t",
  ];
  foreach ($q as $s) $pdo->exec($s);
  if ((int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn() === 0) seed($pdo);
  return $pdo;
}

function seed($pdo) {
  $d = json_decode(file_get_contents(__DIR__ . '/seed.json'), true);
  $p = $pdo->prepare('INSERT INTO products(slug,name,category,image,yr,mint,weight_g,fineness,metal,description,grade,stock,price_czk,specs) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  foreach ($d['products'] as $r) $p->execute([$r['slug'], $r['name'], $r['category'], $r['image'], $r['year'], $r['mint'], $r['weightG'], $r['fineness'], $r['metal'], $r['description'], $r['grade'], $r['stock'], $r['price'], $r['specs']]);
  $l = $pdo->prepare('INSERT INTO lots(lot_no,title,subtitle,category,image,metal,yr,grade,weight_g,est_low,est_high,start_czk,ends_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)');
  $b = $pdo->prepare('INSERT INTO bids(lot_no,bidder,amount,created_at) VALUES(?,?,?,?)');
  $names = ['Sběratel 7F3A21', 'Sběratel C09B5E', 'Sběratel 41D8A7', 'Sběratel 9E2C64'];
  foreach ($d['lots'] as $r) {
    $end = time() + (int)round($r['hours'] * 3600);
    $l->execute([$r['no'], $r['title'], $r['subtitle'], $r['category'], $r['image'], $r['metal'], $r['year'], $r['grade'], $r['weightG'], $r['lo'], $r['hi'], $r['start'], now_iso($end)]);
    $n = count($r['bids']);
    foreach ($r['bids'] as $i => $amt) $b->execute([$r['no'], $names[$i % 4], $amt, now_iso(min($end, time()) - ($n - $i) * 5400)]);
  }
  $a = $pdo->prepare('INSERT INTO auctions(id,at_date,title,status) VALUES(?,?,?,?)');
  foreach ($d['auctions'] as $r) $a->execute([$r['id'], now_iso(time() + $r['days'] * 86400), $r['title'], $r['status']]);
}

function product_json($r) {
  $sd = rtrim(explode('. ', $r['description'])[0], '.') . '.';
  return ['id' => (int)$r['id'], 'slug' => $r['slug'], 'name' => $r['name'], 'category' => $r['category'], 'image' => $r['image'],
    'year' => $r['yr'], 'mint' => $r['mint'], 'weightG' => (float)$r['weight_g'], 'fineness' => $r['fineness'], 'metal' => $r['metal'],
    'description' => $r['description'], 'shortDesc' => $sd, 'grade' => $r['grade'], 'stock' => (int)$r['stock'], 'badge' => null, 'mintage' => null,
    'priceCzk' => (int)$r['price_czk'], 'buybackCzk' => 0, 'priceEur' => 0, 'spotPremiumPct' => null, 'specs' => $r['specs']];
}

function lot_json($r, $history = false) {
  $pdo = db();
  $s = $pdo->prepare('SELECT COUNT(*) AS c, MAX(amount) AS m FROM bids WHERE lot_no=?');
  $s->execute([$r['lot_no']]);
  $x = $s->fetch();
  $o = ['lotNo' => $r['lot_no'], 'title' => $r['title'], 'subtitle' => $r['subtitle'], 'category' => $r['category'], 'image' => $r['image'],
    'metal' => $r['metal'], 'year' => $r['yr'], 'grade' => $r['grade'], 'weightG' => (float)$r['weight_g'],
    'estimateLowCzk' => (int)$r['est_low'], 'estimateHighCzk' => (int)$r['est_high'], 'endsAt' => $r['ends_at'],
    'currentBidCzk' => $x['m'] !== null ? (int)$x['m'] : (int)$r['start_czk'], 'bidCount' => (int)$x['c']];
  if ($history) {
    $h = $pdo->prepare('SELECT id,bidder,amount,created_at FROM bids WHERE lot_no=? ORDER BY id DESC');
    $h->execute([$r['lot_no']]);
    $o['history'] = array_map(function ($b) { return ['id' => (int)$b['id'], 'bidder' => $b['bidder'], 'amountCzk' => (int)$b['amount'], 'createdAt' => $b['created_at']]; }, $h->fetchAll());
  }
  return $o;
}
