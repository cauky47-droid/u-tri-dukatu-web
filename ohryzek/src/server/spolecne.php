<?php
/* Společné pro bránu, počítadlo a správu. Data leží v data/, jako .php, aby je nešlo stáhnout ani bez .htaccess. */
declare(strict_types=1);
date_default_timezone_set('Europe/Prague'); ini_set('display_errors', '0'); ini_set('log_errors', '1');
define('DATA', getenv('OHRYZEK_DATA') ?: __DIR__ . '/data');
// Hosting, který hotové .html vydává mimo bránu (VEDOS), má stránky ukázky v zamčené složce ukazka/, viz balicek.mjs. Jinde leží v kořeni.
define('UKAZKA', is_dir(__DIR__ . '/ukazka') ? __DIR__ . '/ukazka' : __DIR__);
define('KATALOG_JS', is_file(UKAZKA . '/katalog.js') ? UKAZKA . '/katalog.js' : __DIR__ . '/assets/js/katalog.js');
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
function nastaveni(): array { $n = cti('nastaveni', ['nabidka' => false, 'skryte' => [], 'ostry' => false, 'adresa' => '', 'od' => '']); if (staraKopie()) $n['ostry'] = false; return $n; }
/** Obchod se spouští jen na ohryzkarna.cz. Starší kopie na zkušebním hostingu zůstává ukázkou, i kdyby ji někdo zapnul. */
function staraKopie(): bool { return (bool) preg_match('/(^|\.)byethost7\.com(:\d+)?$/i', $_SERVER['HTTP_HOST'] ?? ''); }

function relace(): void {
    ini_set('session.gc_maxlifetime', '28800'); session_name('ohryzek_sprava');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']) || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https', 'httponly' => true, 'samesite' => 'Strict']);
    if (!is_string($_COOKIE['ohryzek_sprava'] ?? '') || !preg_match('/^[A-Za-z0-9,-]{0,128}$/D', $_COOKIE['ohryzek_sprava'] ?? '')) { unset($_COOKIE['ohryzek_sprava']); session_id(bin2hex(random_bytes(16))); }
    session_start();
}
/** Je to přihlášený správce? Návštěvníkovi se relace nezakládá, žádné cookie nedostane. */
function jeSpravce(): bool { return stavSpravce()[0]; }
/** @return array{0:bool,1:bool} přihlášený správce, prohlíží si náhled ostrého webu */
function stavSpravce(): array {
    if (!is_string($_COOKIE['ohryzek_sprava'] ?? null) || !preg_match('/^[A-Za-z0-9,-]{1,128}$/D', $_COOKIE['ohryzek_sprava'])) return [false, false];
    relace(); $ano = ($_SESSION['verze'] ?? '') !== '' && $_SESSION['verze'] === (cti('spravce', ['verze' => ''])['verze']);
    $nahled = $ano && !empty($_SESSION['nahled']);
    session_write_close();
    return [$ano, $nahled];
}

