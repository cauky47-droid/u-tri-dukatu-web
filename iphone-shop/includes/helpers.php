<?php
// Kompatibilní s PHP 7.4+ (byethost nabízí různé verze)
date_default_timezone_set('Europe/Prague');

if (!function_exists('str_contains')) {
    function str_contains($h, $n) { return $n === '' || strpos($h, $n) !== false; }
}

function cfg($k, $d = null) {
    static $c = null;
    if ($c === null) {
        $c = require __DIR__ . '/../config.php';
        // config.local.php (není v gitu, vytváří ho deploy) přepisuje hodnoty, např. notify_email
        $local = __DIR__ . '/../config.local.php';
        if (is_file($local)) { $l = require $local; if (is_array($l)) $c = array_replace($c, $l); }
        // data/settings.json – údaje upravené v administraci (Nastavení obchodu)
        $js = __DIR__ . '/../data/settings.json';
        if (is_file($js)) { $j = json_decode((string)file_get_contents($js), true); if (is_array($j)) $c = array_replace_recursive($c, $j); }
    }
    return array_key_exists($k, $c) ? $c[$k] : $d;
}
// kam chodí upozornění na objednávky: e-mail z Nastavení (nebo secret NOTIFY_EMAIL), jinak e-mail obchodu, pokud není ukázkový
function notify_target() {
    foreach ([cfg('notify_email'), cfg('site_email')] as $m) {
        $m = trim((string)$m);
        if (filter_var($m, FILTER_VALIDATE_EMAIL) && !preg_match('~@example\.(com|cz|org)$~i', $m)) return $m;
    }
    return '';
}
function e($s) { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
// ---------- akce / sleva ----------
function sale_cfg() { $s = cfg('sale'); return is_array($s) ? $s : []; }
function sale_active() {
    $s = sale_cfg();
    if (empty($s['percent'])) return false;
    return empty($s['until']) || time() <= strtotime($s['until']);
}
// $cat = kategorie produktu; použité kusy mají vlastní slevu z původní ceny (config used_discount), platí i mimo akci
function sale_percent($cat = null) {
    if ($cat === 'used' && (int)cfg('used_discount', 0) > 0) return (int)cfg('used_discount');
    return sale_active() ? (int)sale_cfg()['percent'] : 0;
}
function has_discount($cat = null) { return sale_percent($cat) > 0; }
// zlevněná cena zaokrouhlená dolů na „hezkou“ částku (…90 Kč, u levných …9 Kč) – sleva je tak vždy aspoň uvedených X %
function sale_price($price, $cat = null) {
    $price = (int)$price; $pc = sale_percent($cat);
    if (!$pc || $price <= 0) return $price;
    $x = (int)floor($price * (100 - $pc) / 100);
    $nice = $x >= 1000 ? (int)(floor(($x + 10) / 100) * 100 - 10) : (int)(floor(($x + 1) / 10) * 10 - 1);
    return max(1, $nice <= $x ? $nice : $x);
}
// do řádku z DB doplní price_orig a price po slevě (u klíče $key)
function apply_sale($row, $key = 'price', $cat = null) {
    if (!isset($row[$key]) || $row[$key] === null) return $row;
    $row[$key . '_orig'] = (int)$row[$key];
    $row[$key] = sale_price($row[$key], $cat !== null ? $cat : ($row['category'] ?? null));
    return $row;
}
function apply_sale_all($rows, $key = 'price') { return array_map(function ($r) use ($key) { return apply_sale($r, $key); }, $rows); }
// cena s přeškrtnutou původní (escapované HTML)
function price_html($price, $orig = null, $from = false) {
    $h = ($from ? '<small>od</small> ' : '') . '<span class="now">' . e(money($price)) . '</span>';
    if ($orig !== null && (int)$orig > (int)$price) $h .= ' <s class="was"><span class="sr">původně </span>' . e(money($orig)) . '</s>';
    return $h;
}
function money($n) { return number_format((float)$n, 0, ',', "\u{00A0}") . "\u{00A0}" . cfg('currency', 'Kč'); }
function url($p = '') { return rtrim((string)cfg('base_url', ''), '/') . '/' . ltrim($p, '/'); }
function abs_url($p = '') {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    $b = rtrim((string)cfg('base_url', ''), '/');
    $path = ($b !== '' && strpos($p, $b . '/') === 0) ? $p : url($p); // už obsahuje base_url (např. z image_url)
    return ($https ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost') . $path;
}
function redirect($p) {
    header('Location: ' . (preg_match('~^https?://~', $p) ? $p : url($p)));
    exit;
}

function fail($code, $msg = 'Něco se pokazilo.') {
    http_response_code($code);
    echo '<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
       . '<title>Chyba ' . (int)$code . '</title><body style="font:16px/1.5 system-ui;max-width:32rem;margin:15vh auto;padding:0 1rem">'
       . '<h1 style="font-size:1.4rem">' . e($msg) . '</h1><p><a href="' . e(url('/')) . '">Zpět do obchodu</a></p></body></html>';
    exit;
}

function is_sqlite() { return cfg('db_driver', 'mysql') === 'sqlite'; }
function now() { return date('Y-m-d H:i:s'); }
function ago($seconds) { return date('Y-m-d H:i:s', time() - (int)$seconds); }
function for_update() { return is_sqlite() ? '' : ' FOR UPDATE'; }

function db() {
    static $pdo = null;
    if ($pdo) return $pdo;
    $opts = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC];
    try {
        if (is_sqlite()) {
            $file = cfg('db_file');
            $fresh = !is_file($file) || filesize($file) === 0;
            if (!is_dir(dirname($file))) @mkdir(dirname($file), 0755, true);
            $pdo = new PDO('sqlite:' . $file, null, null, $opts);
            $pdo->exec('PRAGMA foreign_keys = ON');
            $pdo->exec('PRAGMA busy_timeout = 5000');
            if ($fresh) {
                // první spuštění: schéma + ukázková data
                $pdo->beginTransaction();
                $pdo->exec(file_get_contents(__DIR__ . '/../install_sqlite.sql'));
                $pdo->commit();
            }
            // migrace existující databáze: v2 = ceny iPhonů podle nejlevnějších e-shopů (12/2026)
            if ((int)$pdo->query('PRAGMA user_version')->fetchColumn() < 2) {
                $pdo->beginTransaction();
                $ratio = ['iphone-17-pro-max' => 31990 / 37990, 'iphone-17-pro' => 27990 / 33990, 'iphone-air' => 21490 / 29990, 'iphone-17' => 19490 / 24990, 'iphone-16' => 16490 / 19990];
                $base = ['iphone-17-pro-max' => 37990, 'iphone-17-pro' => 33990, 'iphone-air' => 29990, 'iphone-17' => 24990, 'iphone-16' => 19990];
                $upd = $pdo->prepare('UPDATE variants SET price = ? WHERE id = ?');
                foreach ($pdo->query("SELECT v.id, v.price, p.slug, (SELECT MIN(price) FROM variants WHERE product_id = p.id) AS minp FROM variants v JOIN products p ON p.id = v.product_id")->fetchAll() as $v) {
                    // jen pokud ceny nikdo v adminu nezměnil (nejnižší cena = původní seed)
                    if (!isset($ratio[$v['slug']]) || (int)$v['minp'] !== $base[$v['slug']]) continue;
                    $upd->execute([(int)(round($v['price'] * $ratio[$v['slug']] / 100) * 100 - 10), $v['id']]);
                }
                $pdo->exec('PRAGMA user_version = 2');
                $pdo->commit();
            }
            // migrace v3: kategorie „Použité“ (bazar) + 15 použitých iPhonů z install_used.sql
            if ((int)$pdo->query('PRAGMA user_version')->fetchColumn() < 3) {
                $pdo->exec('PRAGMA foreign_keys = OFF');
                $pdo->beginTransaction();
                $tbl = (string)$pdo->query("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'products'")->fetchColumn();
                if (strpos($tbl, "'used'") === false) {
                    // SQLite neumí změnit CHECK – tabulka se přestaví se stejnými sloupci
                    $new = str_replace("CHECK (category IN ('phone','accessory'))", "CHECK (category IN ('phone','accessory','used'))", $tbl);
                    $new = preg_replace('~^CREATE TABLE\s+"?products"?~i', 'CREATE TABLE products_new', $new);
                    $pdo->exec($new);
                    $pdo->exec('INSERT INTO products_new SELECT * FROM products');
                    $pdo->exec('DROP TABLE products');
                    $pdo->exec('ALTER TABLE products_new RENAME TO products');
                    $pdo->exec('CREATE INDEX IF NOT EXISTS ix_active ON products (is_active, category, sort_order)');
                }
                if (!$pdo->query("SELECT COUNT(*) FROM products WHERE category = 'used'")->fetchColumn()) {
                    $pdo->exec(file_get_contents(__DIR__ . '/../install_used.sql'));
                }
                $pdo->exec('PRAGMA user_version = 3');
                $pdo->commit();
                $pdo->exec('PRAGMA foreign_keys = ON');
            }
            // migrace v4: přepracované texty a parametry použitých iPhonů
            if ((int)$pdo->query('PRAGMA user_version')->fetchColumn() < 4) {
                $pdo->beginTransaction();
                $pdo->exec(file_get_contents(__DIR__ . '/../update_used_v4.sql'));
                $pdo->exec('PRAGMA user_version = 4');
                $pdo->commit();
            }
            // migrace v5: ceny o 21 % pod Alza.cz + iPhone 18 Pro a 18 Pro Max
            if ((int)$pdo->query('PRAGMA user_version')->fetchColumn() < 5) {
                $pdo->beginTransaction();
                $pdo->exec(file_get_contents(__DIR__ . '/../update_v5.sql'));
                $pdo->exec('PRAGMA user_version = 5');
                $pdo->commit();
            }
            // migrace v6: iPhony skladem 2–4 ks u každé varianty
            if ((int)$pdo->query('PRAGMA user_version')->fetchColumn() < 6) {
                $pdo->beginTransaction();
                $pdo->exec(file_get_contents(__DIR__ . '/../update_v6.sql'));
                $pdo->exec('PRAGMA user_version = 6');
                $pdo->commit();
            }
            // migrace v7: návštěvnost (IP, stránka, odkud, prohlížeč)
            if ((int)$pdo->query('PRAGMA user_version')->fetchColumn() < 7) {
                $pdo->exec('CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, ip TEXT NOT NULL, path TEXT NOT NULL, ref TEXT, ua TEXT, sid TEXT)');
                $pdo->exec('CREATE INDEX IF NOT EXISTS visits_ts ON visits(ts)');
                $pdo->exec('CREATE INDEX IF NOT EXISTS visits_ip ON visits(ip)');
                $pdo->exec('PRAGMA user_version = 7');
            }
        } else {
            $opts[PDO::ATTR_EMULATE_PREPARES] = false;
            $pdo = new PDO('mysql:host=' . cfg('db_host') . ';dbname=' . cfg('db_name') . ';charset=utf8mb4', cfg('db_user'), cfg('db_pass'), $opts);
            $pdo->exec("SET time_zone = '" . date('P') . "'");
        }
    } catch (Throwable $ex) {
        if ($pdo && $pdo->inTransaction()) $pdo->rollBack();
        if (is_sqlite() && isset($fresh) && $fresh) @unlink(cfg('db_file'));
        error_log('DB connect: ' . $ex->getMessage());
        fail(503, 'Obchod je dočasně nedostupný. Zkuste to prosím za chvíli.');
    }
    return $pdo;
}
function q($sql, $params = []) { $st = db()->prepare($sql); $st->execute($params); return $st; }

// ---------- session, CSRF, flash ----------
function start_session() {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_set_cookie_params([
        'lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax',
        'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
    ]);
    session_name('fxsid');
    session_start();
}
function csrf_token() {
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
    return $_SESSION['csrf'];
}
function csrf_field() { return '<input type="hidden" name="_csrf" value="' . e(csrf_token()) . '">'; }
function csrf_check() {
    $t = $_POST['_csrf'] ?? '';
    if (!is_string($t) || !hash_equals(csrf_token(), $t)) fail(400, 'Platnost formuláře vypršela. Vraťte se zpět a odešlete jej znovu.');
}
function flash($msg, $type = 'ok') { $_SESSION['flash'][] = [$type, $msg]; }
function flash_all() { $f = $_SESSION['flash'] ?? []; unset($_SESSION['flash']); return $f; }
function is_post() { return ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST'; }

// ---------- utils ----------
function slugify($s) {
    $s = mb_strtolower(trim((string)$s));
    $s = strtr($s, ['á'=>'a','č'=>'c','ď'=>'d','é'=>'e','ě'=>'e','í'=>'i','ň'=>'n','ó'=>'o','ř'=>'r','š'=>'s','ť'=>'t','ú'=>'u','ů'=>'u','ý'=>'y','ž'=>'z']);
    $s = trim(preg_replace('~[^a-z0-9]+~', '-', $s), '-');
    return $s !== '' ? $s : 'produkt';
}
function shade_hex($hex, $f) {
    $hex = ltrim((string)$hex, '#');
    if (!preg_match('~^[0-9a-fA-F]{6}$~', $hex)) $hex = '888888';
    $c = [hexdec(substr($hex, 0, 2)), hexdec(substr($hex, 2, 2)), hexdec(substr($hex, 4, 2))];
    foreach ($c as &$v) { $v = (int)round($f < 0 ? $v * (1 + $f) : $v + (255 - $v) * $f); }
    unset($v);
    return sprintf('#%02x%02x%02x', $c[0], $c[1], $c[2]);
}
function status_labels() {
    return ['new' => 'Nová', 'paid' => 'Zaplacená', 'shipped' => 'Odeslaná', 'done' => 'Vyřízená', 'cancelled' => 'Stornovaná'];
}

// ---------- košík (session: variant_id => qty) ----------
function cart_get() { return isset($_SESSION['cart']) && is_array($_SESSION['cart']) ? $_SESSION['cart'] : []; }
function cart_count() { return array_sum(cart_get()); }
function cart_lines() {
    $cart = cart_get();
    if (!$cart) return [];
    $ids = array_map('intval', array_keys($cart));
    $in = implode(',', array_fill(0, count($ids), '?'));
    $rows = q("SELECT v.*, p.name AS pname, p.slug, p.body_type, p.category, COALESCE(NULLIF(v.image, ''), p.image) AS image
               FROM variants v JOIN products p ON p.id = v.product_id
               WHERE v.id IN ($in) AND p.is_active = 1", $ids)->fetchAll();
    $lines = [];
    foreach ($rows as $r) {
        $r = apply_sale($r);
        $qty = (int)$cart[$r['id']];
        $r['qty'] = max(0, min($qty, (int)$r['stock']));
        $r['sum'] = $r['qty'] * (int)$r['price'];
        $lines[] = $r;
    }
    return $lines;
}
function shipping_cost($key, $subtotal) {
    $s = cfg('shipping');
    if (!isset($s[$key])) return 0;
    if ($subtotal >= (int)cfg('free_shipping_from', 0) && $key !== 'osobne') return 0;
    return (int)$s[$key][1];
}

// ---------- SVG telefon (zadní strana, barva přes CSS proměnné) ----------
function lens_svg($x, $y, $r) {
    return '<circle cx="' . $x . '" cy="' . $y . '" r="' . $r . '" fill="#15151a" stroke="#3b3b45" stroke-width="3"/>'
         . '<circle cx="' . $x . '" cy="' . $y . '" r="' . round($r * 0.46, 1) . '" fill="#07070a" stroke="#262633" stroke-width="1.5"/>'
         . '<circle cx="' . round($x - $r * 0.26, 1) . '" cy="' . round($y - $r * 0.26, 1) . '" r="' . round($r * 0.12, 1) . '" fill="#7d8cc0" opacity=".75"/>';
}
function acc_svg($hex, $label = '') {
    return '<svg class="phone acc" viewBox="0 0 200 200" role="img" aria-label="' . e($label) . '" xmlns="http://www.w3.org/2000/svg">'
         . '<rect x="30" y="30" width="140" height="140" rx="34" fill="' . e(shade_hex($hex, -0.2)) . '"/>'
         . '<rect x="34" y="34" width="132" height="132" rx="30" fill="' . e($hex) . '"/>'
         . '<circle cx="100" cy="100" r="34" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5"/></svg>';
}
function categories() { return ['phone' => 'iPhony', 'used' => 'Použité', 'accessory' => 'Příslušenství']; }
function category_slugs() { return ['telefony' => 'phone', 'pouzite' => 'used', 'prislusenstvi' => 'accessory']; }

function phone_svg($type, $hex, $label = '') {
    if ($type === 'acc') return acc_svg($hex, $label);
    $p = $hex; $pd = shade_hex($hex, -0.28); $pl = shade_hex($hex, 0.16);
    $cam = '';
    if ($type === 'pro') {
        $cam = '<rect x="22" y="22" width="92" height="92" rx="24" fill="var(--pl,' . $pl . ')"/>'
             . lens_svg(50, 50, 15) . lens_svg(50, 86, 15) . lens_svg(86, 68, 15)
             . '<circle cx="96" cy="38" r="5" fill="#f3e9c4" opacity=".9"/><circle cx="96" cy="98" r="3" fill="#222" opacity=".6"/>';
    } elseif ($type === 'air') {
        $cam = '<rect x="22" y="22" width="156" height="46" rx="23" fill="var(--pl,' . $pl . ')"/>'
             . lens_svg(52, 45, 14) . '<circle cx="150" cy="38" r="4" fill="#222" opacity=".6"/><circle cx="150" cy="53" r="4" fill="#f3e9c4" opacity=".9"/>';
    } else {
        $cam = '<rect x="22" y="22" width="62" height="92" rx="24" fill="var(--pl,' . $pl . ')"/>'
             . lens_svg(53, 50, 15) . lens_svg(53, 86, 15) . '<circle cx="73" cy="34" r="4" fill="#f3e9c4" opacity=".9"/>';
    }
    return '<svg class="phone" viewBox="0 0 200 410" role="img" aria-label="' . e($label) . '" '
         . 'style="--p:' . e($p) . ';--pd:' . e($pd) . ';--pl:' . e($pl) . '" xmlns="http://www.w3.org/2000/svg">'
         . '<defs><linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs>'
         . '<rect x="3" y="95" width="5" height="30" rx="2" fill="var(--pd,' . $pd . ')"/><rect x="3" y="135" width="5" height="30" rx="2" fill="var(--pd,' . $pd . ')"/>'
         . '<rect x="192" y="120" width="5" height="52" rx="2" fill="var(--pd,' . $pd . ')"/>'
         . '<rect x="6" y="4" width="188" height="402" rx="42" fill="var(--pd,' . $pd . ')"/>'
         . '<rect x="9" y="7" width="182" height="396" rx="39" fill="var(--p,' . $p . ')"/>'
         . $cam
         . '<rect x="9" y="7" width="182" height="396" rx="39" fill="url(#sheen)"/>'
         . '</svg>';
}

function image_url($file) {
    $img = $file !== null && $file !== '' ? basename((string)$file) : '';
    $dir = __DIR__ . '/../assets/img/products/';
    if ($img === '' || !is_file($dir . $img)) return '';
    // výřez bez pozadí (stejný název, .webp) má přednost
    $cut = preg_replace('~\.(jpe?g|png)$~i', '.webp', $img);
    if ($cut !== $img && is_file($dir . $cut)) $img = $cut;
    return url('assets/img/products/' . rawurlencode($img));
}
function parse_specs($text) {
    $out = [];
    foreach (preg_split('~\R~', (string)$text) as $line) {
        if (strpos($line, '|') !== false) { list($k, $v) = explode('|', $line, 2); $out[trim($k)] = trim($v); }
    }
    return $out;
}
function phone_content($slug) {
    static $all = null;
    if ($all === null) { $f = __DIR__ . '/phone_content.php'; $all = is_file($f) ? (array)require $f : []; }
    return $all[$slug] ?? null;
}
// krátké hodnoty pro srovnávací tabulku: rozšířený obsah má přednost před DB
function compare_specs($p) {
    $c = phone_content($p['slug'] ?? '');
    return ($c && !empty($c['compare'])) ? $c['compare'] + parse_specs($p['specs']) : parse_specs($p['specs']);
}
function feature_icon($name) {
    $paths = [
        'chip'    => '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx=".8"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
        'display' => '<rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.5 5h3"/>',
        'camera'  => '<path d="M4 8h3l1.6-2.2h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.3" r="3.4"/>',
        'battery' => '<rect x="3" y="7.5" width="16" height="9" rx="2"/><path d="M21 11v2"/><path d="M11.5 9.5l-2 3h3l-2 3"/>',
        'shield'  => '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>',
        'zoom'    => '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20.5 20.5l-5.4-5.4M8 10.5h5M10.5 8v5"/>',
        'video'   => '<rect x="3" y="6.5" width="13" height="11" rx="2"/><path d="M16 10.5l5-3v9l-5-3"/>',
        'button'  => '<rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M17 8.5h1.5M17 13h1.5M5.5 7v3"/>',
        'wifi'    => '<path d="M3 9.5a13 13 0 0 1 18 0M6.2 13a8.5 8.5 0 0 1 11.6 0M9.4 16.4a4 4 0 0 1 5.2 0"/><circle cx="12" cy="19.4" r=".6"/>',
        'feather' => '<path d="M5 19L19 5M8.5 3.5h7v17h-7z"/>',
        'ai'      => '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2"/>',
        'usb'     => '<rect x="5" y="8" width="14" height="8" rx="4"/><path d="M9 12h6"/>',
    ];
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' . ($paths[$name] ?? $paths['chip']) . '</svg>';
}
// galerie fotek kusu: soubor končící -1.jpg má sourozence -2.jpg, -3.jpg … (použité telefony)
function gallery_images($file) {
    $img = basename((string)$file);
    if (!preg_match('~^(.+)-\d+\.(jpe?g|webp|png)$~i', $img, $m)) return [];
    $dir = __DIR__ . '/../assets/img/products/';
    $out = [];
    for ($i = 1; $i <= 12; $i++) { if (is_file($dir . $m[1] . '-' . $i . '.' . $m[2])) $out[] = url('assets/img/products/' . rawurlencode($m[1] . '-' . $i . '.' . $m[2])); }
    return count($out) > 1 ? $out : [];
}
function is_cutout($src) { return substr($src, -5) === '.webp'; }
function product_art($p, $hex, $label = '', $lazy = true) {
    $src = image_url($p['image'] ?? '');
    if ($src !== '') {
        return '<img class="art-img' . (is_cutout($src) ? ' cut' : '') . '" src="' . e($src) . '" alt="' . e($label) . '" width="800" height="800"' . ($lazy ? ' loading="lazy"' : ' fetchpriority="high"') . ' decoding="async">';
    }
    return phone_svg($p['body_type'] ?? 'std', $hex, $label);
}
function mail_utf8($to, $subject, $body, $replyTo = null) {
    $from = cfg('site_email');
    $h = "MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n"
       . 'From: ' . mb_encode_mimeheader(cfg('site_name')) . " <$from>\r\n"
       . ($replyTo ? "Reply-To: $replyTo\r\n" : '');
    return @mail($to, mb_encode_mimeheader($subject, 'UTF-8'), $body, $h);
}

// ---------- obecný zpracovatel chyb ----------
register_shutdown_function(function () {
    $er = error_get_last();
    if (!$er || !in_array($er['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) return;
    error_log('Fatal: ' . $er['message'] . ' @ ' . $er['file'] . ':' . $er['line']);
    if (cfg('debug')) { echo '<pre>FATAL: ' . e($er['message'] . ' @ ' . basename($er['file']) . ':' . $er['line']) . '</pre>'; }
});
set_exception_handler(function ($ex) {
    error_log('Uncaught: ' . $ex->getMessage() . ' @ ' . $ex->getFile() . ':' . $ex->getLine());
    if (cfg('debug')) { echo '<pre>' . e($ex) . '</pre>'; exit; }
    fail(500, 'Omlouváme se, došlo k chybě. Zkuste to prosím znovu.');
});

// ---------- návštěvnost ----------
function client_ip() {
    foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_X_FORWARDED_FOR', 'HTTP_X_REAL_IP', 'REMOTE_ADDR'] as $k) {
        if (empty($_SERVER[$k])) continue;
        $ip = trim(explode(',', $_SERVER[$k])[0]);
        if (filter_var($ip, FILTER_VALIDATE_IP)) return $ip;
    }
    return '?';
}
function is_bot_ua($ua) {
    return $ua === '' || (bool)preg_match('~bot|crawl|spider|slurp|headless|preview|facebookexternalhit|whatsapp|curl|wget|python|monitor|lighthouse~i', $ua);
}
// Zapíše zobrazení stránky. Chyba nikdy nesmí shodit web.
function track_visit() {
    try {
        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') return;
        $ua = substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 300);
        if (is_bot_ua($ua) || !empty($_SESSION['admin'])) return;
        $ref = (string)($_SERVER['HTTP_REFERER'] ?? '');
        $host = (string)($_SERVER['HTTP_HOST'] ?? '');
        if ($ref !== '' && $host !== '' && parse_url($ref, PHP_URL_HOST) === $host) $ref = '';  // interní prokliky neukládat jako zdroj
        q('INSERT INTO visits (ts, ip, path, ref, ua, sid) VALUES (?, ?, ?, ?, ?, ?)', [
            now(), client_ip(), substr((string)($_SERVER['REQUEST_URI'] ?? '/'), 0, 300),
            substr($ref, 0, 300), $ua, substr(session_id(), 0, 12),
        ]);
        if (mt_rand(1, 300) === 1) q('DELETE FROM visits WHERE ts < ?', [ago(180 * 86400)]);  // držet 180 dní
    } catch (Throwable $e) { /* tabulka chybí (MySQL bez update_v7) apod. – ignorovat */ }
}
function ua_label($ua) {
    $os = preg_match('~iPhone|iPad~', $ua) ? 'iOS' : (preg_match('~Android~', $ua) ? 'Android' : (preg_match('~Windows~', $ua) ? 'Windows' : (preg_match('~Mac OS X~', $ua) ? 'Mac' : (preg_match('~Linux~', $ua) ? 'Linux' : '?'))));
    $br = preg_match('~Edg/~', $ua) ? 'Edge' : (preg_match('~SamsungBrowser~', $ua) ? 'Samsung' : (preg_match('~Firefox|FxiOS~', $ua) ? 'Firefox' : (preg_match('~OPR/|Opera~', $ua) ? 'Opera' : (preg_match('~Chrome|CriOS~', $ua) ? 'Chrome' : (preg_match('~Safari~', $ua) ? 'Safari' : '?')))));
    return $os . ' · ' . $br;
}
