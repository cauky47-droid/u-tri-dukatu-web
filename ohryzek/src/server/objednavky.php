<?php
/* Objednávky: texty e-mailů a platby, výpočet ceny, uložení a odeslání. Vkládá je objednat.php a sprava.php. */
if (!defined('OBJEDNAVKY')) { http_response_code(404); exit; }
require __DIR__ . '/mail-vzhled.php';

const STAVY = ['nova' => 'nová', 'prijata' => 'potvrzená', 'odeslana' => 'odeslaná', 'zrusena' => 'zrušená'];
const MAILY = ['nova' => 'Hned po objednání', 'prijata' => 'Po potvrzení objednávky', 'odeslana' => 'Po předání dopravci', 'pripravena' => 'Připraveno na prodejně'];
const PROMENNE = ['{cislo}' => 'číslo objednávky', '{castka}' => 'částka celkem', '{ucet}' => 'číslo účtu', '{iban}' => 'IBAN', '{vs}' => 'variabilní symbol', '{splatnost}' => 'lhůta na zaplacení', '{splatnost_faktury}' => 'splatnost faktury', '{jmeno}' => 'jméno zákazníka', '{prodejna}' => 'adresa prodejny', '{hodiny}' => 'otevírací doba', '{telefon}' => 'váš telefon', '{firma}' => 'název firmy'];

