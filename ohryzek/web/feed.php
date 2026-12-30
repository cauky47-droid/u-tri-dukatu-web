<?php
/* XML feed pro Heureku a Zboží.cz. Ceny, sklad a skryté zboží bere živě ze správy, vydává ho brana.php jen za ostrého provozu. */
if (!defined('DATA')) { http_response_code(404); exit; }

const FEED_KAT = 'Heureka.cz | Elektronika | Mobily, tablety, nositelná elektronika | ';
/** Kategorie podle stromu Heureky (heureka-sekce.xml). Začátek adresy produktu => kategorie, telefony se berou podle druhu zboží. */
const FEED_KATEGORIE = [
    'apple-silikonovy-kryt' => FEED_KAT . 'Příslušenství k mobilům | Pouzdra, skla, fólie | Pouzdra a kryty na mobilní telefony | Pouzdra a kryty na mobilní telefony Apple',
    'apple-pruhledny-kryt' => FEED_KAT . 'Příslušenství k mobilům | Pouzdra, skla, fólie | Pouzdra a kryty na mobilní telefony | Pouzdra a kryty na mobilní telefony Apple',
    'apple-kryt' => FEED_KAT . 'Příslušenství k mobilům | Pouzdra, skla, fólie | Pouzdra a kryty na mobilní telefony | Pouzdra a kryty na mobilní telefony Apple',
    'fixed-magpure' => FEED_KAT . 'Příslušenství k mobilům | Pouzdra, skla, fólie | Pouzdra a kryty na mobilní telefony | Pouzdra a kryty na mobilní telefony Apple',
    'fixed-full-cover' => FEED_KAT . 'Příslušenství k mobilům | Pouzdra, skla, fólie | Tvrzená skla pro mobilní telefony',
    'panzerglass' => FEED_KAT . 'Příslušenství k mobilům | Pouzdra, skla, fólie | Tvrzená skla pro mobilní telefony',
    'apple-magsafe-nabijecka' => FEED_KAT . 'Příslušenství k mobilům | Baterie a nabíječky pro mobily | Bezdrátové nabíječky',
    'fixed-magpowerstation' => FEED_KAT . 'Příslušenství k mobilům | Baterie a nabíječky pro mobily | Bezdrátové nabíječky',
    'apple-20w' => FEED_KAT . 'Příslušenství k mobilům | Baterie a nabíječky pro mobily | Nabíječky pro mobilní telefony',
    'apple-35w' => FEED_KAT . 'Příslušenství k mobilům | Baterie a nabíječky pro mobily | Nabíječky pro mobilní telefony',
    'apple-usb-c-kabel' => 'Heureka.cz | Elektronika | Počítače a notebooky | Příslušenství k počítačům | Kabely a konektory | USB kabely',
    'apple-magsafe-baterie' => 'Heureka.cz | Elektronika | Baterie a nabíjení | Powerbanky',
    '3mk-safecell' => 'Heureka.cz | Elektronika | Baterie a nabíjení | Powerbanky',
    'apple-finewoven' => 'Heureka.cz | Oblečení, obuv a doplňky | Módní doplňky | Peněženky a spony na peníze | Pouzdra na doklady a karty',
    'apple-airtag' => 'Heureka.cz | Auto-moto | Vše pro auta | Elektronika do auta | GPS navigace a příslušenství | GPS lokátory',
];
/** Kód dopravce podle číselníku Heureky (třeba Z_BOX, PPL). Dokud je prázdný, feed dopravu neuvádí. */
const FEED_DOPRAVCI = ['box' => '', 'kuryr' => ''];

