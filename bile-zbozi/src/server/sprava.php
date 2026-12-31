<?php
/* Správa: návštěvnost, zboží, údaje o firmě a ostrý provoz. Heslo si správce nastaví sám po zadání zakládacího kódu. */
define('SPRAVA', 1); define('OBJEDNAVKY', 1);
require __DIR__ . '/spolecne.php';
require __DIR__ . '/sprava-casti.php';
require __DIR__ . '/objednavky.php';
require __DIR__ . '/sprava-objednavky.php';
const KOD = '$2y$12$HC6w9sMdeiSM49y9b7RUnOQi652Ax/YPlktJEL625gEogHTC0LNLC';   // password_hash() zakládacího kódu
const POKUSU = 6; const POKUSU_VSECH = 200; const ZAMEK = 900;   // z jedné adresy, dohromady, sekund
relace();
header('Cache-Control: no-store'); header('X-Frame-Options: DENY'); header('X-Robots-Tag: noindex'); header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'none'; style-src 'self'; img-src 'self' data:; font-src 'self'; form-action 'self'; frame-src 'self'; base-uri 'none'; frame-ancestors 'none'");

function e($s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function cislo($n): string { return number_format((float) $n, 0, ',', "\u{a0}"); }
function zpet(string $hlaska = '', bool $chyba = false): void { if ($hlaska) $_SESSION['hlaska'] = [$hlaska, $chyba]; $q = http_build_query(array_filter(['s' => cast(), 'p' => preg_replace('/[^a-z0-9-]/', '', is_string($_GET['p'] ?? null) ? $_GET['p'] : ''), 'dnu' => (int) ($_GET['dnu'] ?? 0)])); header('Location: sprava.php' . ($q ? "?$q" : ''), true, 303); exit; }
const CASTI = ['' => 'Přehled', 'objednavky' => 'Objednávky', 'zbozi' => 'Zboží', 'firma' => 'Firma', 'zpusoby' => 'Doprava a platba', 'posta' => 'E-maily a účet', 'provoz' => 'Ostrý provoz'];
function cast(): string { $s = $_GET['s'] ?? ''; return is_string($s) && isset(CASTI[$s]) ? $s : ''; }
/** Text z formuláře. Podstrčené pole místo textu bere jako prázdné. */
function vstup(string $k): string { return is_string($_POST[$k] ?? null) ? $_POST[$k] : ''; }
/** Odeslaný formulář jen s texty a jednoúrovňovými poli textů, aby šel bezpečně vrátit do stránky. */
function odeslane(): array {
    $o = []; foreach ($_POST as $k => $x) if (is_string($x)) $o[$k] = $x; elseif (is_array($x) && in_array($k, ['cena', 'akce', 'sklad', 'nadpis', 'text'], true)) $o[$k] = array_filter($x, 'is_string');
    unset($o['csrf'], $o['heslo'], $o['kod'], $o['ares']); return $o;
}
/** Prohlížeč, ze kterého se už správce jednou přihlásil. Společný zámek se ho netýká a přežije v něm rozepsaný formulář. */
function znamka(array $u): string { return hash_hmac('sha256', 'znamy', $u['heslo'] . $u['verze']); }
function znamy(array $u): bool { return $u['heslo'] !== '' && is_string($_COOKIE['bilezbozi_znam'] ?? null) && hash_equals(znamka($u), $_COOKIE['bilezbozi_znam']); }
/** Započítá pokus o přihlášení. Adresu ukládá jen jako otisk, zámek pro jednoho nezavře správu ostatním. */
function smiZkusit(bool $znamy): bool {
    $ok = false;
    zmen('pokusy', ['klic' => bin2hex(random_bytes(16)), 'kdo' => [], 'vse' => [0, 0]], function ($z) use (&$ok, $znamy) {
        $ted = time(); $z['kdo'] = array_filter($z['kdo'], function ($x) use ($ted) { return $x[1] > $ted; }); if ($z['vse'][1] <= $ted) $z['vse'] = [0, $ted + ZAMEK];
        $k = $znamy ? 'znamy' : otiskAdresy($z['klic']); $x = $z['kdo'][$k] ?? [0, $ted + ZAMEK];   // cizí pokusy nezamknou správce, který už se tu jednou přihlásil
        $ok = $x[0] < POKUSU && ($znamy || $z['vse'][0] < POKUSU_VSECH);
        if ($ok) { $x[0]++; $z['vse'][0]++; $z['kdo'][$k] = $x; } return $z;
    });
    return $ok;
}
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
        $k = $odtud && znamy($ucet) && in_array($co, ['zbozi', 'firma', 'posta', 'zpusoby', 'prijata'], true) ? odeslane() : null;
        if ($k && strlen(serialize($k)) < 100000) { $_SESSION['koncept'] = [kdeJsem(), $k]; zpet($prihlasen ? '' : 'Přihlášení vypršelo a změny se neuložily. Po přihlášení je najdete ve formuláři.', true); }
        zpet('Stránka byla otevřená moc dlouho, nic se neuložilo. Zkuste to znovu.', true);
    }
    if ($co === 'zalozit' || $co === 'prihlasit') {
        if (!smiZkusit(znamy($ucet))) zpet('Příliš mnoho pokusů. Zkuste to za 15 minut.', true);
        $heslo = vstup('heslo');
        if ($co === 'zalozit') {
            if ($ucet['heslo']) zpet('Heslo už je nastavené.', true);
            if (!password_verify(str_replace(' ', '', vstup('kod')), KOD)) zpet('Zakládací kód nesouhlasí.', true);
            if (mb_strlen($heslo) < 12 || strlen($heslo) > 72) zpet('Heslo musí mít aspoň 12 znaků a nejvýš 72 bajtů.', true);
            $ucet = ['heslo' => password_hash($heslo, PASSWORD_DEFAULT), 'verze' => bin2hex(random_bytes(8))];
            if (!pis('spravce', $ucet)) zpet('Heslo se nepodařilo uložit. Složka data/ musí jít zapisovat.', true);
        } elseif (!$ucet['heslo'] || !password_verify($heslo, $ucet['heslo'])) zpet('Heslo nesouhlasí.', true);
        zmen('pokusy', ['klic' => '', 'kdo' => [], 'vse' => [0, 0]], function ($z) { unset($z['kdo'][otiskAdresy($z['klic'])], $z['kdo']['znamy']); return $z; }); session_regenerate_id(true); $_SESSION['verze'] = $ucet['verze']; $_SESSION['csrf'] = bin2hex(random_bytes(16));
        setcookie('bilezbozi_znam', znamka($ucet), ['expires' => time() + 90 * 86400, 'path' => '/', 'secure' => jeHttps() && !getenv('BILEZBOZI_DOMENA'), 'httponly' => true, 'samesite' => 'Strict']); zpet();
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
        else {
            // pod zámkem nastavení, aby se firma nedala prohodit ve chvíli, kdy se web spouští
            $ok = false; zmenNastaveni(function ($ted) use ($n, $f, &$ok) { $ok = $ted['ostry'] === $n['ostry'] && pis('firma', $f); return $ted; });
            $ok ? zpet($n['ostry'] ? 'Údaje o firmě jsou uložené a na webu.' : 'Údaje o firmě jsou uložené.') : zpet('Uložení se nepovedlo, zkuste to znovu.', true);
        }
    }
    elseif ($co === 'posta') {
        [$p, $chyby] = ctiPostu();
        if (!$chyby && nastaveni()['ostry'] && $p['ucet'] === '' && podleId(obchod()['platba'], 'prevod')) $chyby['ucet'] = 'Web běží naostro a bez čísla účtu by zákazník převodem nezaplatil.';
        if ($chyby) { $rozepsane = odeslane(); $_SESSION['hlaska'] = ['Nic se neuložilo. Opravte označená pole.', true]; }
        else zmen('posta', [], function ($x) use ($p) { return $p + $x; }) ? zpet('Účet a texty e-mailů jsou uložené.') : zpet('Uložení se nepovedlo.', true);
    }
    elseif ($co === 'zpusoby') {
        [$z, $chyby] = ctiZpusoby();
        if ($chyby) { $rozepsane = odeslane(); $_SESSION['hlaska'] = ['Nic se neuložilo. Opravte označená pole.', true]; }
        else zmen('zpusoby', [], function () use ($z) { return $z; }) ? zpet('Doprava a platba jsou uložené, na webu to platí hned.') : zpet('Uložení se nepovedlo.', true);
    }
    elseif ($co === 'zkouska') zpet(...zkusMail(vstup('druh'), vstup('zpusob'), trim(vstup('komu'))));
    elseif ($co === 'prijata') {
        $o = ctiObjednavku(is_string($_GET['p'] ?? null) ? $_GET['p'] : '');
        if (!$o || !in_array($o['stav'], ['nova', 'prijata'], true) || vstup('byl') !== $o['stav']) zpet('Objednávku mezitím někdo změnil, podívejte se na její stav.', true);
        [$dopis, $chyby] = ctiDopis($o);
        if ($chyby || vstup('nahled') === '1') { $rozepsane = odeslane(); $_SESSION['hlaska'] = $chyby ? ['Nic se neposlalo. Opravte označená pole.', true] : ['Tohle je náhled, zákazníkovi se zatím nic neposlalo.', false]; }
        else zpet(...zmenStav($o['cislo'], 'prijata', $dopis));
    }
    elseif (in_array($co, ['odeslana', 'zrusena', 'zaplaceno', 'znovu', 'smazat'], true)) zpet(...zmenStav(is_string($_GET['p'] ?? null) ? $_GET['p'] : '', $co));
    elseif ($co === 'adresa') { if (jeHttps() && !docasna()) zmenNastaveni(function ($n) { $n['adresa'] = adresaWebu(); return $n; }) ? zpet('Vyhledávače a srovnávače teď dostávají adresu ' . adresaWebu() . '.') : zpet('Uložení se nepovedlo.', true); zpet(); }
    elseif ($co === 'nahled') { $_SESSION['nahled'] = 1; header('Location: index.html', true, 303); exit; }
    elseif ($co === 'spustit') { $ch = spust(); unset($_SESSION['nahled']); $ch ? zpet($ch, true) : zpet('Web běží v ostrém provozu.'); }
    elseif ($co === 'ukazka') { zmenNastaveni(function ($n) { $n['ostry'] = false; $n['nabidka'] = $n['pred'] ?? $n['nabidka']; unset($n['pred']); return $n; }) ? zpet('Web je zase označený jako ukázka. ' . (nastaveni()['nabidka'] ? 'Nabídka zůstává vidět, skryjete ji v Přehledu.' : 'Nabídka je zase skrytá, jako před spuštěním.')) : zpet('Uložení se nepovedlo.', true); }
    else zpet();
}
$cast = cast(); uklidFrontu();
// správa otevřená odjinud, než kde web běží: adresu pro vyhledávače přepíše jen správce tlačítkem
if ($prihlasen && is_string($_GET['mail'] ?? null)) ukazMail($_GET['mail']);
$jinde = $prihlasen && jeHttps() && !docasna() && ($n = nastaveni())['ostry'] && $n['adresa'] !== adresaWebu() ? $n['adresa'] : '';
if ($prihlasen && !$rozepsane && ($_SESSION['koncept'][0] ?? '') === kdeJsem()) { $rozepsane = $_SESSION['koncept'][1]; unset($_SESSION['koncept']); $_SESSION['hlaska'] = ['Tyhle změny ještě nejsou uložené, přihlášení mezitím vypršelo. Zkontrolujte je a uložte.', true]; }
unset($_SESSION['nahled']);   // návrat do správy náhled ukončí
$hlaska = $_SESSION['hlaska'] ?? null; unset($_SESSION['hlaska']);
$csrf = '<input type="hidden" name="csrf" value="' . e($_SESSION['csrf']) . '">';

