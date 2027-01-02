<?php
declare(strict_types=1);
/**
 * Zálohovací server peněženky Truhla.
 * Ukládá JEN šifru seedu (kterou otevře pouze heslo majitele) a veřejný klíč účtu (xpub).
 * Server ani správce se k seedu nedostanou – univerzální dešifrovací klíč tu není.
 */
$cfg = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : require __DIR__ . '/config.example.php';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $cfg['origins'], true)) {
  header("Access-Control-Allow-Origin: $origin");
  header('Vary: Origin');
  header('Access-Control-Allow-Headers: content-type');
  header('Access-Control-Allow-Methods: POST, OPTIONS');
}
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

function out(array $d, int $code = 200): never { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_SLASHES); exit; }
function fail(string $msg, int $code = 400): never { out(['ok' => false, 'error' => $msg], $code); }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail('Jen POST.', 405);
$raw = file_get_contents('php://input') ?: '';
if (strlen($raw) > 16384) fail('Požadavek je příliš velký.', 413);
$in = json_decode($raw, true);
if (!is_array($in)) fail('Neplatný JSON.');

$db = new PDO('sqlite:' . $cfg['db'], null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$db->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000');
$db->exec('CREATE TABLE IF NOT EXISTS wallets (
  id TEXT PRIMARY KEY, token_hash TEXT NOT NULL, xpub TEXT NOT NULL, label TEXT NOT NULL DEFAULT "",
  vault TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL)');
$db->exec('CREATE TABLE IF NOT EXISTS hits (ip TEXT, ts INTEGER)');

// Jednoduché omezení četnosti na IP.
$ip = (string)($_SERVER['REMOTE_ADDR'] ?? '?');
$now = time();
$db->prepare('DELETE FROM hits WHERE ts < ?')->execute([$now - 60]);
$c = $db->prepare('SELECT COUNT(*) FROM hits WHERE ip = ?'); $c->execute([$ip]);
if ((int)$c->fetchColumn() >= (int)$cfg['rate_per_min']) fail('Příliš mnoho požadavků, zkuste to za chvíli.', 429);
$db->prepare('INSERT INTO hits (ip, ts) VALUES (?, ?)')->execute([$ip, $now]);

$action = (string)($in['action'] ?? '');
$hex = fn($v, $n) => is_string($v) && preg_match("/^[0-9a-f]{{$n}}$/", $v);
$xpubRe = '/^(xpub|tpub|ypub|zpub|vpub|upub)[1-9A-HJ-NP-Za-km-z]{100,120}$/';

switch ($action) {
  case 'put': {
    $id = $in['id'] ?? ''; $token = $in['token'] ?? ''; $xpub = $in['xpub'] ?? ''; $vault = $in['vault'] ?? null;
    if (!$hex($id, 32)) fail('Neplatné id.');
    if (!is_string($token) || strlen($token) < 32 || strlen($token) > 128) fail('Neplatný token.');
    if (!is_string($xpub) || !preg_match($xpubRe, $xpub)) fail('Neplatný xpub.');
    $vj = json_encode($vault, JSON_UNESCAPED_SLASHES);
    if (!is_array($vault) || ($vault['v'] ?? 0) !== 1 || !is_string($vault['ct'] ?? null) || strlen($vj) > (int)$cfg['max_vault']) fail('Neplatná data zálohy.');
    $label = mb_substr((string)($in['label'] ?? ''), 0, 80);
    $th = hash('sha256', $token);
    $row = $db->prepare('SELECT token_hash, created FROM wallets WHERE id = ?'); $row->execute([$id]); $ex = $row->fetch();
    if ($ex && !hash_equals($ex['token_hash'], $th)) fail('K této záloze nemáte přístup.', 403);
    $created = $ex ? (int)$ex['created'] : $now;
    $db->prepare('REPLACE INTO wallets (id, token_hash, xpub, label, vault, created, updated) VALUES (?,?,?,?,?,?,?)')
       ->execute([$id, $th, $xpub, $label, $vj, $created, $now]);
    out(['ok' => true, 'data' => ['updatedAt' => $now]]);
  }
  case 'get': {
    $id = $in['id'] ?? ''; $token = $in['token'] ?? '';
    if (!$hex($id, 32) || !is_string($token)) fail('Neplatné přihlašovací údaje.');
    $row = $db->prepare('SELECT token_hash, xpub, label, vault, updated FROM wallets WHERE id = ?'); $row->execute([$id]); $r = $row->fetch();
    if (!$r || !hash_equals($r['token_hash'], hash('sha256', $token))) fail('Záloha nenalezena nebo nesprávný token.', 404);
    out(['ok' => true, 'data' => ['xpub' => $r['xpub'], 'label' => $r['label'], 'vault' => json_decode($r['vault'], true), 'updatedAt' => (int)$r['updated']]]);
  }
  case 'remove': {
    $id = $in['id'] ?? ''; $token = $in['token'] ?? '';
    if (!$hex($id, 32) || !is_string($token)) fail('Neplatné přihlašovací údaje.');
    $row = $db->prepare('SELECT token_hash FROM wallets WHERE id = ?'); $row->execute([$id]); $r = $row->fetch();
    if (!$r || !hash_equals($r['token_hash'], hash('sha256', $token))) fail('Záloha nenalezena nebo nesprávný token.', 404);
    $db->prepare('DELETE FROM wallets WHERE id = ?')->execute([$id]);
    out(['ok' => true, 'data' => ['removed' => true]]);
  }
  case 'adminList': {
    $admin = (string)($in['admin'] ?? '');
    if (empty($cfg['admin_hash']) || !hash_equals($cfg['admin_hash'], hash('sha256', $admin))) { usleep(300000); fail('Nesprávný správcovský token.', 403); }
    // Záměrně bez sloupce vault: správce vidí jen to, co stačí na watch-only (xpub), ne šifru seedu.
    $rows = $db->query('SELECT id, label, xpub, created, updated FROM wallets ORDER BY updated DESC')->fetchAll();
    out(['ok' => true, 'data' => array_map(fn($r) => [
      'id' => $r['id'], 'label' => $r['label'], 'xpub' => $r['xpub'],
      'createdAt' => (int)$r['created'], 'backupUpdated' => (int)$r['updated'],
    ], $rows)]);
  }
  default: fail('Neznámá akce.');
}
