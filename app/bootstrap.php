<?php
declare(strict_types=1);

// Konfigurace DB vzniká v install.php (api/config.php). Pro lokální vývoj lze přepsat proměnnou UTD_CONFIG.
$cfg = getenv('UTD_CONFIG') ?: __DIR__ . '/../api/config.php';
if (is_file($cfg)) require_once $cfg;
date_default_timezone_set('Europe/Prague');
mb_internal_encoding('UTF-8');

define('APP_ROOT', dirname(__DIR__));
define('SCHEMA_VERSION', 29);

function installed(): bool { return defined('DB_DSN') && DB_DSN !== ''; }

/* ---------- Helpery ---------- */
function e($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function czk($n, bool $suffix = true): string { return number_format((float)$n, 0, ',', "\u{00A0}") . ($suffix ? "\u{00A0}Kč" : ''); }
function grams($g): string { $g = (float)$g; return $g <= 0 ? '' : rtrim(rtrim(number_format($g, 3, ',', ''), '0'), ',') . "\u{00A0}g"; }
function slugify(string $s): string {
  $t = function_exists('transliterator_transliterate') ? transliterator_transliterate('Any-Latin; Latin-ASCII; Lower()', $s) : (@iconv('UTF-8', 'ASCII//TRANSLIT', $s) ?: $s);
  $t = strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '-', $t), '-'));
  return $t !== '' ? substr($t, 0, 80) : 'polozka';
}
function base_path(): string {
  static $b = null;
  if ($b === null) { $b = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/'); if (substr($b, -6) === '/admin') $b = substr($b, 0, -6); }
  return $b;
}
function url(string $path = ''): string { return base_path() . '/' . ltrim($path, '/'); }
function asset(string $path): string { $f = APP_ROOT . '/' . $path; return url($path) . (is_file($f) ? '?v=' . filemtime($f) : ''); }
function img_url(?string $base, int $size = 480): string { return $base ? asset("images/p/$base-$size.webp") : url('brand/u-tri-dukatu-emblem.svg'); }
/* Veřejná adresa webu a sdílecích stránek (GitHub Pages, viz _zdroje/nastroje/sdileci_stranky.php) */
if (!defined('SITE_URL')) define('SITE_URL', 'http://ads-site.byethost7.com');
if (!defined('SHARE_BASE')) define('SHARE_BASE', 'https://cauky47-droid.github.io/u-tri-dukatu-web');
function og_url(?string $base): string { $f = "images/og/$base.jpg"; return asset($base && is_file(APP_ROOT . '/' . $f) ? $f : 'brand/og-default.jpg'); }
function redirect(string $path, int $code = 303): void { header('Location: ' . (preg_match('~^https?://~', $path) ? $path : url($path)), true, $code); exit; }
function now_ts(): int { return time(); }
function dt(string $s, string $fmt = 'j. n. Y H:i'): string { return $s ? date($fmt, strtotime($s)) : ''; }
function db_now(?int $ts = null): string { return date('Y-m-d H:i:s', $ts ?? time()); }
function plural(int $n, string $one, string $few, string $many): string { return $n === 1 ? $one : ($n >= 2 && $n <= 4 ? $few : $many); }
function is_post(): bool { return ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST'; }
function post(string $k, $def = ''): string { return trim((string)($_POST[$k] ?? $def)); }
function json_out($d, int $code = 200): void { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }

/* ---------- Session, CSRF, flash ---------- */
function start_session(string $name = 'utd'): void {
  if (session_status() === PHP_SESSION_ACTIVE) return;
  $https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
  session_name($name);
  session_set_cookie_params(['lifetime' => 0, 'path' => base_path() . '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => $https]);
  session_start();
  if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
}
function csrf_token(): string { return $_SESSION['csrf'] ?? ''; }
function csrf_field(): string { return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">'; }
function csrf_check(): void {
  $t = $_POST['csrf'] ?? ($_SERVER['HTTP_X_CSRF'] ?? '');
  if (!is_string($t) || !hash_equals(csrf_token(), $t)) { http_response_code(419); exit('Platnost formuláře vypršela. Načtěte stránku znovu.'); }
}
function flash(string $msg, string $type = 'ok'): void { $_SESSION['flash'][] = [$type, $msg]; }
function flashes(): array { $f = $_SESSION['flash'] ?? []; unset($_SESSION['flash']); return $f; }

/* ---------- Databáze ---------- */
function is_sqlite(): bool { return strpos(DB_DSN, 'sqlite:') === 0; }
function db(): PDO {
  static $pdo = null;
  if ($pdo) return $pdo;
  if (is_sqlite() && !is_dir(APP_ROOT . '/data')) @mkdir(APP_ROOT . '/data', 0775, true);
  $pdo = new PDO(DB_DSN, DB_USER, DB_PASS, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]);
  if (is_sqlite()) { $pdo->exec('PRAGMA foreign_keys=ON'); $pdo->exec('PRAGMA busy_timeout=5000'); }
  else $pdo->exec("SET NAMES utf8mb4, time_zone='" . date('P') . "'");
  require_once __DIR__ . '/schema.php';
  migrate($pdo);
  return $pdo;
}
function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function row(string $sql, array $p = []): ?array { $r = q($sql, $p)->fetch(); return $r ?: null; }
function rows(string $sql, array $p = []): array { return q($sql, $p)->fetchAll(); }
function val(string $sql, array $p = []) { return q($sql, $p)->fetchColumn(); }

/* ---------- Nastavení ---------- */
function settings(bool $reload = false): array {
  static $s = null;
  if ($s === null || $reload) { $s = default_settings(); foreach (rows('SELECT k, v FROM settings') as $r) $s[$r['k']] = $r['v']; }
  return $s;
}
function setting(string $k, $def = '') { $s = settings(); return $s[$k] ?? $def; }
function set_setting(string $k, string $v): void {
  q('DELETE FROM settings WHERE k=?', [$k]); q('INSERT INTO settings(k, v) VALUES(?, ?)', [$k, $v]); settings(true);
}
function default_settings(): array {
  return [
    'shop_name' => 'U Tří dukátů',
    'company' => 'NoCo, s.r.o.', 'ico' => '28130405', 'dic' => '',
    'address' => 'Masarykovo náměstí 106, 377 01 Jindřichův Hradec',
    'email' => 'info@utridukatu.cz', 'phone' => '',
    'hours' => 'Kamenná prodejna je kvůli rekonstrukci dočasně uzavřena · objednávky online nonstop',
    'bank_account' => '', 'iban' => '',
    'free_shipping_from' => '20000', 'premium_pct' => '15', 'payment_days' => '7',
    'packeta_api_key' => '',
    'escrow_name' => 'NoCo, s.r.o.', 'escrow_ico' => '28130405', 'escrow_account' => '', 'escrow_iban' => '', 'escrow_days' => '5',
    'gold_czk_g' => '2793', 'sale_pct' => '5', 'xmas_by' => '20. 12.',
    'notify_email' => 'Naseveci@proton.me', 'smtp_host' => '', 'smtp_port' => '465', 'smtp_user' => '', 'smtp_pass' => '',
    'shipping' => json_encode([
      ['code' => 'zasilkovna', 'name' => 'Zásilkovna – výdejní místo', 'desc' => 'Doručení na vybrané výdejní místo do 2 pracovních dnů. Pojištěno do 100 000 Kč.', 'price' => 89, 'max' => 100000, 'pickup' => 1, 'free' => 1],
      ['code' => 'ppl', 'name' => 'PPL – na adresu', 'desc' => 'Doručení kurýrem následující pracovní den. Pojištěno do 100 000 Kč.', 'price' => 149, 'max' => 100000, 'pickup' => 0, 'free' => 1],
      ['code' => 'cenne', 'name' => 'Česká pošta – Cenný balík', 'desc' => 'Pojištěno na plnou hodnotu zásilky, doručení do vlastních rukou.', 'price' => 290, 'max' => 0, 'pickup' => 0, 'free' => 0],
    ], JSON_UNESCAPED_UNICODE),
    'payment' => json_encode([
      ['code' => 'prevod', 'name' => 'Bankovní převod', 'desc' => 'Po dokončení objednávky zobrazíme QR platbu. Zboží odesíláme po připsání platby.', 'price' => 0, 'max' => 0, 'only' => ''],
      ['code' => 'dobirka', 'name' => 'Dobírka', 'desc' => 'Platba hotově nebo kartou při převzetí.', 'price' => 49, 'max' => 50000, 'only' => 'zasilkovna,ppl'],
      ['code' => 'uschova', 'name' => 'Úschova kupní ceny (escrow)', 'desc' => 'Peníze leží na odděleném účtu úschovy a prodávajícímu se uvolní až po převzetí zásilky.', 'price' => 0, 'max' => 0, 'only' => 'zasilkovna,ppl,cenne', 'lots' => 1],
    ], JSON_UNESCAPED_UNICODE),
  ];
}
function shipping_methods(): array { return json_decode((string)setting('shipping'), true) ?: []; }
function payment_methods(): array { return json_decode((string)setting('payment'), true) ?: []; }

/* ---------- Uživatel ---------- */
function current_user(): ?array {
  static $u = false;
  if ($u === false) { $u = !empty($_SESSION['uid']) ? row('SELECT * FROM users WHERE id=?', [$_SESSION['uid']]) : null; }
  return $u;
}
function login_user(array $u): void { session_regenerate_id(true); $_SESSION['uid'] = (int)$u['id']; }
function require_login(): array {
  $u = current_user();
  if (!$u) { flash('Pro pokračování se prosím přihlaste.', 'info'); redirect('prihlaseni?next=' . rawurlencode($_SERVER['REQUEST_URI'] ?? '')); }
  return $u;
}
function profile_complete(?array $u): bool {
  if (!$u) return false;
  foreach (['name', 'phone', 'street', 'city', 'zip'] as $k) if (trim((string)($u[$k] ?? '')) === '') return false;
  return true;
}
function safe_next(string $n, string $def = 'ucet'): string {
  return ($n !== '' && $n[0] === '/' && substr($n, 0, 2) !== '//') ? $n : url($def);
}

/* ---------- Pošta (na free hostingu může být mail() vypnutý – vše se loguje) ---------- */
/**
 * Odeslání přes externí SMTP (Seznam, Gmail, Forpsi…) – na hostingu bez funkce mail().
 * Port 465 = SSL, 587 = STARTTLS. Vrací true, nebo text chyby.
 */
function smtp_send(string $to, string $subject, string $text) {
  $host = setting('smtp_host'); $port = (int)(setting('smtp_port') ?: 465); $user = setting('smtp_user'); $pass = setting('smtp_pass');
  $from = $user ?: setting('email');
  $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
  $fp = @stream_socket_client(($port === 465 ? 'ssl://' : 'tcp://') . $host . ':' . $port, $errno, $errstr, 20, STREAM_CLIENT_CONNECT, $ctx);
  if (!$fp) return "Spojení se SMTP serverem selhalo: $errstr ($errno)";
  stream_set_timeout($fp, 20);
  $read = function () use ($fp) { $r = ''; while (($l = fgets($fp, 515)) !== false) { $r .= $l; if (isset($l[3]) && $l[3] === ' ') break; } return $r; };
  $cmd = function (string $c, array $ok) use ($fp, $read) { if ($c !== '') fwrite($fp, $c . "\r\n"); $r = $read(); if (!in_array((int)substr($r, 0, 3), $ok, true)) throw new RuntimeException(trim($r) ?: 'bez odpovědi'); return $r; };
  try {
    $cmd('', [220]);
    $ehlo = 'EHLO ' . preg_replace('/[^a-z0-9.-]/i', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
    $cmd($ehlo, [250]);
    if ($port !== 465) {
      $cmd('STARTTLS', [220]);
      if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) throw new RuntimeException('STARTTLS selhalo');
      $cmd($ehlo, [250]);
    }
    if ($user !== '') { $cmd('AUTH LOGIN', [334]); $cmd(base64_encode($user), [334]); $cmd(base64_encode($pass), [235]); }
    $cmd("MAIL FROM:<$from>", [250]);
    $cmd("RCPT TO:<$to>", [250, 251]);
    $cmd('DATA', [354]);
    $name = '=?UTF-8?B?' . base64_encode(setting('shop_name')) . '?=';
    $body = preg_replace('/^\./m', '..', str_replace(["\r\n", "\r"], "\n", $text));
    $msg = "From: $name <$from>\r\nTo: <$to>\r\nSubject: =?UTF-8?B?" . base64_encode($subject) . "?=\r\nDate: " . date('r') . "\r\nMIME-Version: 1.0\r\n"
      . "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($body)) . "\r\n.";
    $cmd($msg, [250]);
    @fwrite($fp, "QUIT\r\n"); fclose($fp);
    return true;
  } catch (Throwable $e) { @fclose($fp); return 'SMTP chyba: ' . $e->getMessage(); }
}

function send_mail(string $to, string $subject, string $text): bool {
  $from = setting('email');
  $h = "From: " . '=?UTF-8?B?' . base64_encode(setting('shop_name')) . "?= <$from>\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit";
  $ok = setting('smtp_host') !== '' ? smtp_send($to, $subject, $text) === true : @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $text, $h);
  @file_put_contents(APP_ROOT . '/data/mail.log', date('c') . " [" . ($ok ? 'sent' : 'FAILED') . "] $to | $subject\n$text\n-----\n", FILE_APPEND);
  return $ok;
}

require_once __DIR__ . '/schema.php';
require_once __DIR__ . '/shop.php';
require_once __DIR__ . '/auction.php';
require_once __DIR__ . '/ui.php';