/* ---------- nastavení ---------- */
function postaVychozi(): array {
    return ['ucet' => '', 'splatnost' => 7, 'zkouska' => '',
        'platba' => [
            'prevod' => "Zaplaťte prosím do {splatnost}. Variabilní symbol opište přesně, podle něj platbu poznáme.\n\nZboží odešleme, jakmile peníze dorazí.",
            'predem' => 'Zatím prosím nic neplaťte. Číslo účtu a variabilní symbol vám pošleme dalším e-mailem, jakmile objednávku potvrdíme.',
            'faktura' => 'Fakturu na {castka} vám pošleme e-mailem zvlášť. Splatnost je {splatnost_faktury}.',
            'dobirka' => '{castka} zaplatíte při převzetí balíku, hotově nebo kartou.',
            'namiste' => '{castka} zaplatíte při vyzvednutí, hotově nebo kartou.',
        ],
        'maily' => [
            'nova' => ['predmet' => 'Objednávka {cislo} dorazila', 'text' => "Dobrý den,\n\nděkujeme za nákup. Ověříme, že je všechno skladem, a objednávku vám potvrdíme dalším e-mailem."],
            'prijata' => ['predmet' => 'Objednávku {cislo} potvrzujeme', 'text' => "Dobrý den,\n\nobjednávku jsme přijali a kupní smlouva je tím uzavřená. V příloze najdete obchodní podmínky a poučení o vrácení zboží."],
            'odeslana' => ['predmet' => 'Objednávka {cislo} je na cestě', 'text' => "Dobrý den,\n\nzboží jsme předali dopravci. Zprávu o doručení vám pošle on."],
            'pripravena' => ['predmet' => 'Objednávka {cislo} je připravená', 'text' => "Dobrý den,\n\nzboží na vás čeká na prodejně: {prodejna}. Otevřeno máme {hodiny}."],
        ],
        'info' => "Kdyby v objednávce něco nesedělo, odpovězte na tenhle e-mail nebo zavolejte na {telefon}.",
        'zaver' => "Ohryzek\n{telefon}"];
}
function posta(): array { return array_replace_recursive(postaVychozi(), cti('posta', [])); }
/** Číslo účtu jako 123-1234567890/0100, prázdné při chybě. Kontroluje váhy podle ČNB. */
function platnyUcet(string $u): string {
    if (!preg_match('~^(?:(\d{1,6})-)?(\d{2,10})/(\d{4})$~D', preg_replace('/\s+/', '', $u) ?? '', $m)) return '';
    $vaha = [6, 3, 7, 9, 10, 5, 8, 4, 2, 1];
    foreach ([$m[1], $m[2]] as $x) { $s = 0; foreach (str_split(str_pad($x, 10, '0', STR_PAD_LEFT)) as $i => $c) $s += (int) $c * $vaha[$i]; if ($s % 11) return ''; }
    return (int) $m[2] ? ((int) $m[1] ? "$m[1]-" : '') . "$m[2]/$m[3]" : '';
}
function iban(string $ucet): string {
    if (!preg_match('~^(?:(\d+)-)?(\d+)/(\d{4})$~D', $ucet, $m)) return '';
    $b = $m[3] . str_pad($m[1], 6, '0', STR_PAD_LEFT) . str_pad($m[2], 10, '0', STR_PAD_LEFT); $z = 0;
    foreach (str_split($b . '123500') as $c) $z = ($z * 10 + (int) $c) % 97;   // CZ = 12 35
    return trim(chunk_split('CZ' . str_pad((string) (98 - $z), 2, '0', STR_PAD_LEFT) . $b, 4, ' '));
}
/* ---------- objednávka ---------- */
/** Jedna objednávka nesmí vykoupit celý sklad, větší odběr se domlouvá po telefonu. */
const NEJVIC_KUSU = 10;
/** @return array{0:array,1:array<string,string>} objednávka s cenami spočítanými na serveru a chyby podle polí */
function sestavObjednavku(array $d): array {
    $t = function (string $k, int $max) use ($d): string { return radekTextu($d[$k] ?? '', $max); };
    $ch = []; $ob = obchod(); $n = nastaveni(); $var = [];
    foreach (katalog(true) as $p) if (!in_array($p['slug'], $n['skryte'], true)) foreach ($p['varianty'] as $v) $var[$v['id']] = [$p, $v];
    $pol = []; $zbozi = 0;
    foreach (array_slice(is_array($d['polozky'] ?? null) ? $d['polozky'] : [], 0, 40) as $x) {
        $id = is_array($x) && is_string($x['id'] ?? null) ? $x['id'] : ''; $ks = is_array($x) && is_int($x['ks'] ?? null) ? $x['ks'] : 0;
        if (!isset($var[$id]) || $ks < 1 || isset($pol[$id])) { $ch['polozky'] = 'Něco z košíku už neprodáváme. Vraťte se do košíku a zkontrolujte ho.'; continue; }
        [$p, $v] = $var[$id];
        if ($ks > $v['sklad']) $ch['polozky'] = $p['nazev'] . ': ' . ($v['sklad'] ? "skladem už máme jen {$v['sklad']} ks." : 'mezitím se vyprodalo.') . ' Upravte prosím košík.';
        $pol[$id] = ['id' => $id, 'nazev' => $p['nazev'], 'varianta' => implode(', ', array_filter([$v['o1'] === 'Standard' ? '' : (($p['l1'] ?? '') === 'Pro model' ? 'pro ' : '') . $v['o1'], mb_strtolower((string) ($v['o2'] ?? ''))])), 'ks' => $ks, 'cena' => $v['cena'], 'zanovni' => $p['kat'] === 'zanovni'];
        $zbozi += $v['cena'] * $ks;
    }
    if (!$pol) $ch['polozky'] = $ch['polozky'] ?? 'Košík je prázdný.';
    elseif (array_sum(array_column($pol, 'ks')) > NEJVIC_KUSU) $ch['polozky'] = 'Přes web jde objednat nejvýš ' . NEJVIC_KUSU . ' kusů najednou. Větší objednávku s námi prosím domluvte po telefonu.';
    $dop = podleId($ob['doprava'], $d['doprava'] ?? ''); if (!$dop) $ch['doprava'] = 'Vyberte dopravu.'; elseif (isset($dop['stoji'])) $ch['doprava'] = $dop['stoji'] . '. Vyberte prosím jinou dopravu.';
    $cenaDop = $dop && $zbozi < $ob['dopravaZdarmaOd'] ? $dop['cena'] : 0; $mezi = $zbozi + $cenaDop;
    $pla = podleId($ob['platba'], $d['platba'] ?? '');
    if (!$pla) $ch['platba'] = 'Vyberte platbu.';
    elseif ($dop && isset($pla['jen']) && !in_array($dop['id'], $pla['jen'], true) || isset($pla['do']) && $mezi > $pla['do'] || isset($pla['od']) && $mezi < $pla['od']) $ch['platba'] = 'Takhle se tahle objednávka zaplatit nedá. Vyberte jinou platbu.';
    $odkaz = function (string $s): bool { return (bool) preg_match('~://|www\.|[\w-]{2,}\.(?:cz|sk|com|net|org|eu|info|online|shop|top|xyz|ru|io|me|site|store|link|click|app)(?![\w.])~iu', $s); };
    $z = ['jmeno' => $t('jmeno', 80), 'email' => $t('email', 120), 'telefon' => $t('telefon', 30), 'ulice' => $t('ulice', 120), 'mesto' => $t('mesto', 80), 'psc' => preg_replace('/\D/', '', $t('psc', 10)), 'misto' => '', 'firma' => '', 'ico' => '', 'dic' => '', 'poznamka' => vicRadku($d['poznamka'] ?? '', 500)];
    if (mb_strlen($z['jmeno']) < 3 || preg_match('~[:/@<>]~', $z['jmeno']) || $odkaz($z['jmeno'])) $ch['jmeno'] = 'Napište jméno a příjmení.';
    if (!filter_var($z['email'], FILTER_VALIDATE_EMAIL)) $ch['email'] = 'Zkontrolujte e-mail, pošleme na něj potvrzení.';
    if (!preg_match('/^\+?\d{9,15}$/D', str_replace(' ', '', $z['telefon']))) $ch['telefon'] = 'Napište telefon, třeba 601 234 567.';
    if ($z['ulice'] === '' || !preg_match('/\d/', $z['ulice']) || $odkaz($z['ulice'])) $ch['ulice'] = 'Napište ulici s číslem domu.';
    if ($z['mesto'] === '' || $odkaz($z['mesto'])) $ch['mesto'] = 'Napište město.';
    if (strlen($z['psc']) !== 5) $ch['psc'] = 'PSČ má pět číslic.'; else $z['psc'] = substr($z['psc'], 0, 3) . ' ' . substr($z['psc'], 3);
    if ($dop && $dop['id'] === 'box' && (($z['misto'] = $t('misto', 160)) === '' || $odkaz($z['misto']))) $ch['misto'] = 'Napište, do kterého boxu nebo na kterou pobočku balík poslat.';
    if (!empty($d['naFirmu']) || !empty($pla['firma'])) {
        $z['firma'] = $t('firma', 120); $z['ico'] = preg_replace('/\D/', '', $t('ico', 12)); $z['dic'] = strtoupper(preg_replace('/[^0-9A-Za-z]/', '', $t('dic', 14)));
        if ($z['firma'] === '' || $odkaz($z['firma'])) $ch['firma'] = 'Napište název firmy.';
        if (!platneIco($z['ico'])) $ch['ico'] = strlen($z['ico']) === 8 ? 'Tohle IČO neexistuje. Zkontrolujte, jestli v něm není překlep.' : 'IČO má osm číslic.';
        if ($z['dic'] !== '' && !preg_match('/^CZ\d{8,10}$/D', $z['dic'])) $ch['dic'] = 'DIČ má tvar CZ a 8 až 10 číslic.';
    }
    $o = ['cislo' => '', 'cas' => time(), 'stav' => 'nova', 'zaplaceno' => false, 'polozky' => array_values($pol), 'zbozi' => $zbozi,
        'doprava' => $dop ? ['id' => $dop['id'], 'nazev' => $dop['nazev'] . (isset($dop['dopravce']) ? " ({$dop['dopravce']})" : ''), 'cena' => $cenaDop] : null, 'platba' => $pla ? ['id' => $pla['id'], 'nazev' => $pla['nazev'], 'cena' => $pla['cena']] : null,
        'celkem' => $mezi + ($pla['cena'] ?? 0), 'dph' => firma()['dic'] !== '', 'zakaznik' => $z, 'deje' => []];
    return [$o, $ch];
}
function ctiObjednavku(string $cislo): ?array { return preg_match('/^\d{8}$/D', $cislo) ? (cti("objednavka-$cislo", []) ?: null) : null; }
function zmenObjednavku(string $cislo, callable $uprav): bool { return ctiObjednavku($cislo) && zmen("objednavka-$cislo", [], $uprav); }
/** @return array<int,array> od nejnovější */
function objednavky(): array {
    $o = []; foreach (array_reverse(glob(DATA . '/objednavka-????????.php') ?: []) as $s) if ($x = ctiObjednavku(substr(basename($s), 11, 8))) $o[] = $x;
    return $o;
}
/** Ubere (-1) nebo vrátí (1) kusy na sklad. Vrací název zboží, kterého už není dost, prázdný text při úspěchu, null když nejde zapsat. */
function zmenSklad(array $polozky, int $smer): ?string {
    $chybi = '';
    $ok = zmen('prodano', [], function ($b) use ($polozky, $smer, &$chybi) {
        $sklad = []; foreach (katalog(true) as $p) $sklad += array_column($p['varianty'], 'sklad', 'id');
        $nove = $b;
        foreach ($polozky as $x) {
            if ($smer < 0 && ($sklad[$x['id']] ?? 0) < $x['ks']) { $chybi = $x['nazev']; return $b; }
            $nove[$x['id']] = max(0, ($b[$x['id']] ?? 0) - $smer * $x['ks']);
        }
        return array_filter($nove);
    });
    return $ok ? $chybi : null;
}

