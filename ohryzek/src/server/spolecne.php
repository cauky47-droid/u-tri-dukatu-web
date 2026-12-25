<?php
/* Společné pro bránu, počítadlo a správu. Data leží v data/, jako .php, aby je nešlo stáhnout ani bez .htaccess. */
declare(strict_types=1);
date_default_timezone_set('Europe/Prague');
define('DATA', getenv('OHRYZEK_DATA') ?: __DIR__ . '/data');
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
/** Bez uloženého nastavení je nabídka skrytá. */
function nastaveni(): array { return cti('nastaveni', ['nabidka' => false, 'skryte' => []]); }

function relace(): void {
    session_name('ohryzek_sprava');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']) || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https', 'httponly' => true, 'samesite' => 'Strict']);
    session_start();
}
/** Je to přihlášený správce? Návštěvníkovi se relace nezakládá, žádné cookie nedostane. */
function jeSpravce(): bool {
    if (empty($_COOKIE['ohryzek_sprava'])) return false;
    relace(); $ano = ($_SESSION['verze'] ?? '') !== '' && $_SESSION['verze'] === (cti('spravce', ['verze' => ''])['verze']);
    session_write_close();
    return $ano;
}
/** @return array<int,array> produkty z katalogu */
function katalog(): array {
    $r = strtok((string) file_get_contents(__DIR__ . '/assets/js/katalog.js'), "\n");
    return json_decode(substr($r, strlen('window.KATALOG='), -1), true) ?: [];
}
