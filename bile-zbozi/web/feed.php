<?php
/* XML feed pro Heureku a Zboží.cz. Ceny, sklad a skryté zboží bere živě ze správy, vydává ho brana.php jen za ostrého provozu. */
if (!defined('DATA')) { http_response_code(404); exit; }

const FEED_H = 'Heureka.cz | Velké spotřebiče | '; const FEED_HK = FEED_H . 'Spotřebiče do kuchyně | ';
const FEED_Z = 'Domácí spotřebiče | '; const FEED_ZK = FEED_Z . 'Kuchyňské spotřebiče | ';
/** Typ z parametrů => kategorie podle stromu Heureky (heureka-sekce.xml) a podle číselníku Zboží.cz (static/categories.json). */
const FEED_KATEGORIE = [
    'Pračka' => [FEED_H . 'Pračky a sušičky | Pračky', FEED_Z . 'Praní a péče o prádlo | Pračky'],
    'Sušička' => [FEED_H . 'Pračky a sušičky | Sušičky prádla', FEED_Z . 'Praní a péče o prádlo | Sušičky'],
    'Chladnička s mrazničkou' => [FEED_HK . 'Chlazení a mražení | Lednice', FEED_ZK . 'Chlazení | Lednice'],
    'Mraznička' => [FEED_HK . 'Chlazení a mražení | Mrazáky', FEED_ZK . 'Chlazení | Mrazáky'],
    'Vestavná myčka' => [FEED_HK . 'Myčky nádobí', FEED_ZK . 'Myčky nádobí'],
    'Myčka' => [FEED_HK . 'Myčky nádobí', FEED_ZK . 'Myčky nádobí'],
    'Vestavná trouba' => [FEED_HK . 'Vaření a ohřívání | Vestavné trouby', FEED_ZK . 'Vaření | Vestavné trouby'],
    'Sporák' => [FEED_HK . 'Vaření a ohřívání | Sporáky', FEED_ZK . 'Vaření | Sporáky'],
    'Mikrovlnná trouba' => [FEED_HK . 'Vaření a ohřívání | Mikrovlnné trouby', FEED_ZK . 'Vaření | Mikrovlnné trouby'],
];