/* ---------- e-maily ---------- */
function dopln(string $t, array $o): string {
    $p = posta(); $f = firma(); $d = (int) $p['splatnost'];
    return strtr($t, ['{cislo}' => $o['cislo'], '{castka}' => koruny($o['celkem']), '{ucet}' => $p['ucet'] ?: '[doplňte číslo účtu]', '{iban}' => iban($p['ucet']), '{vs}' => vs($o), '{splatnost}' => $d === 1 ? "1\u{a0}dne" : "$d\u{a0}dnů", '{splatnost_faktury}' => obchod()['splatnostFaktury'] . "\u{a0}dnů", '{jmeno}' => $o['zakaznik']['jmeno'],
        '{prodejna}' => $f['prodejna'] ?: trim("{$f['ulice']}, {$f['psc']} {$f['mesto']}", ' ,'), '{hodiny}' => hodiny($f['hod']), '{telefon}' => $f['telefon'] ?: '[doplňte telefon]', '{firma}' => $f['firma'] ?: '[doplňte firmu]']);
}
/** Neznámé značky v textu, třeba překlep {cisloo}. */
function nezname(string $t): array { preg_match_all('/\{[^{}\s]{1,30}\}/u', $t, $m); return array_values(array_diff($m[0], array_keys(PROMENNE))); }
/** Převod se platí až po potvrzení objednávky, do té doby zákazník místo účtu uvidí jen text „predem“. */
function cekaNaUdaje(array $o): bool { return $o['platba']['id'] === 'prevod' && $o['stav'] === 'nova'; }
function vs(array $o): string { return $o['dopis']['vs'] ?? $o['cislo']; }
function platebniText(array $o): string { return trim(dopln(cekaNaUdaje($o) ? posta()['platba']['predem'] : $o['dopis']['platba'] ?? posta()['platba'][$o['platba']['id']] ?? '', $o)); }
/** @return array<string,string> údaje k převodu, prázdné u jiné platby a před potvrzením */
function platebniUdaje(array $o): array {
    $u = posta()['ucet']; if ($o['platba']['id'] !== 'prevod' || cekaNaUdaje($o)) return [];
    return ['Částka' => koruny($o['celkem']), 'Číslo účtu' => $u ?: '[doplňte číslo účtu]', 'IBAN' => iban($u) ?: '[doplňte číslo účtu]', 'Variabilní symbol' => vs($o)];
}
/** Doručovací údaje po řádcích. */
function kam(array $o): array {
    $z = $o['zakaznik']; $a = [$z['jmeno'], $z['ulice'], "{$z['psc']} {$z['mesto']}"];
    return ['box' => [$z['misto']], 'prodejna' => [dopln('{prodejna}', $o)]][$o['doprava']['id']] ?? $a;
}
/** @return array{0:string,1:string,2:string,3:array<string,string>} předmět, čistý text, HTML, obrázky k HTML */
function sestavMail(string $druh, array $o, bool $proFirmu = false): array {
    $p = posta(); $m = $druh === 'prijata' && isset($o['dopis']) ? $o['dopis'] : $p['maily'][$druh]; $z = $o['zakaznik']; $f = firma(); $uvod = trim(dopln($m['text'], $o)); $zaver = trim(dopln($p['zaver'], $o)); $info = trim(dopln($p['info'], $o));
    $plati = in_array($druh, ['nova', 'prijata'], true) && !$o['zaplaceno']; $platit = $plati ? platebniText($o) : ''; $udaje = $plati ? platebniUdaje($o) : [];
    $predmet = radekTextu($proFirmu ? "Nová objednávka {$o['cislo']}, " . koruny($o['celkem']) : dopln($m['predmet'], $o), 150);
    $souhrn = [[$o['doprava']['nazev'], $o['doprava']['cena'] ? koruny($o['doprava']['cena']) : 'zdarma'], ['Platba ' . mb_strtolower(mb_substr($o['platba']['nazev'], 0, 1)) . mb_substr($o['platba']['nazev'], 1), $o['platba']['cena'] ? koruny($o['platba']['cena']) : 'bez příplatku']];
    $pozn = ($o['dph'] ? 'Ceny jsou včetně DPH.' : 'Nejsme plátci DPH, cena je konečná.') . (array_filter(array_column($o['polozky'], 'zanovni')) ? " U zánovního telefonu můžete vadu vytknout do 12\u{a0}měsíců od převzetí." : '');
    $adresa = [$z['jmeno'], $z['ulice'], "{$z['psc']} {$z['mesto']}"]; $kratce = $druh !== 'pripravena' && $z['firma'] === '' && kam($o) === $adresa;   // stejná adresa se neopakuje
    $odberatel = $kratce ? [$z['telefon'], $z['email']] : array_filter([$z['jmeno'], $z['firma'], $z['ico'] ? "IČO {$z['ico']}" . ($z['dic'] ? ", DIČ {$z['dic']}" : '') : '', $z['ulice'], "{$z['psc']} {$z['mesto']}", $z['telefon'], $z['email']]);
    $casti = array_filter([['box' => 'Výdejní místo', 'prodejna' => 'Vyzvednutí'][$o['doprava']['id']] ?? 'Kam to pošleme' => $druh === 'pripravena' ? '' : implode("\n", kam($o)), $kratce ? 'Kontakt na vás' : 'Vaše údaje' => implode("\n", $odberatel), 'Poznámka zákazníka' => $proFirmu ? $z['poznamka'] : '']);   // zákazníkovi ne, šel by tak přes nás poslat cizí text komukoli
    $kdo = implode("\n", array_filter([implode(', ', array_filter([$f['firma'], $f['ico'] ? "IČO {$f['ico']}" : '', $f['dic'] ? "DIČ {$f['dic']}" : ''])), trim("{$f['ulice']}, {$f['psc']} {$f['mesto']}", ' ,'), $f['zapis']]));
    $zprava = ''; $odkaz = '';
    if ($proFirmu) { $zprava = 'Přišla nová objednávka. ' . (cekaNaUdaje($o) ? 'Druhý e-mail s platebními údaji' : 'Druhý e-mail s potvrzením') . ' se sám nepošle, upravíte ho a odešlete ve správě.'; if (nastaveni()['adresa'] !== '') $odkaz = nastaveni()['adresa'] . "sprava.php?s=objednavky&p={$o['cislo']}"; }

    $t = ($proFirmu ? "$zprava\n" . ($odkaz !== '' ? "$odkaz\n" : '') . "\nTohle dostal zákazník:\n\n" : '') . "$uvod\n\n";
    if ($udaje) { $t .= "PLATEBNÍ ÚDAJE\n"; foreach ($udaje as $a => $b) $t .= "$a: $b\n"; $t .= $platit !== '' ? "\n$platit\n\n" : "\n"; } elseif ($platit !== '') $t .= "PLATBA\n$platit\n\n";
    $t .= "Objednávka {$o['cislo']} z " . date('j. n. Y', $o['cas']) . "\n"; foreach ($o['polozky'] as $x) $t .= '- ' . ($x['ks'] > 1 ? "{$x['ks']}\u{a0}× " : '') . $x['nazev'] . ($x['varianta'] !== '' ? ", {$x['varianta']}" : '') . ': ' . koruny($x['cena'] * $x['ks']) . "\n";
    foreach ($souhrn as [$a, $b]) $t .= "- $a: $b\n"; $t .= 'Celkem: ' . koruny($o['celkem']) . "\n$pozn\n";
    foreach ($casti as $h => $x) $t .= "\n" . mb_strtoupper($h) . "\n$x\n"; foreach ([$info, $zaver, $kdo] as $x) if ($x !== '') $t .= "\n$x\n";

    [$html, $obrazky] = vzhledMailu($druh, $o, ['predmet' => $predmet, 'uvod' => $uvod, 'udaje' => $udaje, 'platit' => $platit, 'souhrn' => $souhrn, 'pozn' => $pozn, 'casti' => $casti, 'info' => $info, 'zaver' => $zaver, 'firma' => $kdo,
        'zahlavi' => $udaje ? "Zaplaťte {$udaje['Částka']} na účet {$udaje['Číslo účtu']}, variabilní symbol {$udaje['Variabilní symbol']}." : "Objednávka {$o['cislo']}, celkem " . koruny($o['celkem']) . '.',
        'zprava' => $proFirmu ? '<p style="margin:0 0 26px;padding:14px 18px;background:' . MAIL_BARVY['plocha'] . ';font-size:15px">' . mailText($zprava) . ($odkaz !== '' ? '<br><a href="' . mailText($odkaz) . '" style="font-weight:bold;color:' . MAIL_BARVY['hlava'] . '">Otevřít objednávku ve správě</a>' : '') . '<br>Níž je e-mail, který dostal zákazník.</p>' : '']);
    return [$predmet, $t, $html, $obrazky];
}
/** Obchodní podmínky a poučení o vrácení jako text do přílohy potvrzení. */
function prilohy(): array {
    $o = [];
    foreach (['obchodni-podminky' => 'Obchodni-podminky.txt', 'vraceni' => 'Vraceni-zbozi.txt'] as $f => $jmeno) {
        $s = doplnOstre((string) file_get_contents(__DIR__ . "/ostre/$f.html"));
        if (!preg_match('~<main[^>]*>(.*?)</main>~s', $s, $m)) continue;
        $s = preg_replace(['~<details class="inf-obsah-mob".*?</details>~s', '~\x{2060}~u', '~<(script|style|nav|svg|template|button|select)\b.*?</\1>~s', '~<!--.*?-->~s', '~\s+~u', '~<li[^>]*>~', '~</t[dh]>~', '~<(h[1-6])[^>]*>~', '~</(p|h[1-6]|li|tr|div|section|dt|dd|ul|ol|table)>|<br\s*/?>~'], ['', '', '', '', ' ', '- ', ' | ', "\n\n", "\n"], $m[1]) ?? '';
        $s = html_entity_decode(strip_tags($s), ENT_QUOTES, 'UTF-8');
        $o[$jmeno] = "\u{feff}" . trim(preg_replace(['/[ \x{a0}]+/u', '/ *\n */', '/(\| ?)+\n/', '/\n{3,}/'], [' ', "\n", "\n", "\n\n"], $s) ?? '') . "\n";
    }
    return $o;
}
function posliMail(string $komu, array $mail, string $odpovedet = '', array $prilohy = []): bool {
    $od = firma()['email']; if ($od === '' || !function_exists('mail') || !filter_var($komu, FILTER_VALIDATE_EMAIL)) return false;
    [$predmet, $text, $html, $obrazky] = $mail; [$a, $b, $c] = array_map(function ($x) { return $x . bin2hex(random_bytes(12)); }, ['a', 'b', 'c']); $nl = "\r\n";
    $cast = function (string $typ, string $s, string $dalsi = '') use ($nl): string { return "Content-Type: $typ{$nl}Content-Transfer-Encoding: base64$nl$dalsi$nl" . chunk_split(base64_encode($s), 76, $nl); };
    // obrázky jdou s e-mailem, poštovní programy je pak neblokují jako stahované z webu
    $h = "--$c$nl" . $cast('text/html; charset=UTF-8', $html); foreach ($obrazky as $k => $s) $h .= "--$c$nl" . $cast(substr($s, -3) === 'png' ? 'image/png' : 'image/jpeg', (string) file_get_contents($s), "Content-ID: <$k>{$nl}Content-Disposition: inline; filename=\"" . basename($s) . "\"$nl");
    $alt = "--$a$nl" . $cast('text/plain; charset=UTF-8', str_replace("\n", $nl, $text)) . "--$a{$nl}Content-Type: multipart/related; type=\"text/html\"; boundary=\"$c\"$nl$nl$h--$c--$nl--$a--$nl"; $typ = "multipart/alternative; boundary=\"$a\"";
    if ($prilohy) {
        $alt = "--$b{$nl}Content-Type: $typ$nl$nl$alt"; $typ = "multipart/mixed; boundary=\"$b\"";
        foreach ($prilohy as $jmeno => $s) $alt .= "--$b$nl" . $cast('text/plain; charset=UTF-8', str_replace("\n", $nl, $s), "Content-Disposition: attachment; filename=\"$jmeno\"$nl");
        $alt .= "--$b--$nl";
    }
    $hl = ['From' => mb_encode_mimeheader('Ohryzek', 'UTF-8', 'B') . " <$od>", 'Reply-To' => $odpovedet !== '' ? $odpovedet : $od, 'MIME-Version' => '1.0', 'Content-Type' => $typ, 'Auto-Submitted' => 'auto-generated'];
    $pr = mb_encode_mimeheader($predmet, 'UTF-8', 'B', $nl);
    return @mail($komu, $pr, $alt, $hl, "-f$od") || @mail($komu, $pr, $alt, $hl);   // některé hostingy odesílatele obálky nastavit nedovolí
}
/** Pošle zákazníkovi e-mail a zapíše to k objednávce. */
function napis(string $druh, array $o): bool {
    $ok = posliMail($o['zakaznik']['email'], sestavMail($druh, $o), '', $druh === 'prijata' ? prilohy() : []);
    zmenObjednavku($o['cislo'], function ($x) use ($druh, $ok) { $x['deje'][] = [time(), ($ok ? 'E-mail odeslaný: ' : 'E-mail se nepovedlo odeslat: ') . mb_strtolower(MAILY[$druh]), $ok]; $x['posledni'] = $druh; return $x; });
    return $ok;
}