function navstevnost(int $dnu): array {
    $r = ['dny' => [], 'zobrazeni' => 0, 'lide' => 0, 'stranky' => [], 'odkud' => [], 'zarizeni' => [], 'kroky' => [], 'navstevy' => []];
    for ($i = 0; $i < $dnu; $i++) {
        $den = date('Y-m-d', strtotime("-$i days")); $l = []; $zob = 0;
        $h = @fopen(DATA . "/navstevy-$den.php", 'r');
        if ($h) { fgets($h);
            while (($x = fgets($h)) !== false) {
                $p = explode("\t", rtrim($x, "\n")); if (count($p) !== 6) continue;
                [$cas, $kdo, $s, $u, $o, $z] = $p;
                if (!isset($r['navstevy']["$den $kdo"]) && count($r['navstevy']) >= 8000) continue;   // záplava návštěv nesmí shodit správu
                $n = &$r['navstevy']["$den $kdo"]; $n = $n ?? ['den' => $den, 'od' => $cas, 'odkud' => '', 'zarizeni' => $z, 'stranky' => [], 'kroky' => []];
                $n['do'] = $cas; if ($n['odkud'] === '') $n['odkud'] = $o; if ($u === 'zobrazeni') $n['stranky'][$s] = 1; else $n['kroky'][$u] = 1; unset($n);
                if ($u === 'zobrazeni') {
                    $zob++; $r['stranky'][$s] = ($r['stranky'][$s] ?? 0) + 1;
                    if (!isset($l[$kdo])) { $l[$kdo] = 1; $r['zarizeni'][$z] = ($r['zarizeni'][$z] ?? 0) + 1; }
                    if ($s === 'kosik.html') $r['kroky']['kosik']["$den$kdo"] = 1; if ($s === 'pokladna.html') $r['kroky']['pokladna']["$den$kdo"] = 1;
                } else $r['kroky'][$u]["$den$kdo"] = 1;
            } fclose($h); }
        $r['dny'][$den] = [count($l), $zob]; $r['lide'] += count($l); $r['zobrazeni'] += $zob;
    }
    foreach ($r['navstevy'] as $n) { $z = zdroj($n['odkud']); $x = $r['odkud'][$z] ?? [0, 0]; $r['odkud'][$z] = [$x[0] + 1, $x[1] + (isset($n['kroky']['do-kosiku']) ? 1 : 0)]; }
    foreach (['stranky', 'odkud', 'zarizeni'] as $k) arsort($r[$k]);
    usort($r['navstevy'], function ($a, $b) { return [$b['den'], $b['do']] <=> [$a['den'], $a['do']]; });
    return $r;
}
/** Srozumitelné jméno zdroje návštěvy. */
function zdroj(string $h): string {
    if ($h === '') return 'Přímo nebo neznámý zdroj';
    if (strncmp($h, 'kampan.', 7) === 0) return 'Označený odkaz: ' . substr($h, 7);
    foreach (['google' => 'Google', 'seznam' => 'Seznam', 'bing' => 'Bing', 'duckduckgo' => 'DuckDuckGo', 'facebook' => 'Facebook', 'instagram' => 'Instagram', 'tiktok' => 'TikTok', 'youtube' => 'YouTube', 'heureka' => 'Heureka', 'zbozi' => 'Zboží.cz', 'chatgpt' => 'ChatGPT', 'aukro' => 'Aukro'] as $k => $n) if (preg_match("/(^|\\.)$k\\.[a-z.]{2,6}$/D", $h)) return $n;
    return $h === 't.co' || $h === 'x.com' ? 'X (Twitter)' : (string) preg_replace('/^(www|m)\\./', '', $h);
}
function tabulka(string $nadpis, string $a, string $b, array $d, string $prazdno): string {
    $o = '<section><h2>' . e($nadpis) . '</h2>'; if (!$d) return $o . '<p class="nic">' . e($prazdno) . '</p></section>';
    $o .= '<table><thead><tr><th scope="col">' . e($a) . '</th><th scope="col">' . e($b) . '</th></tr></thead><tbody>';
    foreach ($d as [$x, $y]) $o .= '<tr><td>' . $x . '</td><td>' . cislo($y) . '</td></tr>';
    return $o . '</tbody></table></section>';
}
?><!doctype html>
<html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title><?= $prihlasen ? e(CASTI[$cast]) . ' | ' : '' ?>Správa | Elektrodům</title>
<link rel="icon" href="assets/img/znacka.svg"><link rel="stylesheet" href="assets/css/base.css"><link rel="stylesheet" href="assets/css/sprava.css"></head><body>
<?php if (!$prihlasen): $zakladam = !$ucet['heslo']; ?>
<main class="sp-vstup"><img src="assets/img/znacka.svg" width="36" height="50" alt=""><h1><?= $zakladam ? 'Nastavit správu' : 'Správa obchodu' ?></h1>
<?php if ($hlaska): ?><p class="sp-hl<?= $hlaska[1] ? ' zle' : '' ?>" role="status"><?= e($hlaska[0]) ?></p><?php endif ?>
<form method="post"><?= $csrf ?><input type="hidden" name="co" value="<?= $zakladam ? 'zalozit' : 'prihlasit' ?>">
<?php if ($zakladam): ?><div class="pole"><label for="kod">Zakládací kód</label><input id="kod" name="kod" required autocomplete="off" spellcheck="false" autocapitalize="off"></div><?php endif ?>
<div class="pole"><label for="heslo"><?= $zakladam ? 'Nové heslo, aspoň 12 znaků' : 'Heslo' ?></label><input id="heslo" name="heslo" type="password" required<?= $zakladam ? ' minlength="12"' : '' ?> autocomplete="<?= $zakladam ? 'new-password' : 'current-password' ?>"></div>
<button class="tl"><?= $zakladam ? 'Uložit heslo' : 'Přihlásit se' ?></button></form><p><a href="index.html">Zpět na web</a></p></main>
<?php else:
    $n = nastaveni(); $novych = count(array_filter(objednavky(), function ($o) { return $o['stav'] === 'nova'; })); $k = katalog(); $dnu = in_array((int) ($_GET['dnu'] ?? 7), [1, 7, 30], true) ? (int) ($_GET['dnu'] ?? 7) : 7; $s = navstevnost($cast === '' ? $dnu : 0);
    $nazvy = []; foreach ($k as $p) $nazvy[$p['slug'] . '.html'] = $p['nazev'];
    $nazev = function (string $f) use ($nazvy): string { if (isset($nazvy[$f])) return $nazvy[$f]; if ($f === 'index.html') return 'Úvodní stránka'; $h = (string) @file_get_contents(UKAZKA . "/$f", false, null, 0, 4000); return preg_match('~<title>(.*?)(?: \||</title>)~', $h, $m) ? html_entity_decode($m[1], ENT_QUOTES, 'UTF-8') : $f; };
    $prod = $str = []; foreach ($s['stranky'] as $f => $x) { $r = ['<a href="' . e($f) . '">' . e($nazev($f)) . '</a>', $x]; if (isset($nazvy[$f])) $prod[] = $r; else $str[] = $r; }
    $dvojice = function (array $a): array { $o = []; foreach ($a as $x => $y) $o[] = [e($x), $y]; return $o; };
    $kr = function (string $x) use ($s): int { return count($s['kroky'][$x] ?? []); };
    $videt = count($k) - count(array_intersect(array_column($k, 'slug'), $n['skryte']));
