<?php
/* Správa: návštěvnost, zboží, údaje o firmě a ostrý provoz. Heslo si správce nastaví sám po zadání zakládacího kódu. */
define('SPRAVA', 1);
require __DIR__ . '/spolecne.php';
require __DIR__ . '/sprava-casti.php';
const KOD = 'b7bbb4e138a6c69b32e3d51802fdce2c8de538a051c6c72086a2d2c0b743db97';
const POKUSU = 6; const POKUSU_VSECH = 200; const ZAMEK = 900;   // z jedné adresy, dohromady, sekund
relace();
header('Cache-Control: no-store'); header('X-Frame-Options: DENY'); header('X-Robots-Tag: noindex'); header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");

function e($s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function cislo($n): string { return number_format((float) $n, 0, ',', "\u{a0}"); }
function zpet(string $hlaska = '', bool $chyba = false): void { if ($hlaska) $_SESSION['hlaska'] = [$hlaska, $chyba]; $q = http_build_query(array_filter(['s' => cast(), 'p' => preg_replace('/[^a-z0-9-]/', '', is_string($_GET['p'] ?? null) ? $_GET['p'] : ''), 'dnu' => (int) ($_GET['dnu'] ?? 0)])); header('Location: sprava.php' . ($q ? "?$q" : ''), true, 303); exit; }
const CASTI = ['' => 'Přehled', 'zbozi' => 'Zboží', 'firma' => 'Firma', 'provoz' => 'Ostrý provoz'];
function cast(): string { $s = $_GET['s'] ?? ''; return is_string($s) && isset(CASTI[$s]) ? $s : ''; }
/** Text z formuláře. Podstrčené pole místo textu bere jako prázdné. */
function vstup(string $k): string { return is_string($_POST[$k] ?? null) ? $_POST[$k] : ''; }
/** Odeslaný formulář jen s texty a jednoúrovňovými poli textů, aby šel bezpečně vrátit do stránky. */
function odeslane(): array {
    $o = []; foreach ($_POST as $k => $x) if (is_string($x)) $o[$k] = $x; elseif (is_array($x)) $o[$k] = array_filter($x, 'is_string');
    unset($o['csrf'], $o['heslo'], $o['kod'], $o['ares']); return $o;
}
/** Započítá pokus o přihlášení. Adresu ukládá jen jako otisk, zámek pro jednoho nezavře správu ostatním. */
function smiZkusit(): bool {
    $ok = false;
    zmen('pokusy', ['klic' => bin2hex(random_bytes(16)), 'kdo' => [], 'vse' => [0, 0]], function ($z) use (&$ok) {
        $ted = time(); $z['kdo'] = array_filter($z['kdo'], function ($x) use ($ted) { return $x[1] > $ted; }); if ($z['vse'][1] <= $ted) $z['vse'] = [0, $ted + ZAMEK];
        $k = otiskAdresy($z['klic']); $x = $z['kdo'][$k] ?? [0, $ted + ZAMEK];
        $ok = $x[0] < POKUSU && $z['vse'][0] < POKUSU_VSECH;
        if ($ok) { $x[0]++; $z['vse'][0]++; $z['kdo'][$k] = $x; } return $z;
    });
    return $ok;
}
function otiskAdresy(string $klic): string { return substr(hash_hmac('sha256', (string) ($_SERVER['REMOTE_ADDR'] ?? ''), $klic), 0, 16); }
function kdeJsem(): string { return cast() . '|' . (is_string($_GET['p'] ?? null) ? $_GET['p'] : ''); }
$rozepsane = []; $chyby = []; $aresNejde = false;
$_SESSION['csrf'] = $_SESSION['csrf'] ?? bin2hex(random_bytes(16));
$ucet = cti('spravce', ['heslo' => '', 'verze' => '']);
$prihlasen = $ucet['verze'] !== '' && ($_SESSION['verze'] ?? '') === $ucet['verze'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $co = vstup('co');
    if (!hash_equals($_SESSION['csrf'], vstup('csrf'))) {
        // rozepsaný formulář přežije vypršené přihlášení, bere se ale jen z téhle správy
        $odtud = parse_url((string) ($_SERVER['HTTP_ORIGIN'] ?? ''), PHP_URL_HOST) === strtok((string) ($_SERVER['HTTP_HOST'] ?? ''), ':');
        if ($odtud && in_array($co, ['zbozi', 'firma'], true)) { $_SESSION['koncept'] = [kdeJsem(), odeslane()]; zpet($prihlasen ? '' : 'Přihlášení vypršelo a změny se neuložily. Po přihlášení je najdete ve formuláři.', true); }
        zpet('Stránka byla otevřená moc dlouho, nic se neuložilo. Zkuste to znovu.', true);
    }
    if ($co === 'zalozit' || $co === 'prihlasit') {
        if (!smiZkusit()) zpet('Příliš mnoho pokusů. Zkuste to za 15 minut.', true);
        $heslo = vstup('heslo');
        if ($co === 'zalozit') {
            if ($ucet['heslo']) zpet('Heslo už je nastavené.', true);
            if (!hash_equals(KOD, hash('sha256', trim(vstup('kod'))))) zpet('Zakládací kód nesouhlasí.', true);
            if (mb_strlen($heslo) < 12 || strlen($heslo) > 72) zpet('Heslo musí mít aspoň 12 znaků a nejvýš 72 bajtů.', true);
            $ucet = ['heslo' => password_hash($heslo, PASSWORD_DEFAULT), 'verze' => bin2hex(random_bytes(8))];
            if (!pis('spravce', $ucet)) zpet('Heslo se nepodařilo uložit. Složka data/ musí jít zapisovat.', true);
        } elseif (!$ucet['heslo'] || !password_verify($heslo, $ucet['heslo'])) zpet('Heslo nesouhlasí.', true);
        zmen('pokusy', ['klic' => '', 'kdo' => [], 'vse' => [0, 0]], function ($z) { unset($z['kdo'][otiskAdresy($z['klic'])]); return $z; }); session_regenerate_id(true); $_SESSION['verze'] = $ucet['verze']; $_SESSION['csrf'] = bin2hex(random_bytes(16)); zpet();
    }
    if (!$prihlasen) zpet('Nejdřív se přihlaste.', true);
    if ($co === 'odhlasit') { $_SESSION = []; session_regenerate_id(true); zpet('Jste odhlášení.'); }
    if ($co === 'nabidka') { $ano = vstup('stav') === 'ano'; zmenNastaveni(function ($n) use ($ano) { $n['nabidka'] = $ano; return $n; }) ? zpet($ano ? 'Nabídka je na webu vidět.' : 'Nabídka je skrytá.') : zpet('Uložení se nepovedlo.', true); }
    if ($co === 'produkty') {
        $v = is_array($_POST['zobrazit'] ?? null) ? array_filter($_POST['zobrazit'], 'is_string') : [];
        zmenNastaveni(function ($n) use ($v) { $n['skryte'] = array_values(array_diff(array_column(katalogPuvodni(), 'slug'), $v)); return $n; }) ? zpet('Výběr produktů je uložený.') : zpet('Uložení se nepovedlo.', true);
    }
    if ($co === 'zbozi') {
        $slug = is_string($_GET['p'] ?? null) ? $_GET['p'] : ''; $rozepsane = odeslane(); $ch = ulozZbozi($slug); $n = nastaveni();
        if (!$ch) zpet(!$n['nabidka'] ? 'Uložené. Zákazníci to uvidí, až v Přehledu zobrazíte nabídku.' : (in_array($slug, $n['skryte'], true) ? 'Uložené. Produkt je ale skrytý, na webu ho zapnete v seznamu zboží.' : 'Změny jsou uložené a na webu.'));
        $_SESSION['hlaska'] = [$ch, true];
    }
    elseif ($co === 'puvodni') { $slug = is_string($_GET['p'] ?? null) ? $_GET['p'] : ''; zmen('upravy', [], function ($u) use ($slug) { unset($u[$slug]); return $u; }) ? zpet('Produkt má zase původní ceny, sklad a popisy.') : zpet('Uložení se nepovedlo.', true); }
    elseif ($co === 'firma') {
        [$f, $chyby] = ctiFirmu(); $n = nastaveni(); $byla = firma();
        if (!empty($_POST['ares'])) {
            if ($f['ico'] === '' || isset($chyby['ico'])) { $chyby = ['ico' => $f['ico'] === '' ? 'Nejdřív napište IČO.' : $chyby['ico']]; $rozepsane = odeslane(); }
            elseif ($z = firmaZAres($f)) { $zAres = $z; $chyby = []; $_SESSION['hlaska'] = [$z['zapis'] === '' ? 'Údaje jsou doplněné, jen zápis v rejstříku se najít nepodařilo. Dopište ho a uložte.' : 'Údaje z rejstříku jsou doplněné. Zkontrolujte je a uložte.', false]; }
            else { $chyby = []; $rozepsane = odeslane(); $_SESSION['hlaska'] = ['Firmu se v rejstříku nepodařilo najít, nebo ARES neodpovídá. Vyplňte údaje ručně.', true]; }
        } elseif ($chyby) { $rozepsane = odeslane(); $_SESSION['hlaska'] = ['Nic se neuložilo. Opravte označená pole.', true]; }
        elseif ($n['ostry'] && ($chybi = chybiFirme($f))) { $rozepsane = odeslane(); foreach ($chybi as $k => $x) $chyby[$k] = 'V ostrém provozu tohle na webu chybět nesmí.'; $_SESSION['hlaska'] = ['Nic se neuložilo. Web běží naostro a chybí ' . implode(', ', $chybi) . '.', true]; }
        elseif ($n['ostry'] && [$f['firma'], $f['ico']] !== [$byla['firma'], $byla['ico']] && ($x = overFirmu($f))[0] !== 'ok' && !($x[0] === 'nejde' && vstup('rucne') === '1')) {
            // v běžícím obchodě nesmí být firma, kterou rejstřík nezná
            $rozepsane = odeslane(); if ($x[0] === 'nejde') $aresNejde = true; else $chyby[$x[2]] = $x[1]; $_SESSION['hlaska'] = ['Nic se neuložilo. ' . $x[1], true];
        }
        else pis('firma', $f) ? zpet($n['ostry'] ? 'Údaje o firmě jsou uložené a na webu.' : 'Údaje o firmě jsou uložené.') : zpet('Uložení se nepovedlo.', true);
    }
    elseif ($co === 'nahled') { $_SESSION['nahled'] = 1; header('Location: index.html', true, 303); exit; }
    elseif ($co === 'spustit') { $ch = spust(); unset($_SESSION['nahled']); $ch ? zpet($ch, true) : zpet('Web běží v ostrém provozu.'); }
    elseif ($co === 'ukazka') { zmenNastaveni(function ($n) { $n['ostry'] = false; $n['nabidka'] = $n['pred'] ?? $n['nabidka']; unset($n['pred']); return $n; }) ? zpet('Web je zase označený jako ukázka. ' . (nastaveni()['nabidka'] ? 'Nabídka zůstává vidět, skryjete ji v Přehledu.' : 'Nabídka je zase skrytá, jako před spuštěním.')) : zpet('Uložení se nepovedlo.', true); }
    else zpet();
}
$cast = cast();
// po přesunu na jinou doménu se adresa pro vyhledávače srovná při první návštěvě správce
if ($prihlasen && jeHttps() && ($n = nastaveni())['ostry'] && $n['adresa'] !== adresaWebu()) zmenNastaveni(function ($n) { $n['adresa'] = adresaWebu(); return $n; });
if ($prihlasen && !$rozepsane && ($_SESSION['koncept'][0] ?? '') === kdeJsem()) { $rozepsane = $_SESSION['koncept'][1]; unset($_SESSION['koncept']); $_SESSION['hlaska'] = ['Tyhle změny ještě nejsou uložené, přihlášení mezitím vypršelo. Zkontrolujte je a uložte.', true]; }
unset($_SESSION['nahled']);   // návrat do správy náhled ukončí
$hlaska = $_SESSION['hlaska'] ?? null; unset($_SESSION['hlaska']);
$csrf = '<input type="hidden" name="csrf" value="' . e($_SESSION['csrf']) . '">';

function navstevnost(int $dnu): array {
    $r = ['dny' => [], 'zobrazeni' => 0, 'lide' => 0, 'stranky' => [], 'odkud' => [], 'zarizeni' => [], 'kroky' => []];
    for ($i = 0; $i < $dnu; $i++) {
        $den = date('Y-m-d', strtotime("-$i days")); $l = []; $zob = 0;
        $h = @fopen(DATA . "/navstevy-$den.php", 'r');
        if ($h) { fgets($h);
            while (($x = fgets($h)) !== false) {
                $p = explode("\t", rtrim($x, "\n")); if (count($p) !== 6) continue;
                [, $kdo, $s, $u, $o, $z] = $p;
                if ($u === 'zobrazeni') {
                    $zob++; $r['stranky'][$s] = ($r['stranky'][$s] ?? 0) + 1; if ($o) $r['odkud'][$o] = ($r['odkud'][$o] ?? 0) + 1;
                    if (!isset($l[$kdo])) { $l[$kdo] = 1; $r['zarizeni'][$z] = ($r['zarizeni'][$z] ?? 0) + 1; }
                    if ($s === 'kosik.html') $r['kroky']['kosik']["$den$kdo"] = 1; if ($s === 'pokladna.html') $r['kroky']['pokladna']["$den$kdo"] = 1;
                } else $r['kroky'][$u]["$den$kdo"] = 1;
            } fclose($h); }
        $r['dny'][$den] = [count($l), $zob]; $r['lide'] += count($l); $r['zobrazeni'] += $zob;
    }
    foreach (['stranky', 'odkud', 'zarizeni'] as $k) arsort($r[$k]);
    return $r;
}
function tabulka(string $nadpis, string $a, string $b, array $d, string $prazdno): string {
    $o = '<section><h2>' . e($nadpis) . '</h2>'; if (!$d) return $o . '<p class="nic">' . e($prazdno) . '</p></section>';
    $o .= '<table><thead><tr><th scope="col">' . e($a) . '</th><th scope="col">' . e($b) . '</th></tr></thead><tbody>';
    foreach ($d as [$x, $y]) $o .= '<tr><td>' . $x . '</td><td>' . cislo($y) . '</td></tr>';
    return $o . '</tbody></table></section>';
}
?><!doctype html>
<html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title><?= $prihlasen ? e(CASTI[$cast]) . ' | ' : '' ?>Správa | Ohryzek</title>
<link rel="icon" href="assets/img/znacka.svg"><link rel="stylesheet" href="assets/css/base.css"><link rel="stylesheet" href="assets/css/sprava.css"></head><body>
<?php if (!$prihlasen): $zakladam = !$ucet['heslo']; ?>
<main class="sp-vstup"><img src="assets/img/znacka.svg" width="36" height="50" alt=""><h1><?= $zakladam ? 'Nastavit správu' : 'Správa obchodu' ?></h1>
<?php if ($hlaska): ?><p class="sp-hl<?= $hlaska[1] ? ' zle' : '' ?>" role="status"><?= e($hlaska[0]) ?></p><?php endif ?>
<form method="post"><?= $csrf ?><input type="hidden" name="co" value="<?= $zakladam ? 'zalozit' : 'prihlasit' ?>">
<?php if ($zakladam): ?><div class="pole"><label for="kod">Zakládací kód</label><input id="kod" name="kod" required autocomplete="off" spellcheck="false" autocapitalize="off"></div><?php endif ?>
<div class="pole"><label for="heslo"><?= $zakladam ? 'Nové heslo, aspoň 12 znaků' : 'Heslo' ?></label><input id="heslo" name="heslo" type="password" required<?= $zakladam ? ' minlength="12"' : '' ?> autocomplete="<?= $zakladam ? 'new-password' : 'current-password' ?>"></div>
<button class="tl"><?= $zakladam ? 'Uložit heslo' : 'Přihlásit se' ?></button></form><p><a href="index.html">Zpět na web</a></p></main>
<?php else:
    $n = nastaveni(); $k = katalog(); $dnu = in_array((int) ($_GET['dnu'] ?? 7), [1, 7, 30], true) ? (int) ($_GET['dnu'] ?? 7) : 7; $s = navstevnost($dnu);
    $nazvy = []; foreach ($k as $p) $nazvy[$p['slug'] . '.html'] = $p['nazev'];
    $nazev = function (string $f) use ($nazvy): string { if (isset($nazvy[$f])) return $nazvy[$f]; if ($f === 'index.html') return 'Úvodní stránka'; $h = (string) @file_get_contents(__DIR__ . "/$f", false, null, 0, 4000); return preg_match('~<title>(.*?)(?: \||</title>)~', $h, $m) ? html_entity_decode($m[1], ENT_QUOTES, 'UTF-8') : $f; };
    $prod = $str = []; foreach ($s['stranky'] as $f => $x) { $r = ['<a href="' . e($f) . '">' . e($nazev($f)) . '</a>', $x]; if (isset($nazvy[$f])) $prod[] = $r; else $str[] = $r; }
    $dvojice = function (array $a): array { $o = []; foreach ($a as $x => $y) $o[] = [e($x), $y]; return $o; };
    $kr = function (string $x) use ($s): int { return count($s['kroky'][$x] ?? []); };
    $videt = count($k) - count(array_intersect(array_column($k, 'slug'), $n['skryte']));
?>
<header class="sp-hlava"><div class="obal"><strong>Ohryzek, správa</strong><a href="index.html">Prohlédnout web</a><form method="post"><?= $csrf ?><input type="hidden" name="co" value="odhlasit"><button class="sp-text">Odhlásit se</button></form></div>
<nav class="obal sp-zal" aria-label="Části správy"><?php foreach (CASTI as $id => $t): ?><a href="sprava.php<?= $id ? "?s=$id" : '' ?>"<?= $id === $cast ? ' aria-current="page"' : '' ?>><?= $t ?></a><?php endforeach ?></nav></header>
<main class="obal sp">
<?php if ($hlaska): ?><p class="sp-hl<?= $hlaska[1] ? ' zle' : '' ?>" role="status"><?= e($hlaska[0]) ?></p><?php endif ?>
<?php if ($cast === 'zbozi'): castZbozi($csrf); elseif ($cast === 'firma'): castFirma($csrf); elseif ($cast === 'provoz'): castProvoz($csrf); else: ?>
<section class="sp-stav plocha"><div><h1><?= $n['nabidka'] ? 'Nabídka je na webu vidět' : 'Nabídka je skrytá' ?></h1><p><?= $n['nabidka'] ? "Návštěvníci vidí $videt z " . count($k) . ' produktů.' : 'Návštěvníci místo produktů vidí stránku, že se nabídka připravuje. Vy po přihlášení vidíte celý obchod.' ?></p></div>
<form method="post"><?= $csrf ?><input type="hidden" name="co" value="nabidka"><input type="hidden" name="stav" value="<?= $n['nabidka'] ? 'ne' : 'ano' ?>"><button class="tl tl-lim"><?= $n['nabidka'] ? 'Skrýt nabídku' : 'Zobrazit nabídku' ?></button></form></section>
<div class="sp-nadpis"><h2 class="sp-velky">Návštěvnost</h2><nav aria-label="Období"><?php foreach ([1 => 'Dnes', 7 => '7 dní', 30 => '30 dní'] as $d => $t): ?><a href="?dnu=<?= $d ?>"<?= $d === $dnu ? ' aria-current="true"' : '' ?>><?= $t ?></a><?php endforeach ?></nav></div>
<dl class="sp-cisla"><div><dt>Návštěvníci</dt><dd><?= cislo($s['lide']) ?></dd></div><div><dt>Zobrazené stránky</dt><dd><?= cislo($s['zobrazeni']) ?></dd></div><div><dt>Přidali do košíku</dt><dd><?= cislo($kr('do-kosiku')) ?></dd></div><div><dt>Otevřeli pokladnu</dt><dd><?= cislo($kr('pokladna')) ?></dd></div><div><dt>Došli na konec</dt><dd><?= cislo($kr('pokladna-konec')) ?></dd></div></dl>
<p class="nic">Kdo přijde ve dvou dnech, počítá se dvakrát. Vaše vlastní návštěvy po přihlášení se nepočítají.</p>
<div class="sp-mriz">
<?= tabulka('Na jaké produkty se dívají', 'Produkt', 'Zobrazení', array_slice($prod, 0, 15), 'Zatím si nikdo žádný produkt neotevřel.') ?>
<?= tabulka('Ostatní stránky', 'Stránka', 'Zobrazení', array_slice($str, 0, 15), 'Zatím žádná návštěva.') ?>
<?= tabulka('Odkud přišli', 'Web', 'Příchody', array_slice($dvojice($s['odkud']), 0, 10), 'Zatím nikdo nepřišel z jiného webu.') ?>
<?= tabulka('Na čem si web prohlížejí', 'Zařízení', 'Návštěvníci', $dvojice($s['zarizeni']), 'Zatím žádná návštěva.') ?>
</div>
<?php if ($dnu > 1): ?><section><h2>Po dnech</h2><table class="sp-dny"><thead><tr><th scope="col">Den</th><th scope="col">Návštěvníci</th><th scope="col">Stránky</th></tr></thead><tbody><?php foreach ($s['dny'] as $d => $x): ?><tr><td><?= date('j. n. Y', strtotime($d)) ?></td><td><?= cislo($x[0]) ?></td><td><?= cislo($x[1]) ?></td></tr><?php endforeach ?></tbody></table></section><?php endif ?>
<?php endif ?>
</main><?php endif ?></body></html>