/** Heureka bere jen písmena bez diakritiky, číslice, - a _, nejvýš 36 znaků. Dlouhé označení zkrátí a odliší otiskem. */
function feedId(string $s): string {
    $s = preg_replace('/[^A-Za-z0-9_-]+/', '-', $s);
    return strlen($s) <= 36 ? $s : substr($s, 0, 27) . '-' . substr(md5($s), 0, 8);
}
function feedKategorie(string $typ, bool $heureka): string { return FEED_KATEGORIE[str_replace("\u{a0}", ' ', $typ)][$heureka ? 0 : 1] ?? ''; }
/** Celý název varianty: „Pračka LG FSR5A04WL bílá". */
function feedNazev(array $p, array $v): string { return trim(str_replace("\u{a0}", ' ', $p['nazev']) . ' ' . mb_strtolower(str_replace("\u{a0}", ' ', (string) ($v['o2'] ?? '')))); }
/** Označení modelu od výrobce, nejdelší slovo názvu s číslicí i písmenem („WGG244Z5CS"). */
function feedModel(string $nazev): string {
    preg_match_all('~[A-Z0-9][A-Z0-9/-]{3,}~', $nazev, $m); $a = array_filter($m[0], function ($x) { return preg_match('/\d/', $x) && preg_match('/[A-Z]/', $x); });
    usort($a, function ($x, $y) { return strlen($y) - strlen($x); }); return $a[0] ?? '';
}
/** Rozbalené kusy ve feedu nejsou: srovnávače je párují s novými a nabídka by klamala. Co není skladem, taky ne. */
function feed(array $katalog, array $skryte, string $adresa, bool $heureka): string {
    $t = function ($s): string { return htmlspecialchars(trim(preg_replace('/\s+/u', ' ', str_replace("\u{a0}", ' ', (string) $s)) ?? ''), ENT_XML1 | ENT_QUOTES, 'UTF-8'); };
    $ob = obchod(); $dobirka = podleId($ob['platba'], 'dobirka'); $x = '<?xml version="1.0" encoding="utf-8"?>' . ($heureka ? "\n<SHOP>\n" : "\n<SHOP xmlns=\"http://www.zbozi.cz/ns/offer/1.0\">\n");
    $udaje = json_decode((string) @file_get_contents(__DIR__ . '/ostre/feed.json'), true) ?: [];
    foreach ($katalog as $p) {
        $u = $udaje[$p['slug']] ?? ['typ' => '', 'par' => []];
        if ($p['kat'] === 'rozbalene' || in_array($p['slug'], $skryte, true) || ($kat = feedKategorie($u['typ'], $heureka)) === '') continue;
        foreach ($p['varianty'] as $v) {
            if ($v['sklad'] < 1) continue;
            $jmeno = $t(feedNazev($p, $v));
            $x .= '<SHOPITEM><ITEM_ID>' . feedId($v['id']) . "</ITEM_ID><PRODUCTNAME>$jmeno</PRODUCTNAME>" . ($heureka ? "<PRODUCT>$jmeno</PRODUCT>" : '')
                . '<DESCRIPTION>' . $t($p['claim']) . '</DESCRIPTION><URL>' . $t($adresa . $p['url'] . '?v=' . substr((string) strrchr($v['id'], '~'), 1)) . '</URL><IMGURL>' . $t($adresa . 'assets/img/' . ($v['img'] ?? $p['foto']) . '-800.webp') . '</IMGURL>'
                . "<PRICE_VAT>{$v['cena']}</PRICE_VAT><MANUFACTURER>" . $t($p['znacka']) . '</MANUFACTURER><CATEGORYTEXT>' . $t($kat) . '</CATEGORYTEXT>';
            if (($no = feedModel($p['nazev'])) !== '') $x .= '<PRODUCTNO>' . $t($no) . '</PRODUCTNO>';
            foreach ([$p['l1'] => $v['o1'], (string) ($p['l2'] ?? '') => $v['o2'] ?? ''] + $u['par'] as $nazev => $hodnota) if ($nazev !== '' && (string) $hodnota !== '' && $hodnota !== 'Standard') $x .= '<PARAM><PARAM_NAME>' . $t($nazev) . '</PARAM_NAME><VAL>' . $t($hodnota) . '</VAL></PARAM>';
            $x .= '<DELIVERY_DATE>0</DELIVERY_DATE>'; $dopravy = ''; $uz = [];   // dovoz i vynos může vézt tentýž dopravce, srovnávač chce každého jednou, a to nejlevnějšího
            foreach ($ob['doprava'] as $d) foreach (($kdo = dopravce($d['id'])) ? ($heureka ? $kdo[1] : [$kdo[2]]) : [] as $kod) {
                if (isset($uz[$kod])) continue; $uz[$kod] = 1;
                $c = $v['cena'] >= $ob['dopravaZdarmaOd'] ? 0 : $d['cena'];
                $dopravy .= "<DELIVERY><DELIVERY_ID>$kod</DELIVERY_ID><DELIVERY_PRICE>$c</DELIVERY_PRICE>" . ($dobirka && (!isset($dobirka['do']) || $v['cena'] + $c <= $dobirka['do']) ? '<DELIVERY_PRICE_COD>' . ($c + $dobirka['cena']) . '</DELIVERY_PRICE_COD>' : '') . '</DELIVERY>';
            }
            $x .= $dopravy !== '' ? $dopravy : ($heureka ? '<DELIVERY></DELIVERY>' : '');
            $x .= (count($p['varianty']) > 1 ? '<ITEMGROUP_ID>' . feedId($p['slug']) . '</ITEMGROUP_ID>' : '') . "</SHOPITEM>\n";
        }
    }
    return $x . "</SHOP>\n";
}