/* ---------- zboží ---------- */
/** @return array<int,array> produkty tak, jak jsou sestavené, bez úprav ze správy */
function katalogPuvodni(): array {
    static $k = null;
    if ($k === null) { $r = strtok((string) file_get_contents(KATALOG_JS), "\n"); $k = json_decode(substr($r, strlen('window.KATALOG='), -1), true) ?: []; }
    return $k;
}
/** Úpravy ze správy: {slug: {claim, texty: {klíč: text|[nadpis, text]}, v: {id varianty: [cena, výprodejová cena, sklad]}}}. Hodnota null znamená beze změny. */
function upravy(): array { return cti('upravy', []); }
/** Kusy prodané přes web: {id varianty: kusy}. Odečítají se od skladu z katalogu nebo ze správy, ať je prodej nepřepíše a naopak. */
function prodano(): array { return cti('prodano', []); }
/** @return array<int,array> produkty s úpravami. V ostrém obchodě výprodej neběží, prodává se za běžnou cenu. */
function katalog(bool $ostry = false): array {
    $u = upravy(); $k = katalogPuvodni(); $prodano = prodano();
    foreach ($k as &$p) {
        $m = $u[$p['slug']] ?? []; $ceny = false;
        if (isset($m['claim'])) $p['claim'] = $m['claim'];
        foreach ($p['varianty'] as &$v) {
            if (isset($m['v'][$v['id']])) { [$c, $a, $s] = $m['v'][$v['id']]; $c = $c ?? $v['cena']; $a = $a ?? $v['akce']; $s = $s ?? $v['sklad']; $ceny = $ceny || $c !== $v['cena'] || $a !== $v['akce']; $v['cena'] = $c; $v['akce'] = $a; $v['sklad'] = $s; }
            $v['sklad'] = max(0, $v['sklad'] - ($prodano[$v['id']] ?? 0));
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
/** Dopravci na výběr ve správě: [jméno, kódy pro Heureku, kód pro Zboží.cz, mapa výdejních míst]. První je výchozí. */
const DOPRAVCI = [
    'box' => ['zasilkovna' => ['Zásilkovna', ['ZASILKOVNA', 'Z_BOX'], 'ZASILKOVNA', 'https://www.zasilkovna.cz/pobocky'], 'balikovna' => ['Balíkovna', ['BALIKOVNA_DEPOTAPI', 'BALIKOVNA_BOX'], 'CESKA_POSTA_BALIKOVNA', 'https://www.balikovna.cz/'],
        'ppl' => ['PPL', ['PPL_PARCELSHOP', 'PPL_PARCELBOX'], 'PPL_PARCELSHOP', 'https://www.ppl.cz/mapa-vydejnich-mist'], 'dpd' => ['DPD Pickup', ['DPD_PICKUP', 'DPD_BOX'], 'DPD_PICKUP', 'https://pickup.dpd.cz/']],
    'kuryr' => ['ppl' => ['PPL', ['PPL'], 'PPL', ''], 'dpd' => ['DPD', ['DPD'], 'DPD', ''], 'gls' => ['GLS', ['GLS'], 'GLS', ''], 'posta' => ['Česká pošta', ['CESKA_POSTA'], 'CESKA_POSTA', ''], 'zasilkovna' => ['Zásilkovna', ['ZASILKOVNA_NA_ADRESU'], 'ZASILKOVNA_NA_ADRESU', '']],
];
/** Kdo danou dopravu veze podle správy. */
function dopravce(string $id): ?array { $v = DOPRAVCI[$id] ?? null; return $v ? $v[zpusoby()['dopravce'][$id] ?? ''] ?? reset($v) : null; }
const DNY = ['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'];
function firma(): array { return cti('firma', ['firma' => '', 'ico' => '', 'dic' => '', 'ulice' => '', 'mesto' => '', 'psc' => '', 'zapis' => '', 'email' => 'obchod@ohryzkarna.cz', 'telefon' => '', 'prodejna' => '', 'hod' => ['', '', '', '', '', '', '']]); }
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
    $t = $f; unset($t['hod']); $t['hodiny'] = hodiny($f['hod']); $t['psc'] = str_replace(' ', "\u{a0}", $f['psc']); $sidlo = trim($f['ulice'] . ', ' . $t['psc'] . ' ' . $f['mesto'], ' ,');
    $t['prodejna'] = $f['prodejna'] ?: ($sidlo ?: '[doplňte: sídlo]');
    foreach ($chybi as $k => $n) if ($t[$k] === '') $t[$k] = "[doplňte: $n]";
    $html = str_replace(['tel:⟦telefon⟧', '⟦, dic⟧', '⟦dic nebo ne⟧'], ['tel:' . $h(preg_replace('/[^+\d]/', '', $f['telefon'])), $f['dic'] ? ', DIČ ' . $h($f['dic']) : '', $f['dic'] ? $h($f['dic']) : 'nejsme plátci DPH'], $html);
    $html = preg_replace_callback('/⟦dph\?([^|⟧]*)\|([^⟧]*)⟧/u', function ($m) use ($f) { return $f['dic'] ? $m[1] : $m[2]; }, $html);
    foreach ($f['hod'] as $i => $x) $html = str_replace("⟦hod{$i}⟧", $x === '' ? 'zavřeno' : $h($x), $html);
    foreach ($t as $k => $x) $html = str_replace("⟦{$k}⟧", $h($x), $html);
    return $html;
}
/** Ostrá podoba stránky se vším, co se doplňuje ze správy a podle data. */
function doplnOstre(string $html): string {
    $n = nastaveni(); $d = (int) cti('posta', ['splatnost' => 7])['splatnost'];
    $html = preg_replace_callback('/⟦(veze|mapa):(\w+)⟧/u', function ($m) { $x = dopravce($m[2]); return htmlspecialchars($x ? $x[$m[1] === 'veze' ? 0 : 3] : '', ENT_QUOTES, 'UTF-8'); }, $html) ?? $html;
    return str_replace(['⟦platiod⟧', '⟦splatnost⟧'], [datumSlovy($n['ostry'] && $n['od'] ? $n['od'] : date('Y-m-d')), $d === 1 ? "1\u{a0}dne" : "$d\u{a0}dnů"], doplnFirmu(doplnObchod($html, true), firma()));
}

/* ---------- doprava, platby a prodejna ---------- */
/** Doprava, platby a limity tak, jak jsou sestavené. */
function obchodPuvodni(bool $ostry): array {
    $s = (string) file_get_contents($ostry ? __DIR__ . '/ostre/obchod.js' : KATALOG_JS); $z = 'window.OBCHOD=';
    return json_decode(rtrim(substr($s, (int) strrpos($s, $z) + strlen($z)), ";\n"), true) ?: ['doprava' => [], 'platba' => [], 'dopravaZdarmaOd' => 0, 'otevreni' => ''];
}
/** Nastavení ze správy. vyp = vypnuté způsoby, cena = {id: koruny}, otevreni = kdy skončí rekonstrukce prodejny, prázdné = prodejna je otevřená. */
function zpusoby(): array { $o = obchodPuvodni(true); return cti('zpusoby', ['vyp' => [], 'cena' => [], 'zdarmaOd' => $o['dopravaZdarmaOd'], 'dobirkaDo' => 50000, 'splatnost' => 14, 'otevreni' => $o['otevreni'], 'dopravce' => []]); }
function prodejnaStoji(): bool { return date('Y-m-d') < zpusoby()['otevreni']; }
/** Totéž s úpravami ze správy. Počítá s tím pokladna v prohlížeči i server. */
function obchod(bool $ostry = true): array {
    $o = obchodPuvodni($ostry); $z = zpusoby(); $stoji = prodejnaStoji();
    foreach (['doprava', 'platba'] as $co) {
        $o[$co] = array_values(array_filter($o[$co], function ($x) use ($z) { return !in_array($x['id'], $z['vyp'], true) && (!isset($x['jen']) || array_diff($x['jen'], $z['vyp'])); }));
        foreach ($o[$co] as &$x) {
            $x['cena'] = $z['cena'][$x['id']] ?? $x['cena'];
            if ($ostry && $co === 'doprava' && ($d = dopravce($x['id']))) $x['dopravce'] = $d[0];
            if ($x['id'] === 'dobirka') $x['do'] = $z['dobirkaDo'];
            if ($x['id'] === 'faktura') $x['splatnost'] = $z['splatnost'];
            if (isset($x['potom'])) $x['potom'] = lhutaFaktury($x['potom']);
            if (isset($x['stoji'])) { if ($stoji) $x['stoji'] = datumOtevreni($x['stoji']); else unset($x['stoji']); }
        }
        unset($x);
    }
    $o['dopravaZdarmaOd'] = $z['zdarmaOd']; $o['splatnostFaktury'] = $z['splatnost'];
    return $o;
}
/** Datum otevření prodejny je v textech napsané slovy, server ho přepíše podle správy. */
function datumOtevreni(string $s): string { $d = zpusoby()['otevreni']; return $d === '' ? $s : (preg_replace('~(?<!\d)1\.(?:\x{a0}|&nbsp;| )února(?:\x{a0}|&nbsp;| )2027~u', datumSlovy($d), $s) ?? $s); }
function lhutaFaktury(string $s): string { return preg_replace('~(splatnost(?:í)?|splatná(?:\x{a0}| )do)(\x{a0}| )14(?=(?:\x{a0}| )dnů)~u', '${1}${2}' . zpusoby()['splatnost'], $s) ?? $s; }
/**
 * Texty podle správy. Značky: <!--v:do|od--> před otevřením prodejny a po něm, <!--m:id,id--> jen se zapnutým způsobem,
 * <!--s:spojka--> výčet s položkami <!--i:id-->, <data data-m> částka. Vnořené se řeší zevnitř.
 */
function doplnObchod(string $html, bool $ostry): string {
    $o = obchod($ostry); $stoji = prodejnaStoji(); $dop = array_column($o['doprava'], null, 'id'); $je = $dop + array_column($o['platba'], null, 'id'); $limit = $o['dopravaZdarmaOd'];
    $ceny = null; $cenik = function () use (&$ceny, $ostry): array { if ($ceny === null) { $ceny = []; foreach (katalog($ostry) as $p) foreach ($p['varianty'] as $v) $ceny[$v['id']] = $v + ['slug' => $p['slug'], 'kat' => $p['kat']]; } return $ceny; };
    $plati = function (string $id) use ($je, $dop, $limit, $cenik): bool {
        if ($id === 'priplatek') $id = 'priplatek@dobirka';
        if (strncmp($id, 'priplatek@', 10) === 0) return !empty($je[substr($id, 10)]['cena']);
        if ($id === 'placene') { unset($dop['prodejna']); return $dop && min(array_column($dop, 'cena')) > 0; }
        if ($id === 'telefony' || $id === 'netelefony') { $ano = true; foreach ($cenik() as $v) if ($v['kat'] !== 'prislusenstvi' && min($v['cena'], $v['akce']) < $limit) $ano = false; return $ano === ($id === 'telefony'); }
        if (!strpos($id, '@')) return isset($je[$id]);
        [$co, $slug] = explode('@', $id); $zdarma = true;
        if (array_sum(array_column($dop, 'cena'))) foreach ($cenik() as $v) if ($v['slug'] === $slug && min($v['cena'], $v['akce']) < $limit) $zdarma = false;
        return $zdarma === ($co === 'zdarma');
    };
    $uvnitr = function (string $z, string $konec, callable $f) use (&$html): void { do $html = preg_replace_callback("~<!--$z-->((?:(?!<!--" . $z[0] . ":).)*?)<!--/$konec-->~s", $f, $html, -1, $n) ?? $html; while ($n); };
    $uvnitr('v:(do|od):[\d-]+', 'v', function ($m) use ($stoji) { return $stoji === ($m[1] === 'do') ? $m[2] : ''; });
    $html = preg_replace_callback('~<!--s:([^>]*)-->(.*?)<!--/s-->~s', function ($m) use ($je) {
        preg_match_all('~<!--i:(\w+)-->(.*?)<!--/i-->~s', $m[2], $p, PREG_SET_ORDER); $a = [];
        foreach ($p as $x) if (isset($je[$x[1]])) $a[] = $x[2];
        $k = array_pop($a); return $a ? implode(', ', $a) . $m[1] . $k : (string) $k;
    }, $html) ?? $html;
    $uvnitr('m:([\w,@-]+)', 'm', function ($m) use ($plati) { return array_filter(explode(',', $m[1]), $plati) ? $m[2] : ''; });
    $html = preg_replace_callback('~<data data-m="([^"|]+)\|([^"]*)">.*?</data>~s', function ($m) use ($je, $dop, $limit, $o, $cenik) {
        $a = explode('@', $m[1]); $c = $je[$a[0]]['cena'] ?? 0;
        if (isset($a[2]) && ($cenik()[$a[1]][$a[2]] ?? 0) >= $limit) $c = 0;
        if ($a[0] === 'limit') $c = $limit; elseif ($a[0] === 'podlimit') return koruny($limit - 1); elseif ($a[0] === 'dobirkado') $c = zpusoby()['dobirkaDo'];
        elseif ($a[0] === 'nejmin') { unset($dop['prodejna']); $c = $dop ? min(array_column($dop, 'cena')) : 0; }
        return $c ? koruny($c) : $m[2];
    }, $html) ?? $html;
    return lhutaFaktury(datumOtevreni(str_replace('<p></p>', '', $html)));
}
function podleId(array $a, $id): ?array { foreach ($a as $x) if ($x['id'] === $id) return $x; return null; }
function koruny($c): string { return number_format((float) $c, 0, ',', "\u{a0}") . "\u{a0}Kč"; }

/* ---------- drobnosti pro správu i objednávky ---------- */
function radekTextu($s, int $max): string { return mb_substr(trim(preg_replace('/[\p{Cc}\s\x{27E6}\x{27E7}]+/u', ' ', (string) (is_string($s) ? $s : '')) ?? ''), 0, $max); }
function vicRadku($s, int $max): string { $s = str_replace(["\r\n", "\r", "\u{a0}"], ["\n", "\n", ' '], is_string($s) ? $s : ''); return mb_substr(trim(preg_replace('/[^\P{Cc}\n]|[\x{27E6}\x{27E7}]/u', '', $s) ?? ''), 0, $max); }
function platneIco(string $i): bool {
    if (!preg_match('/^\d{8}$/D', $i) || $i === '00000000') return false;
    $s = 0; for ($n = 0; $n < 7; $n++) $s += (int) $i[$n] * (8 - $n);
    return (int) $i[7] === (11 - $s % 11) % 10;
}
/** Otisky adres kvůli limitu objednávek platí nejdéle hodinu, pak se smažou i s klíčem. */
function uklidFrontu(): void {
    $f = cti('fronta', []); if (!empty($f['kdo']) && $f['vse'][1] <= time()) zmen('fronta', [], function ($z) { return $z && $z['vse'][1] <= time() ? ['kdo' => [], 'klic' => bin2hex(random_bytes(16))] + $z : $z; });
}
function otiskAdresy(string $klic): string {
    $a = (string) ($_SERVER['REMOTE_ADDR'] ?? ''); $b = @inet_pton($a);
    if ($b !== false && strlen($b) === 16) $a = bin2hex(substr($b, 0, 8));   // u IPv6 má jeden člověk celou síť /64
    return substr(hash_hmac('sha256', $a, $klic), 0, 16);
}
function datumSlovy(string $d): string { $t = (int) strtotime($d); return date('j', $t) . ".\u{a0}" . ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'][(int) date('n', $t) - 1] . ' ' . date('Y', $t); }
