<?php
/* Společné pro bránu, počítadlo a správu. Data leží v data/, jako .php, aby je nešlo stáhnout ani bez .htaccess. */
declare(strict_types=1);
date_default_timezone_set('Europe/Prague'); ini_set('display_errors', '0'); ini_set('log_errors', '1');
define('DATA', getenv('BILEZBOZI_DATA') ?: __DIR__ . '/data');
const ZAVORA = "<?php exit; ?>\n";
const UCHOVAT_DNU = 90;

function cti(string $nazev, array $vychozi): array {
    $s = @file_get_contents(DATA . "/$nazev.php");
    if ($s === false) return $vychozi;
    $d = json_decode(substr($s, strlen(ZAVORA)), true);
    return is_array($d) ? $d + $vychozi : $vychozi;
}
function pis(string $nazev, array $d): bool {
    $t = DATA . "/$nazev." . bin2hex(random_bytes(4)) . '.tmp.php';
    return file_put_contents($t, ZAVORA . json_encode($d, JSON_UNESCAPED_UNICODE), LOCK_EX) !== false && rename($t, DATA . "/$nazev.php");
}
/** Načte, upraví a uloží pod zámkem, aby si dva souběžné zápisy nepřepsaly změny. */
function zmen(string $nazev, array $vychozi, callable $uprav): bool {
    $z = @fopen(DATA . "/$nazev.zamek.php", 'c'); if (!$z || !flock($z, LOCK_EX)) return false;
    $ok = pis($nazev, $uprav(cti($nazev, $vychozi))); flock($z, LOCK_UN); fclose($z);
    return $ok;
}
function zmenNastaveni(callable $uprav): bool { return zmen('nastaveni', nastaveni(), $uprav); }
/** Bez uloženého nastavení je nabídka skrytá a web je ukázka. */
function nastaveni(): array { return cti('nastaveni', ['nabidka' => false, 'skryte' => [], 'ostry' => false, 'adresa' => '', 'od' => '']); }

function relace(): void {
    ini_set('session.gc_maxlifetime', '28800'); session_name('bilezbozi_sprava');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']) || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https', 'httponly' => true, 'samesite' => 'Strict']);
    if (!is_string($_COOKIE['bilezbozi_sprava'] ?? '') || !preg_match('/^[A-Za-z0-9,-]{0,128}$/D', $_COOKIE['bilezbozi_sprava'] ?? '')) { unset($_COOKIE['bilezbozi_sprava']); session_id(bin2hex(random_bytes(16))); }
    session_start();
}
/** Je to přihlášený správce? Návštěvníkovi se relace nezakládá, žádné cookie nedostane. */
function jeSpravce(): bool { return stavSpravce()[0]; }
/** @return array{0:bool,1:bool} přihlášený správce, prohlíží si náhled ostrého webu */
function stavSpravce(): array {
    if (!is_string($_COOKIE['bilezbozi_sprava'] ?? null) || !preg_match('/^[A-Za-z0-9,-]{1,128}$/D', $_COOKIE['bilezbozi_sprava'])) return [false, false];
    relace(); $ano = ($_SESSION['verze'] ?? '') !== '' && $_SESSION['verze'] === (cti('spravce', ['verze' => ''])['verze']);
    $nahled = $ano && !empty($_SESSION['nahled']);
    session_write_close();
    return [$ano, $nahled];
}