?>
<header class="sp-hlava"><div class="obal"><strong>Elektrodům, správa</strong><a href="index.html">Prohlédnout web</a><form method="post"><?= $csrf ?><input type="hidden" name="co" value="odhlasit"><button class="sp-text">Odhlásit se</button></form></div>
<nav class="obal sp-zal" aria-label="Části správy"><?php foreach (CASTI as $id => $t): ?><a href="sprava.php<?= $id ? "?s=$id" : '' ?>"<?= $id === $cast ? ' aria-current="page"' : '' ?>><?= $t ?><?= $id === 'objednavky' && $novych ? '<b>' . $novych . '<span class="vh"> čeká na potvrzení</span></b>' : '' ?></a><?php endforeach ?></nav></header>
<main class="obal sp">
<?php if ($hlaska): ?><p class="sp-hl<?= $hlaska[1] ? ' zle' : '' ?>" role="status"><?= e($hlaska[0]) ?></p><?php endif ?>
<?php if ($jinde): ?><form method="post" class="sp-hl zle"><?= $csrf ?><input type="hidden" name="co" value="adresa"><p>Vyhledávače a srovnávače mají adresu <?= e($jinde) ?>, správu ale máte otevřenou na <?= e(adresaWebu()) ?>.</p><button class="tl">Používat <?= e(domena()) ?></button></form><?php endif ?>
<?php if ($cast === 'zbozi'): castZbozi($csrf); elseif ($cast === 'firma'): castFirma($csrf); elseif ($cast === 'provoz'): castProvoz($csrf); elseif ($cast === 'objednavky'): castObjednavky($csrf); elseif ($cast === 'posta'): castPosta($csrf); elseif ($cast === 'zpusoby'): castZpusoby($csrf); else: ?>
<section class="sp-stav plocha"><div><h1><?= $n['nabidka'] ? 'Nabídka je na webu vidět' : 'Nabídka je skrytá' ?></h1><p><?= $n['nabidka'] ? "Návštěvníci vidí $videt z " . count($k) . ' produktů.' : 'Návštěvníci místo produktů vidí stránku, že se nabídka připravuje. Vy po přihlášení vidíte celý obchod.' ?></p></div>
<form method="post"><?= $csrf ?><input type="hidden" name="co" value="nabidka"><input type="hidden" name="stav" value="<?= $n['nabidka'] ? 'ne' : 'ano' ?>"><button class="tl tl-lim"><?= $n['nabidka'] ? 'Skrýt nabídku' : 'Zobrazit nabídku' ?></button></form></section>
<div class="sp-nadpis"><h2 class="sp-velky">Návštěvnost</h2><nav aria-label="Období"><?php foreach ([1 => 'Dnes', 7 => '7 dní', 30 => '30 dní'] as $d => $t): ?><a href="?dnu=<?= $d ?>"<?= $d === $dnu ? ' aria-current="true"' : '' ?>><?= $t ?></a><?php endforeach ?></nav></div>
<dl class="sp-cisla"><div><dt>Návštěvníci</dt><dd><?= cislo($s['lide']) ?></dd></div><div><dt>Zobrazené stránky</dt><dd><?= cislo($s['zobrazeni']) ?></dd></div><div><dt>Přidali do košíku</dt><dd><?= cislo($kr('do-kosiku')) ?></dd></div><div><dt>Otevřeli pokladnu</dt><dd><?= cislo($kr('pokladna')) ?></dd></div><div><dt>Došli na konec</dt><dd><?= cislo($kr('pokladna-konec')) ?></dd></div></dl>
<p class="nic">Kdo přijde ve dvou dnech, počítá se dvakrát. Vaše vlastní návštěvy po přihlášení se nepočítají.</p>
<div class="sp-mriz">
<?= tabulka('Na jaké produkty se dívají', 'Produkt', 'Zobrazení', array_slice($prod, 0, 15), 'Zatím si nikdo žádný produkt neotevřel.') ?>
<?= tabulka('Ostatní stránky', 'Stránka', 'Zobrazení', array_slice($str, 0, 15), 'Zatím žádná návštěva.') ?>
<section><h2>Odkud přišli</h2><?php if (!$s['odkud']): ?><p class="nic">Zatím žádná návštěva.</p><?php else: ?><table class="sp-odkud"><thead><tr><th scope="col">Zdroj</th><th scope="col">Návštěvníci</th><th scope="col">Do košíku</th></tr></thead><tbody><?php foreach (array_slice($s['odkud'], 0, 12) as $z => $x): ?><tr><td><?= e($z) ?></td><td><?= cislo($x[0]) ?></td><td><?= cislo($x[1]) ?></td></tr><?php endforeach ?></tbody></table><?php endif ?></section>
<?= tabulka('Na čem si web prohlížejí', 'Zařízení', 'Návštěvníci', $dvojice($s['zarizeni']), 'Zatím žádná návštěva.') ?>
</div>
<section class="sp-nav"><h2>Poslední návštěvy</h2><?php if (!$s['navstevy']): ?><p class="nic">Zatím žádná návštěva.</p><?php else: ?><ol><?php foreach (array_slice($s['navstevy'], 0, 30) as $x):
    $den = $x['den'] === date('Y-m-d') ? 'dnes' : ($x['den'] === date('Y-m-d', strtotime('-1 day')) ? 'včera' : date('j. n.', strtotime($x['den'])));
    $kam = array_map($nazev, array_slice(array_keys($x['stranky']), 0, 8)); $dal = count($x['stranky']) - count($kam);
    $krok = isset($x['kroky']['pokladna-konec']) ? 'došli na konec pokladny' : (isset($x['stranky']['pokladna.html']) ? 'otevřeli pokladnu' : (isset($x['kroky']['do-kosiku']) ? 'přidali do košíku' : '')); ?>
