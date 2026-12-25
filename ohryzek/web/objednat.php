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
    if (isset($z['hotove'][$klic]) && ($ven = ctiObjednavku($z['hotove'][$klic]))) return $z;   // opakované odeslání téže objednávky
    [$o, $ch] = sestavObjednavku($d);
    if ($ch) { $kod = 422; $ven = ['chyba' => $ch['polozky'] ?? 'Doplňte prosím označená pole.', 'chyby' => $ch]; return $z; }
    if (($d['celkem'] ?? null) !== $o['celkem']) { $kod = 409; $ven = ['chyba' => 'Cena se mezitím změnila na ' . koruny($o['celkem']) . '. Načtěte stránku znovu a zkontrolujte souhrn.', 'znovu' => true]; return $z; }
    $ted = time(); $z['kdo'] = array_filter($z['kdo'], function ($x) use ($ted) { return $x[1] > $ted; }); if ($z['vse'][1] <= $ted) $z['vse'] = [0, $ted + 3600];
    $a = otiskAdresy($z['klic']); $x = $z['kdo'][$a] ?? [0, $ted + 3600];
    if ($x[0] >= NA_ADRESU || $z['vse'][0] >= CELKEM) { $kod = 429; $ven = ['chyba' => 'Objednávek teď přišlo moc najednou. Zkuste to za hodinu, nebo nám zavolejte.']; return $z; }
    if (($chybi = zmenSklad($o['polozky'], -1)) !== '') { $kod = 422; $ven = ['chyba' => "$chybi: mezitím se vyprodalo. Upravte prosím košík."]; return $z; }
    if ($z['rok'] !== (int) date('Y')) { $z['rok'] = (int) date('Y'); $z['n'] = 0; }
    do $o['cislo'] = $z['rok'] . sprintf('%04d', ++$z['n']); while (is_file(DATA . "/objednavka-{$o['cislo']}.php"));
    $o['deje'][] = [$ted, 'Objednávka přišla z webu', true];
    if (!pis("objednavka-{$o['cislo']}", $o)) { zmenSklad($o['polozky'], 1); $kod = 500; $ven = ['chyba' => 'Objednávku se nepodařilo uložit. Zavolejte nám prosím.']; return $z; }
    $x[0]++; $z['kdo'][$a] = $x; $z['vse'][0]++; $z['hotove'] = array_slice($z['hotove'] + [$klic => $o['cislo']], -200, null, true);
    $ven = $o; $nova = true; return $z;
});
if (!$ok && !$ven) odpovez(500, ['chyba' => 'Objednávku se nepodařilo uložit. Zavolejte nám prosím.']);
if ($kod !== 200) odpovez($kod, $ven);
if ($nova) {
    napis('nova', $ven);
    $m = sestavMail('nova', $ven); $m[0] = "Nová objednávka {$ven['cislo']}, " . koruny($ven['celkem']); $m[1] = "Přišla nová objednávka. Potvrdíte ji ve správě obchodu. Níž je to, co dostal zákazník.\n\n$m[1]"; $m[2] = str_replace('<tr><td style="padding:22px 0 0">', '<tr><td style="padding:22px 0 0"><p style="margin:0 0 18px;padding:12px 16px;background:#f4eef0"><strong>Přišla nová objednávka.</strong> Potvrdíte ji ve správě obchodu. Níž je to, co dostal zákazník.</p>', $m[2]);
    posliMail(firma()['email'], $m, $ven['zakaznik']['email']);
}
$o = ctiObjednavku($ven['cislo']); $poslano = false; foreach ($o['deje'] as $x) if (strncmp($x[1], 'E-mail odeslaný', 15) === 0) $poslano = true;
odpovez(200, ['cislo' => $o['cislo'], 'email' => $o['zakaznik']['email'], 'poslano' => $poslano, 'celkem' => $o['celkem'], 'platba' => platebniText($o)]);
