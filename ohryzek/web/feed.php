<?php
/* XML feed pro Heureku a Zboží.cz. Ceny, sklad a skryté zboží bere živě ze správy, vydává ho brana.php jen za ostrého provozu. */
if (!defined('DATA')) { http_response_code(404); exit; }

const FEED_H = 'Heureka.cz | Elektronika | Mobily, tablety, nositelná elektronika | '; const FEED_Z = 'Telefony, navigace | ';
/** Druh zboží => kategorie podle stromu Heureky (heureka-sekce.xml) a podle číselníku Zboží.cz (static/categories.json). */
const FEED_KATEGORIE = [
    'telefon' => [FEED_H . 'Mobilní telefony', FEED_Z . 'Mobilní telefony'],
    'kryt' => [FEED_H . 'Příslušenství k mobilům | Pouzdra, skla, fólie | Pouzdra a kryty na mobilní telefony | Pouzdra a kryty na mobilní telefony Apple', FEED_Z . 'Telefonní příslušenství | Pouzdra na mobilní telefony'],
    'sklo' => [FEED_H . 'Příslušenství k mobilům | Pouzdra, skla, fólie | Tvrzená skla pro mobilní telefony', FEED_Z . 'Telefonní příslušenství | Ochranné fólie a skla pro mobilní telefony'],
    'bezdrat' => [FEED_H . 'Příslušenství k mobilům | Baterie a nabíječky pro mobily | Bezdrátové nabíječky', FEED_Z . 'Telefonní příslušenství | Nabíječky pro mobilní telefony a tablety'],
    'nabijecka' => [FEED_H . 'Příslušenství k mobilům | Baterie a nabíječky pro mobily | Nabíječky pro mobilní telefony', FEED_Z . 'Telefonní příslušenství | Nabíječky pro mobilní telefony a tablety'],
    'kabel' => ['Heureka.cz | Elektronika | Počítače a notebooky | Příslušenství k počítačům | Kabely a konektory | USB kabely', 'Počítače | Počítačové příslušenství | Kabely a konektory | Kabely | Datové kabely'],
    'powerbanka' => ['Heureka.cz | Elektronika | Baterie a nabíjení | Powerbanky', 'Elektronika | Baterie a nabíjení | Baterie a akumulátory | Powerbanky'],
    'penezenka' => ['Heureka.cz | Oblečení, obuv a doplňky | Módní doplňky | Peněženky a spony na peníze | Pouzdra na doklady a karty', 'Oblečení a móda | Módní doplňky | Peněženky a spony na peníze | Peněženky'],
    'lokator' => ['Heureka.cz | Auto-moto | Vše pro auta | Elektronika do auta | GPS navigace a příslušenství | GPS lokátory', FEED_Z . 'Lokátory'],
];
/** Začátek adresy produktu => druh zboží. */
const FEED_DRUHY = ['apple-silikonovy-kryt' => 'kryt', 'apple-pruhledny-kryt' => 'kryt', 'apple-kryt' => 'kryt', 'fixed-magpure' => 'kryt', 'fixed-full-cover' => 'sklo', 'panzerglass' => 'sklo', 'apple-magsafe-nabijecka' => 'bezdrat', 'fixed-magpowerstation' => 'bezdrat', 'apple-20w' => 'nabijecka', 'apple-35w' => 'nabijecka', 'apple-usb-c-kabel' => 'kabel', 'apple-magsafe-baterie' => 'powerbanka', '3mk-safecell' => 'powerbanka', 'apple-finewoven' => 'penezenka', 'apple-airtag' => 'lokator'];

