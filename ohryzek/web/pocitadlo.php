<?php
/* Počítadlo návštěv bez cookies. Neukládá IP adresu: den = otisk s klíčem, který se každý den zahodí. */
require __DIR__ . '/spolecne.php';
const UDALOSTI = ['zobrazeni', 'do-kosiku', 'pokladna-udaje', 'pokladna-shrnuti', 'pokladna-konec'];
http_response_code(204); uklidFrontu();
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_DNT'] ?? '') === '1' || ($_SERVER['HTTP_SEC_GPC'] ?? '') === '1' || jeSpravce()) exit;
$puvod = parse_url((string) ($_SERVER['HTTP_ORIGIN'] ?? ''), PHP_URL_HOST);
if ($puvod && $puvod !== strtok((string) $_SERVER['HTTP_HOST'], ':')) exit;
$ua = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
if ($ua === '' || preg_match('/bot|crawl|spider|preview|curl|wget|python/i', $ua)) exit;
$d = json_decode((string) file_get_contents('php://input', false, null, 0, 600), true);
if (!is_array($d)) exit;
$str = is_string($d['s'] ?? null) ? $d['s'] : ''; $ud = is_string($d['u'] ?? null) ? $d['u'] : ''; $odkud = is_string($d['o'] ?? null) ? strtolower($d['o']) : '';
if (!in_array($ud, UDALOSTI, true) || !preg_match('/^[a-z0-9-]+\.html$/D', $str) || !is_file(__DIR__ . "/$str")) exit;
if (!preg_match('/^[a-z0-9.-]{3,80}$/D', $odkud)) $odkud = '';

$dnes = date('Y-m-d'); $sul = cti('sul', ['den' => '', 'klic' => '']);
if ($sul['den'] !== $dnes) {
    $sul = ['den' => $dnes, 'klic' => bin2hex(random_bytes(16))]; pis('sul', $sul);
    foreach (glob(DATA . '/navstevy-*.php') ?: [] as $s) if (substr(basename($s), 9, 10) < date('Y-m-d', strtotime('-' . UCHOVAT_DNU . ' days'))) @unlink($s);
}
$kdo = substr(hash_hmac('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . $ua, $sul['klic']), 0, 12);
$zar = preg_match('/iPad|Tablet/i', $ua) ? 'tablet' : (preg_match('/Mobi|iPhone|Android/i', $ua) ? 'mobil' : 'počítač');
$s = DATA . "/navstevy-$dnes.php"; $h = @fopen($s, 'c+');
if (!$h || !flock($h, LOCK_EX)) exit;
$st = fstat($h);
if ($st['size'] < 4000000) {
    fseek($h, 0, SEEK_END);
    fwrite($h, ($st['size'] ? '' : ZAVORA) . implode("\t", [date('H:i'), $kdo, $str, $ud, $odkud, $zar]) . "\n");
}
flock($h, LOCK_UN); fclose($h);