<li><p><strong><?= e(zdroj($x['odkud'])) ?></strong><span><?= e($den . ' ' . $x['od'] . ($x['do'] === $x['od'] ? '' : '–' . $x['do']) . ', ' . $x['zarizeni']) ?></span></p><p><?= e(implode(', ', $kam)) . ($dal > 0 ? " a další ($dal)" : '') ?><?= $krok ? ' <b>' . e($krok) . '</b>' : '' ?></p></li><?php endforeach ?></ol>
<p class="nic">Kdo webu zdroj neprozradí nebo adresu napíše ručně, je jako „Přímo“. Odkaz na leták nebo inzerát si označíte tak, že za adresu přidáte <code>?utm_source=letak</code>.</p><?php endif ?></section>
<?php if ($dnu > 1): ?><section><h2>Po dnech</h2><table class="sp-dny"><thead><tr><th scope="col">Den</th><th scope="col">Návštěvníci</th><th scope="col">Stránky</th></tr></thead><tbody><?php foreach ($s['dny'] as $d => $x): ?><tr><td><?= date('j. n. Y', strtotime($d)) ?></td><td><?= cislo($x[0]) ?></td><td><?= cislo($x[1]) ?></td></tr><?php endforeach ?></tbody></table></section><?php endif ?>
<?php endif ?>
</main><?php endif ?></body></html>
