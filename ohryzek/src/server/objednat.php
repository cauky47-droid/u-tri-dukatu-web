<?php
/* Přijme objednávku z pokladny. Ceny počítá server, prohlížeč posílá jen co a kolik. */
define('OBJEDNAVKY', 1);
require __DIR__ . '/spolecne.php';
require __DIR__ . '/objednavky.php';
const NA_ADRESU = 6; const CELKEM = 120;   // objednávek za hodinu
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
function odpovez(int $kod, array $d): void { http_response_code($kod); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') odpovez(405, ['chyba' => 'Sem se objednávka posílá z pokladny.']);
if (parse_url((string) ($_SERVER['HTTP_ORIGIN'] ?? ''), PHP_URL_HOST) !== strtok((string) ($_SERVER['HTTP_HOST'] ?? ''), ':')) odpovez(403, ['chyba' => 'Objednávku pošlete z pokladny na webu.']);
$n = nastaveni();
if (!$n['ostry']) odpovez(403, ['chyba' => jeSpravce() ? 'Tohle je náhled, objednávka se neodešle. Zkušební e-mail si pošlete ve správě v části E-maily a účet.' : 'Obchod teď objednávky nepřijímá.']);
if (!$n['nabidka']) odpovez(403, ['chyba' => 'Obchod teď objednávky nepřijímá. Zavolejte nám prosím.']);
$d = json_decode((string) file_get_contents('php://input', false, null, 0, 20000), true);
$klic = is_array($d) && is_string($d['klic'] ?? null) && preg_match('/^[a-z0-9]{16,40}$/D', $d['klic']) ? $d['klic'] : '';
if (!is_array($d) || $klic === '' || ($d['web'] ?? '') !== '') odpovez(400, ['chyba' => 'Objednávku se nepodařilo přečíst. Načtěte stránku znovu.']);

$ven = null; $kod = 200; $nova = false;
$ok = zmen('fronta', ['klic' => bin2hex(random_bytes(16)), 'hotove' => [], 'kdo' => [], 'vse' => [0, 0], 'rok' => 0, 'n' => 0], function ($z) use ($d, $klic, &$ven, &$kod, &$nova) {
    $otisk = hash('sha256', (string) json_encode(array_diff_key($d, ['klic' => 1, 'celkem' => 1])));
    if (isset($z['hotove'][$klic]) && ($ven = ctiObjednavku($z['hotove'][$klic][0]))) {   // opakované odeslání, třeba po výpadku spojení
        if ($z['hotove'][$klic][1] !== $otisk) { $kod = 409; $ven = ['chyba' => "Objednávka {$ven['cislo']} za " . koruny($ven['celkem']) . ' už k nám dorazila předtím, bez vašich změn. Chcete-li ji změnit, zavolejte nám. Dalším odesláním vytvoříte druhou objednávku.', 'novyKlic' => true]; }
        return $z;
    }
    [$o, $ch] = sestavObjednavku($d);
    if ($ch) { $kod = 422; $ven = ['chyba' => $ch['polozky'] ?? 'Doplňte prosím označená pole.', 'chyby' => $ch]; return $z; }
    if (($d['celkem'] ?? null) !== $o['celkem']) { $kod = 409; $ven = ['chyba' => 'Cena se mezitím změnila na ' . koruny($o['celkem']) . '. Zkontrolujte prosím souhrn a odešlete objednávku znovu.', 'znovu' => true]; return $z; }
    $ted = time(); if ($z['vse'][1] <= $ted) $z = ['vse' => [0, $ted + 3600], 'kdo' => [], 'klic' => bin2hex(random_bytes(16))] + $z;
    $a = otiskAdresy($z['klic']); $x = $z['kdo'][$a] ?? 0;
    if ($x >= NA_ADRESU || $z['vse'][0] >= CELKEM) { $kod = 429; $ven = ['chyba' => 'Objednávek teď přišlo moc najednou. Zkuste to za hodinu, nebo nám zavolejte.']; return $z; }
    $chybi = zmenSklad($o['polozky'], -1); if ($chybi === null) { $kod = 500; $ven = ['chyba' => 'Objednávku se nepodařilo uložit. Zavolejte nám prosím.']; return $z; }
    if ($chybi !== '') { $kod = 422; $ven = ['chyba' => "$chybi: mezitím se vyprodalo. Upravte prosím košík."]; return $z; }
    if ($z['rok'] !== (int) date('Y')) { $z['rok'] = (int) date('Y'); $z['n'] = 0; }
    do $o['cislo'] = $z['rok'] . sprintf('%04d', ++$z['n']); while (is_file(DATA . "/objednavka-{$o['cislo']}.php"));
    $o['deje'][] = [$ted, 'Objednávka přišla z webu', true];
    if (!pis("objednavka-{$o['cislo']}", $o)) { zmenSklad($o['polozky'], 1); $kod = 500; $ven = ['chyba' => 'Objednávku se nepodařilo uložit. Zavolejte nám prosím.']; return $z; }
    $z['kdo'][$a] = $x + 1; $z['vse'][0]++; $z['hotove'] = array_slice($z['hotove'] + [$klic => [$o['cislo'], $otisk]], -200, null, true);
    $ven = $o; $nova = true; return $z;
});
if (!$ok && !$ven) odpovez(500, ['chyba' => 'Objednávku se nepodařilo uložit. Zavolejte nám prosím.']);
if ($kod !== 200) odpovez($kod, $ven);
if ($nova) {
    napis('nova', $ven);
    $m = sestavMail('nova', $ven, true); $m[0] = "Nová objednávka {$ven['cislo']}, " . koruny($ven['celkem']); $m[1] = "Přišla nová objednávka. Potvrdíte ji ve správě obchodu. Níž je shrnutí, které dostal zákazník.\n\n$m[1]"; $m[2] = str_replace('<tr><td style="padding:22px 0 0">', '<tr><td style="padding:22px 0 0"><p style="margin:0 0 18px;padding:12px 16px;background:#f4eef0"><strong>Přišla nová objednávka.</strong> Potvrdíte ji ve správě obchodu. Níž je shrnutí, které dostal zákazník.</p>', $m[2]);
    posliMail(firma()['email'], $m, $ven['zakaznik']['email']);
}
$o = ctiObjednavku($ven['cislo']); $poslano = false; foreach ($o['deje'] as $x) if (strncmp($x[1], 'E-mail odeslaný', 15) === 0) $poslano = true;
odpovez(200, ['cislo' => $o['cislo'], 'email' => $o['zakaznik']['email'], 'poslano' => $poslano, 'celkem' => $o['celkem'], 'platba' => platebniText($o)]);
