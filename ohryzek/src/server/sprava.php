<?php
/* Správa: zobrazení nabídky a návštěvnost. Heslo si správce nastaví sám po zadání zakládacího kódu. */
require __DIR__ . '/spolecne.php';
const KOD = 'b7bbb4e138a6c69b32e3d51802fdce2c8de538a051c6c72086a2d2c0b743db97';
const POKUSU = 6; const ZAMEK = 900;
relace();
header('Cache-Control: no-store'); header('X-Frame-Options: DENY'); header('X-Robots-Tag: noindex'); header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");

function e($s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function cislo($n): string { return number_format((float) $n, 0, ',', "\u{a0}"); }
function zpet(string $hlaska = '', bool $chyba = false): void { if ($hlaska) $_SESSION['hlaska'] = [$hlaska, $chyba]; header('Location: sprava.php' . (isset($_GET['dnu']) ? '?dnu=' . (int) $_GET['dnu'] : ''), true, 303); exit; }
$_SESSION['csrf'] = $_SESSION['csrf'] ?? bin2hex(random_bytes(16));
$ucet = cti('spravce', ['heslo' => '', 'verze' => '']);
$prihlasen = $ucet['verze'] !== '' && ($_SESSION['verze'] ?? '') === $ucet['verze'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($_SESSION['csrf'], (string) ($_POST['csrf'] ?? ''))) zpet('Stránka byla otevřená moc dlouho. Zkuste to znovu.', true);
    $co = $_POST['co'] ?? '';
    if ($co === 'zalozit' || $co === 'prihlasit') {
        $z = cti('pokusy', ['n' => 0, 'do' => 0]); if ($z['do'] < time()) $z = ['n' => 0, 'do' => time() + ZAMEK];
        if ($z['n'] >= POKUSU) zpet('Příliš mnoho pokusů. Zkuste to za 15 minut.', true);
        $z['n']++; pis('pokusy', $z); $heslo = (string) ($_POST['heslo'] ?? '');
        if ($co === 'zalozit') {
            if ($ucet['heslo']) zpet('Heslo už je nastavené.', true);
            if (!hash_equals(KOD, hash('sha256', trim((string) ($_POST['kod'] ?? ''))))) zpet('Zakládací kód nesouhlasí.', true);
            if (mb_strlen($heslo) < 12 || strlen($heslo) > 72) zpet('Heslo musí mít aspoň 12 znaků a nejvýš 72 bajtů.', true);
            $ucet = ['heslo' => password_hash($heslo, PASSWORD_DEFAULT), 'verze' => bin2hex(random_bytes(8))];
            if (!pis('spravce', $ucet)) zpet('Heslo se nepodařilo uložit. Složka data/ musí jít zapisovat.', true);
        } elseif (!$ucet['heslo'] || !password_verify($heslo, $ucet['heslo'])) zpet('Heslo nesouhlasí.', true);
        pis('pokusy', ['n' => 0, 'do' => 0]); session_regenerate_id(true); $_SESSION['verze'] = $ucet['verze']; $_SESSION['csrf'] = bin2hex(random_bytes(16)); zpet();
    }
    if (!$prihlasen) zpet('Nejdřív se přihlaste.', true);
    if ($co === 'odhlasit') { $_SESSION = []; session_regenerate_id(true); zpet('Jste odhlášení.'); }
    if ($co === 'nabidka') { $n = nastaveni(); $n['nabidka'] = ($_POST['stav'] ?? '') === 'ano'; pis('nastaveni', $n) ? zpet($n['nabidka'] ? 'Nabídka je na webu vidět.' : 'Nabídka je skrytá.') : zpet('Uložení se nepovedlo.', true); }
    if ($co === 'produkty') {
        $v = is_array($_POST['zobrazit'] ?? null) ? $_POST['zobrazit'] : []; $n = nastaveni();
        $n['skryte'] = array_values(array_diff(array_column(katalog(), 'slug'), $v));
        pis('nastaveni', $n) ? zpet('Výběr produktů je uložený.') : zpet('Uložení se nepovedlo.', true);
    }
    zpet();
}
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
<html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Správa | Ohryzek</title>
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
    $videt = count($k) - count(array_intersect(array_column($k, 'slug'), $n['skryte'])); $kat = ['iphony' => 'iPhony', 'zanovni' => 'Zánovní', 'prislusenstvi' => 'Příslušenství'];
?>
<header class="sp-hlava"><div class="obal"><strong>Ohryzek, správa</strong><a href="index.html">Prohlédnout web</a><form method="post"><?= $csrf ?><input type="hidden" name="co" value="odhlasit"><button class="sp-text">Odhlásit se</button></form></div></header>
<main class="obal sp">
<?php if ($hlaska): ?><p class="sp-hl<?= $hlaska[1] ? ' zle' : '' ?>" role="status"><?= e($hlaska[0]) ?></p><?php endif ?>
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
<form method="post" class="sp-prod"><?= $csrf ?><input type="hidden" name="co" value="produkty"><h2 class="sp-velky">Produkty</h2><p>Odškrtnutý produkt na webu není vidět, ani když je nabídka zapnutá.</p>
<div class="sp-kat"><?php foreach ($kat as $id => $t): $a = array_filter($k, function ($p) use ($id) { return $p['kat'] === $id; }); if (!$a) continue; ?><fieldset><legend><?= e($t) ?></legend><?php foreach ($a as $p): ?><label><input type="checkbox" name="zobrazit[]" value="<?= e($p['slug']) ?>"<?= in_array($p['slug'], $n['skryte'], true) ? '' : ' checked' ?>><span><?= e($p['nazev']) ?></span></label><?php endforeach ?></fieldset><?php endforeach ?></div>
<button class="tl">Uložit výběr</button></form>
</main><?php endif ?></body></html>
