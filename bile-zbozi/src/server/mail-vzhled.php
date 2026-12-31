<?php
/* Vzhled e-mailů. Poštovní programy moderní CSS neumí, proto tabulky a styly rovnou u prvků. */
if (!defined('OBJEDNAVKY')) { http_response_code(404); exit; }

const MAIL_BARVY = ['hlava' => '#15466b', 'text' => '#15222e', 'tlum' => '#5a6b78', 'linka' => '#d8e0e7', 'plocha' => '#eef2f6', 'znak' => '#3fae5a'];
const MAIL_LOGO = [176, 40, 'Elektrodům'];
const MAIL_TITULKY = ['nova' => 'Objednávku máme', 'prijata' => 'Objednávka je potvrzená', 'odeslana' => 'Zboží je na cestě', 'pripravena' => 'Zboží na vás čeká'];

function mailText(string $s): string { return nl2br(htmlspecialchars($s, ENT_QUOTES, 'UTF-8'), false); }
/** Odstavce oddělené prázdným řádkem. Číslo účtu ani telefon se v nich nezalomí. */
function mailOdstavce(string $s, string $styl = ''): string {
    $r = ''; foreach (preg_split('/\n{2,}/', trim($s)) as $x) if ($x !== '') $r .= "<p style=\"margin:0 0 14px;$styl\">" . preg_replace('~(\d{1,6}-)?\d{2,10}/\d{4}|(\+\d{3} )?\d{3} \d{3} \d{3}~', '<span style="white-space:nowrap">$0</span>', mailText(trim($x))) . '</p>';
    return $r;
}
function mailTabulka(string $radky, string $styl = ''): string { return "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"border-collapse:collapse;$styl\">$radky</table>"; }
function mailNadpis(string $s): string { return '<h2 style="margin:32px 0 10px;font-size:19px;line-height:1.3;color:' . MAIL_BARVY['text'] . '">' . mailText($s) . '</h2>'; }
/** Zmenšená fotka zboží, prázdný text když chybí. */
function mailFoto(string $id): string {
    static $f = null;
    if ($f === null) { $f = []; foreach (katalogPuvodni() as $p) foreach ($p['varianty'] as $v) $f[$v['id']] = $v['img'] ?? $p['foto']; }
    $s = __DIR__ . '/assets/email/' . basename($f[$id] ?? '-') . '.jpg'; return is_file($s) ? $s : '';
}
/** Kde objednávka zrovna je: přijatá, potvrzená, na cestě. */
function mailPrubeh(string $druh, bool $prodejna): string {
    $b = MAIL_BARVY; $kde = ['nova' => 0, 'prijata' => 1][$druh] ?? 2; $r = '';
    foreach (['Přijatá', 'Potvrzená', $prodejna ? 'K vyzvednutí' : 'Na cestě'] as $i => $t)
        $r .= '<td width="33%" style="padding:9px 6px 0 0;border-top:4px solid ' . ($i <= $kde ? $b['znak'] : $b['linka']) . ';font-size:14px;line-height:1.3;color:' . ($i === $kde ? $b['text'] . ';font-weight:bold' : $b['tlum']) . '">' . $t . '</td>';
    return mailTabulka("<tr>$r</tr>", 'margin:0 0 24px;table-layout:fixed');
}
/** @param array<string,string> $udaje */
function mailPlatba(array $udaje, string $text): string {
    $b = MAIL_BARVY; if (!$udaje) return $text === '' ? '' : mailNadpis('Platba') . '<div style="padding:16px 20px 3px;background:' . $b['plocha'] . '">' . mailOdstavce($text) . '</div>';
    $castka = array_shift($udaje); $r = '';
    foreach ($udaje as $k => $v) $r .= mailTabulka('<tr><td style="padding:10px 8px 10px 0;font-size:15px;color:' . $b['tlum'] . '">' . mailText($k) . '</td><td align="right" style="padding:10px 0;font-weight:bold' . ($k === 'IBAN' ? ';font-size:14px' : ';white-space:nowrap') . '">' . mailText($v) . '</td></tr>', 'border-top:1px solid ' . $b['linka']);   // každý řádek zvlášť, aby se na mobilu vešel IBAN
    return '<div style="margin:26px 0 0;padding:18px 20px 6px;border:2px solid ' . $b['hlava'] . '"><p style="margin:0;font-size:15px;color:' . $b['tlum'] . '">K zaplacení převodem</p><p style="margin:2px 0 14px;font-size:30px;line-height:1.2;font-weight:bold;color:' . $b['hlava'] . '">' . mailText($castka) . '</p>' . $r . '<div style="padding:14px 0 0;border-top:1px solid ' . $b['linka'] . '">' . mailOdstavce($text, 'font-size:15px;') . '</div>' . '</div>';
}
/**
 * @param array{zprava:string,uvod:string,udaje:array,platit:string,souhrn:array,pozn:string,casti:array,info:string,zaver:string,firma:string} $d
 * @return array{0:string,1:array<string,string>} HTML a obrázky, které jdou s e-mailem: [označení => soubor]
 */