/** Heureka bere jen písmena bez diakritiky, číslice, - a _, nejvýš 36 znaků. Dlouhé označení zkrátí a odliší otiskem. */
function feedId(string $s): string {
    $s = preg_replace('/[^A-Za-z0-9_-]+/', '-', $s);
    return strlen($s) <= 36 ? $s : substr($s, 0, 27) . '-' . substr(md5($s), 0, 8);
}
function feedKategorie(array $p, bool $heureka): string {
    $druh = $p['kat'] === 'iphony' ? 'telefon' : '';
    foreach (FEED_DRUHY as $zacatek => $d) if (strncmp($p['slug'], $zacatek, strlen($zacatek)) === 0) $druh = $d;
    return $druh === '' ? '' : FEED_KATEGORIE[$druh][$heureka ? 0 : 1];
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
    $t = function ($s): string { return htmlspecialchars(trim(preg_replace('/\s+/u', ' ', str_replace("\u{a0}", ' ', (string) $s)) ?? ''), ENT_XML1 | ENT_QUOTES, 'UTF-8'); };
    $ob = obchod(); $dobirka = podleId($ob['platba'], 'dobirka'); $x = '<?xml version="1.0" encoding="utf-8"?>' . ($heureka ? "\n<SHOP>\n" : "\n<SHOP xmlns=\"http://www.zbozi.cz/ns/offer/1.0\">\n");
    foreach ($katalog as $p) {
        if ($p['kat'] === 'zanovni' || in_array($p['slug'], $skryte, true) || ($kat = feedKategorie($p, $heureka)) === '') continue;
        foreach ($p['varianty'] as $v) {
            if ($v['sklad'] < 1) continue;
            $jmeno = $t(feedNazev($p, $v));
            $x .= '<SHOPITEM><ITEM_ID>' . feedId($v['id']) . "</ITEM_ID><PRODUCTNAME>$jmeno</PRODUCTNAME>" . ($heureka ? "<PRODUCT>$jmeno</PRODUCT>" : '')
                . '<DESCRIPTION>' . $t($p['claim']) . '</DESCRIPTION><URL>' . $t($adresa . $p['url'] . '?v=' . substr((string) strrchr($v['id'], '~'), 1)) . '</URL><IMGURL>' . $t($adresa . 'assets/img/' . ($v['img'] ?? $p['foto']) . '-800.webp') . '</IMGURL>'
                . "<PRICE_VAT>{$v['cena']}</PRICE_VAT><MANUFACTURER>" . $t($p['znacka']) . '</MANUFACTURER><CATEGORYTEXT>' . $t($kat) . '</CATEGORYTEXT>';
            foreach ([$p['l1'] => $v['o1'], (string) ($p['l2'] ?? '') => $v['o2'] ?? ''] as $nazev => $hodnota) if ($nazev !== '' && $hodnota !== '' && $hodnota !== 'Standard') $x .= '<PARAM><PARAM_NAME>' . $t($nazev) . '</PARAM_NAME><VAL>' . $t($hodnota) . '</VAL></PARAM>';
            $x .= '<DELIVERY_DATE>0</DELIVERY_DATE>'; $dopravy = '';
            foreach ($ob['doprava'] as $d) foreach (($kdo = dopravce($d['id'])) ? ($heureka ? $kdo[1] : [$kdo[2]]) : [] as $kod) {
                $c = $v['cena'] >= $ob['dopravaZdarmaOd'] ? 0 : $d['cena'];
                $dopravy .= "<DELIVERY><DELIVERY_ID>$kod</DELIVERY_ID><DELIVERY_PRICE>$c</DELIVERY_PRICE>" . ($dobirka && (!isset($dobirka['do']) || $v['cena'] + $c <= $dobirka['do']) ? '<DELIVERY_PRICE_COD>' . ($c + $dobirka['cena']) . '</DELIVERY_PRICE_COD>' : '') . '</DELIVERY>';
            }
            $x .= $dopravy !== '' ? $dopravy : ($heureka ? '<DELIVERY></DELIVERY>' : '');
            $x .= (count($p['varianty']) > 1 ? '<ITEMGROUP_ID>' . feedId($p['slug']) . '</ITEMGROUP_ID>' : '') . "</SHOPITEM>\n";
        }
    }
    return $x . "</SHOP>\n";
}