/** Heureka bere jen písmena bez diakritiky, číslice, - a _, nejvýš 36 znaků. Dlouhé označení zkrátí a odliší otiskem. */
function feedId(string $s): string {
    $s = preg_replace('/[^A-Za-z0-9_-]+/', '-', $s);
    return strlen($s) <= 36 ? $s : substr($s, 0, 27) . '-' . substr(md5($s), 0, 8);
}
function feedKategorie(array $p): string {
    if ($p['kat'] === 'iphony') return FEED_KAT . 'Mobilní telefony';
    foreach (FEED_KATEGORIE as $zacatek => $k) if (strncmp($p['slug'], $zacatek, strlen($zacatek)) === 0) return $k;
    return '';
}
/** Celý název varianty: „Apple iPhone 17 256 GB černá", „Apple Silikonový kryt s MagSafe pro iPhone 17 černá". */
function feedNazev(array $p, array $v): string {
    $n = str_replace("\u{a0}", ' ', $p['nazev']); $o1 = str_replace(["\u{a0}", ' · '], ' ', $v['o1']);
    if (mb_stripos($n, $p['znacka']) !== 0) $n = "{$p['znacka']} $n";
    if ($o1 !== '' && $o1 !== 'Standard' && mb_stripos(str_replace(' ', '', $n), str_replace(' ', '', $o1)) === false) $n .= ($p['l1'] === 'Pro model' ? ' pro ' : ' ') . $o1;
    return trim($n . ' ' . mb_strtolower(str_replace("\u{a0}", ' ', (string) ($v['o2'] ?? ''))));
}
/** Zánovní telefony ve feedu nejsou: srovnávače je párují s novými a nabídka by klamala. Co není skladem, taky ne. */
function feed(array $katalog, array $skryte, string $adresa, bool $heureka): string {
    $t = function ($s): string { return htmlspecialchars(trim(preg_replace('/\s+/u', ' ', str_replace("\u{a0}", ' ', strip_tags((string) $s))) ?? ''), ENT_XML1 | ENT_QUOTES, 'UTF-8'); };
    $ob = obchod(); $dobirka = podleId($ob['platba'], 'dobirka'); $x = '<?xml version="1.0" encoding="utf-8"?>' . "\n<SHOP>\n";
    foreach ($katalog as $p) {
        if ($p['kat'] === 'zanovni' || in_array($p['slug'], $skryte, true) || ($kat = feedKategorie($p)) === '') continue;
        foreach ($p['varianty'] as $v) {
            if ($v['sklad'] < 1) continue;
            $jmeno = $t(feedNazev($p, $v));
            $x .= '<SHOPITEM><ITEM_ID>' . feedId($v['id']) . "</ITEM_ID><PRODUCTNAME>$jmeno</PRODUCTNAME>" . ($heureka ? "<PRODUCT>$jmeno</PRODUCT>" : '')
                . '<DESCRIPTION>' . $t($p['claim']) . '</DESCRIPTION><URL>' . $t($adresa . $p['url'] . '?v=' . substr((string) strrchr($v['id'], '~'), 1)) . '</URL><IMGURL>' . $t($adresa . 'assets/img/' . ($v['img'] ?? $p['foto']) . '-800.webp') . '</IMGURL>'
                . "<PRICE_VAT>{$v['cena']}</PRICE_VAT><MANUFACTURER>" . $t($p['znacka']) . '</MANUFACTURER><CATEGORYTEXT>' . $t($kat) . '</CATEGORYTEXT>';
            foreach ([$p['l1'] => $v['o1'], (string) ($p['l2'] ?? '') => $v['o2'] ?? ''] as $nazev => $hodnota) if ($nazev !== '' && $hodnota !== '' && $hodnota !== 'Standard') $x .= '<PARAM><PARAM_NAME>' . $t($nazev) . '</PARAM_NAME><VAL>' . $t($hodnota) . '</VAL></PARAM>';
            $x .= '<DELIVERY_DATE>0</DELIVERY_DATE>'; $dopravy = '';
            foreach ($ob['doprava'] as $d) if (($kod = FEED_DOPRAVCI[$d['id']] ?? '') !== '') {
                $c = $v['cena'] >= $ob['dopravaZdarmaOd'] ? 0 : $d['cena'];
                $dopravy .= "<DELIVERY><DELIVERY_ID>$kod</DELIVERY_ID><DELIVERY_PRICE>$c</DELIVERY_PRICE>" . ($dobirka && (!isset($dobirka['do']) || $v['cena'] + $c <= $dobirka['do']) ? '<DELIVERY_PRICE_COD>' . ($c + $dobirka['cena']) . '</DELIVERY_PRICE_COD>' : '') . '</DELIVERY>';
            }
            $x .= $dopravy !== '' ? $dopravy : ($heureka ? '<DELIVERY></DELIVERY>' : '');
            $x .= (count($p['varianty']) > 1 ? '<ITEMGROUP_ID>' . feedId($p['slug']) . '</ITEMGROUP_ID>' : '') . "</SHOPITEM>\n";
        }
    }
    return $x . "</SHOP>\n";
}