function vzhledMailu(string $druh, array $o, array $d): array {
    $b = MAIL_BARVY; [$sirka, $vyska, $obchod] = MAIL_LOGO; $web = nastaveni()['adresa']; $obr = ['logo' => __DIR__ . '/assets/email/logo.png'];
    $logo = "<img src=\"cid:logo\" width=\"$sirka\" height=\"$vyska\" alt=\"$obchod\" style=\"display:block;border:0;color:#ffffff;font-size:24px;font-weight:bold\">"; if ($web !== '') $logo = '<a href="' . mailText($web) . '" style="text-decoration:none">' . $logo . '</a>';
    $zbozi = '';
    foreach ($o['polozky'] as $i => $x) {
        if ($s = mailFoto($x['id'])) $obr["foto$i"] = $s;
        $zbozi .= '<tr><td width="76" valign="top" style="padding:12px 0;border-top:1px solid ' . $b['linka'] . '">' . ($s ? "<img src=\"cid:foto$i\" width=\"64\" height=\"64\" alt=\"\" style=\"display:block;border:0\">" : '') . '</td><td valign="top" style="padding:14px 12px 12px 0;border-top:1px solid ' . $b['linka'] . ';line-height:1.4"><strong>' . mailText($x['nazev']) . '</strong><br><span style="font-size:14px;color:' . $b['tlum'] . '">' . mailText(implode(', ', array_filter([$x['varianta'], "{$x['ks']}\u{a0}ks"]))) . '</span></td><td align="right" valign="top" style="padding:14px 0 12px;border-top:1px solid ' . $b['linka'] . ';white-space:nowrap">' . mailText(koruny($x['cena'] * $x['ks'])) . '</td></tr>';
    }
    $souhrn = ''; foreach ($d['souhrn'] as [$k, $v]) $souhrn .= '<tr><td style="padding:4px 12px 4px 0;font-size:15px;color:' . $b['tlum'] . '">' . mailText($k) . '</td><td align="right" style="padding:4px 0;font-size:15px;white-space:nowrap;color:' . $b['tlum'] . '">' . mailText($v) . '</td></tr>';
    $souhrn .= '<tr><td style="padding:12px 0 0;font-size:18px;font-weight:bold">Celkem</td><td align="right" style="padding:12px 0 0;font-size:22px;font-weight:bold;white-space:nowrap">' . mailText(koruny($o['celkem'])) . '</td></tr>';
    $casti = ''; foreach ($d['casti'] as $k => $x) $casti .= '<div style="display:inline-block;width:100%;max-width:262px;margin:0 0 6px;vertical-align:top"><p style="margin:0 12px 4px 0;font-weight:bold">' . mailText($k) . '</p><p style="margin:0 12px 14px 0;font-size:15px">' . mailText($x) . '</p></div>';
    $html = '<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>' . mailText($d['predmet']) . '</title></head>'
        . '<body style="margin:0;padding:0;background:' . $b['plocha'] . ';color:' . $b['text'] . ';font:16px/1.55 Arial,Helvetica,sans-serif"><div style="display:none;max-height:0;overflow:hidden">' . mailText($d['zahlavi']) . str_repeat('&#847;&zwnj;&nbsp;', 40) . '</div>'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' . $b['plocha'] . '"><tr><td align="center" style="padding:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;text-align:left;table-layout:fixed;overflow-wrap:anywhere">'
        . '<tr><td style="padding:18px 24px;background:' . $b['hlava'] . '">' . mailTabulka('<tr><td>' . $logo . '</td><td align="right" style="font-size:14px;line-height:1.35;color:#ffffff">Objednávka<br><strong style="font-size:16px">' . mailText($o['cislo']) . '</strong></td></tr>') . '</td></tr>'
        . '<tr><td style="padding:26px 24px 30px;background:#ffffff">' . $d['zprava'] . mailPrubeh($druh, $o['doprava']['id'] === 'prodejna') . '<h1 style="margin:0 0 14px;font-size:27px;line-height:1.2">' . MAIL_TITULKY[$druh] . '</h1>' . mailOdstavce($d['uvod']) . mailPlatba($d['udaje'], $d['platit'])
        . mailNadpis('Co jste si objednali') . mailTabulka($zbozi) . mailTabulka($souhrn, 'margin:0 0 10px;border-top:2px solid ' . $b['text']) . '<p style="margin:0 0 26px;font-size:14px;color:' . $b['tlum'] . '">' . mailText($d['pozn']) . '</p>'
        . '<div style="padding:20px 0 0;border-top:1px solid ' . $b['linka'] . '">' . $casti . '</div>'
        . ($d['info'] !== '' || $d['zaver'] !== '' ? '<div style="padding:20px 0 0;border-top:1px solid ' . $b['linka'] . '">' . mailOdstavce($d['info']) . mailOdstavce($d['zaver']) . '</div>' : '') . '</td></tr>'
        . '<tr><td style="padding:18px 24px 32px;font-size:13px;line-height:1.5;color:' . $b['tlum'] . '">' . mailText($d['firma']) . ($web !== '' ? '<br><a href="' . mailText($web) . '" style="color:' . $b['tlum'] . '">' . mailText((string) parse_url($web, PHP_URL_HOST)) . '</a>' : '') . '</td></tr></table></td></tr></table></body></html>';
    return [$html, $obr];
}
/** E-mail jako stránka pro náhled ve správě. Obrázky jsou vložené, žádný soubor se nestahuje. */
function mailJakoStranka(array $mail): string {
    return preg_replace_callback('/"cid:(\w+)"/', function ($m) use ($mail) { $s = $mail[3][$m[1]]; return '"data:image/' . (substr($s, -3) === 'png' ? 'png' : 'jpeg') . ';base64,' . base64_encode((string) file_get_contents($s)) . '"'; }, $mail[2]);
}