/* ---------- zboží ---------- */
/** @return array<int,array> produkty tak, jak jsou sestavené, bez úprav ze správy */
function katalogPuvodni(): array {
    static $k = null;
    if ($k === null) { $r = strtok((string) file_get_contents(__DIR__ . '/assets/js/katalog.js'), "\n"); $k = json_decode(substr($r, strlen('window.KATALOG='), -1), true) ?: []; }
    return $k;
}
/** Úpravy ze správy: {slug: {claim, texty: {klíč: text|[nadpis, text]}, v: {id varianty: [cena, výprodejová cena, sklad]}}} */
function upravy(): array { return cti('upravy', []); }
/** @return array<int,array> produkty s úpravami. V ostrém obchodě výprodej neběží, prodává se za běžnou cenu. */
function katalog(bool $ostry = false): array {
    $u = upravy(); $k = katalogPuvodni();
    foreach ($k as &$p) {
        $m = $u[$p['slug']] ?? []; $ceny = false;
        if (isset($m['claim'])) $p['claim'] = $m['claim'];
        foreach ($p['varianty'] as &$v) {
            if (isset($m['v'][$v['id']])) { [$c, $a, $s] = $m['v'][$v['id']]; $ceny = $ceny || $c !== $v['cena'] || $a !== $v['akce']; $v['cena'] = $c; $v['akce'] = $a; $v['sklad'] = $s; }
            if ($ostry) $v['akce'] = $v['cena'];
        }
        unset($v);
        if ($ostry) $p['sleva'] = 0;
        elseif ($ceny) {
            foreach ($p['varianty'] as &$v) $v['sleva'] = (int) floor(100 - 100 * $v['akce'] / $v['cena'] + 0.001);
            unset($v); $p['sleva'] = max(array_column($p['varianty'], 'sleva'));
        }
    }
    return $k;
}
/** Nejlevnější varianta podle běžné ceny, nebo podle výprodejové ('akce'). Nemusí to být tatáž. */
function nejlevnejsi(array $p, string $co = 'cena'): array { $n = null; foreach ($p['varianty'] as $v) if (!$n || $v[$co] < $n[$co]) $n = $v; return $n; }
function zlevneno(array $p): bool { foreach ($p['varianty'] as $v) if ($v['akce'] < $v['cena']) return true; return false; }

/* ---------- firma ---------- */
const DNY = ['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'];
function firma(): array { return cti('firma', ['firma' => '', 'ico' => '', 'dic' => '', 'ulice' => '', 'mesto' => '', 'psc' => '', 'zapis' => '', 'email' => '', 'telefon' => '', 'prodejna' => '', 'hod' => ['', '', '', '', '', '', '']]); }
/** Sousední dny se stejnou otevírací dobou spojí: po–pá 9–18, so 9–13 */
function hodiny(array $hod): string {
    $o = [];
    for ($i = 0; $i < 7; $i++) {
        if ($hod[$i] === '') continue;
        $j = $i; while ($j < 6 && $hod[$j + 1] === $hod[$i]) $j++;
        $o[] = DNY[$i] . ($j > $i ? '–' . DNY[$j] : '') . ' ' . $hod[$i]; $i = $j;
    }
    return implode(', ', $o);
}
/** Doplní do ostré podoby stránky údaje firmy. Co chybí, je v náhledu vidět v hranatých závorkách. */
function doplnFirmu(string $html, array $f): string {
    $h = function (string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); };
    $chybi = ['firma' => 'název firmy', 'ico' => 'IČO', 'ulice' => 'ulice', 'mesto' => 'město', 'psc' => 'PSČ', 'zapis' => 'zápis v rejstříku', 'email' => 'e-mail', 'telefon' => 'telefon', 'hodiny' => 'otevírací doba'];
    $t = $f; unset($t['hod']); $t['hodiny'] = hodiny($f['hod']); $sidlo = trim($f['ulice'] . ', ' . $f['psc'] . ' ' . $f['mesto'], ' ,');
    $t['prodejna'] = $f['prodejna'] ?: ($sidlo ?: '[doplňte: sídlo]');
    foreach ($chybi as $k => $n) if ($t[$k] === '') $t[$k] = "[doplňte: $n]";
    $html = str_replace(['tel:⟦telefon⟧', '⟦, dic⟧', '⟦dic nebo ne⟧'], ['tel:' . $h(preg_replace('/[^+\d]/', '', $f['telefon'])), $f['dic'] ? ', DIČ ' . $h($f['dic']) : '', $f['dic'] ? $h($f['dic']) : 'nejsme plátci DPH'], $html);
    $html = preg_replace_callback('/⟦dph\?([^|⟧]*)\|([^⟧]*)⟧/u', function ($m) use ($f) { return $f['dic'] ? $m[1] : $m[2]; }, $html);
    foreach ($f['hod'] as $i => $x) $html = str_replace("⟦hod{$i}⟧", $x === '' ? 'zavřeno' : $h($x), $html);
    foreach ($t as $k => $x) $html = str_replace("⟦{$k}⟧", $h($x), $html);
    return $html;
}
