<?php
/* Vydává stránky: vybere ukázku, nebo ostrou podobu, doplní ceny, texty a firmu ze správy a vynechá skryté zboží. */
require __DIR__ . '/spolecne.php';
const JEN_S_NABIDKOU = ['index.html', 'pracky.html', 'chlazeni.html', 'mycky.html', 'vareni.html', 'male.html', 'rozbalene.html', 'vyprodej.html', 'kosik.html', 'pokladna.html', 'hledani.html', 'oblibene.html'];
const MIMO_VYHLEDAVACE = ['kosik.html', 'pokladna.html', 'hledani.html', 'oblibene.html', 'ucet.html', 'vyprodej.html', 'nabidka.html', 'neprodavame.html', 'nenalezeno.html'];

$f = is_string($_GET['f'] ?? null) ? $_GET['f'] : '';
if ($f === 'sprava') { header('Location: ' . preg_replace('~[^/]*$~', '', (string) $_SERVER['SCRIPT_NAME']) . 'sprava.php', true, 302); exit; }
$n = nastaveni(); [$spravce, $nahled] = stavSpravce(); $ostry = $n['ostry'] || $nahled;
$vse = array_column(katalogPuvodni(), 'slug');
$skryte = $n['nabidka'] ? array_values(array_intersect($vse, $n['skryte'])) : $vse;
$ven = $spravce ? ($nahled ? array_values(array_intersect($vse, $n['skryte'])) : []) : $skryte;   // náhled ukazuje web tak, jak ho po spuštění uvidí zákazník
header('Cache-Control: no-cache, private');

if ($f === 'robots.txt') {
    header('Content-Type: text/plain; charset=utf-8');
    echo $n['ostry'] ? "User-agent: *\nDisallow: /sprava.php\n" . ($n['adresa'] ? "Sitemap: {$n['adresa']}sitemap.xml\n" : '') : "User-agent: *\nDisallow: /\n";
    exit;
}
if ($f === 'sitemap.xml') {
    if (!$n['ostry'] || !$n['adresa']) { http_response_code(404); exit; }
    header('Content-Type: application/xml; charset=utf-8');
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    foreach (glob(__DIR__ . '/ostre/*.html') as $x) {
        $x = basename($x); if (in_array($x, MIMO_VYHLEDAVACE, true) || in_array(substr($x, 0, -5), $skryte, true) || (!$n['nabidka'] && in_array($x, JEN_S_NABIDKOU, true))) continue;
        echo '<url><loc>' . htmlspecialchars($n['adresa'] . ($x === 'index.html' ? '' : $x), ENT_XML1) . '</loc></url>';
    }
    echo '</urlset>'; exit;
}
if ($f === 'feed/heureka.xml' || $f === 'feed/zbozi.xml') {
    header('Content-Type: application/xml; charset=utf-8');
    if ($ostry && (!$n['ostry'] || !$n['adresa'])) { http_response_code(404); exit; }
    $soubor = __DIR__ . ($ostry ? '/ostre' : '') . "/$f";
    if (!is_file($soubor)) { http_response_code(404); exit; }
    $xml = (string) file_get_contents($soubor);
    if ($ostry) $xml = str_replace("\u{27e6}adresa\u{27e7}", htmlspecialchars($n['adresa'], ENT_XML1), $xml);
    $xml = preg_replace_callback('~<!--z:([^>]+)-->(.*?)<!--/z-->~s', function ($m) use ($ven) { return in_array($m[1], $ven, true) ? '' : $m[2]; }, $xml) ?? $xml;
    $ceny = []; foreach (katalog($ostry) as $p) foreach ($p['varianty'] as $v) $ceny[$v['id']] = $ostry ? $v['cena'] : min($v['cena'], $v['akce']);
    $xml = preg_replace_callback('~<!--c:([^>]+)-->(\d+)<!--/c-->~', function ($m) use ($ceny) { return (string) ($ceny[$m[1]] ?? $m[2]); }, $xml) ?? $xml;
    echo $xml;
    exit;
}
if ($f === 'katalog.js') {
    header('Content-Type: text/javascript; charset=utf-8');
    $k = array_values(array_filter(katalog($ostry), function ($p) use ($ven) { return !in_array($p['slug'], $ven, true); }));
    $js = (string) file_get_contents(__DIR__ . '/assets/js/katalog.js');
    $obchod = $ostry ? (string) file_get_contents(__DIR__ . '/ostre/obchod.js') : substr($js, strpos($js, "\n") + 1);
    if ($ostry && !firma()['dic']) $obchod .= "window.OBCHOD.dph=false;\n";
    if (!$ostry && !array_filter($k, 'zlevneno')) $obchod .= "window.OBCHOD.bezAkce=true;\n";   // nic zlevněného: výprodej se neukáže
    echo 'window.KATALOG=' . json_encode($k, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . ";\n" . $obchod;
    exit;
}
header('Content-Type: text/html; charset=utf-8');
if (!preg_match('/^[a-z0-9-]+\.html$/D', $f) || !is_file(__DIR__ . "/$f")) {
    http_response_code(404);
    $f = 'nenalezeno.html';
} elseif (in_array(substr($f, 0, -5), $ven, true)) {
    http_response_code(404); $f = $n['nabidka'] || $nahled ? 'neprodavame.html' : 'nabidka.html';
} elseif (!$n['nabidka'] && !$spravce && in_array($f, JEN_S_NABIDKOU, true)) {
    $f = 'nabidka.html';
}
$html = (string) file_get_contents(__DIR__ . ($ostry ? '/ostre' : '') . "/$f");
$html = popisStranky(doplnZbozi($html, katalog($ostry), $ven), substr($f, 0, -5), upravy());
if ($ostry) {
    $html = str_replace('⟦platiod⟧', datumSlovy($n['ostry'] && $n['od'] ? $n['od'] : date('Y-m-d')), doplnFirmu($html, firma()));
    if (in_array($f, MIMO_VYHLEDAVACE, true)) $html = str_replace('content="index, follow"', 'content="noindex, follow"', $html);
    elseif ($n['ostry'] && $n['adresa']) $html = str_replace('</head>', '<link rel="canonical" href="' . htmlspecialchars($n['adresa'] . ($f === 'index.html' ? '' : $f), ENT_QUOTES) . "\">\n</head>", $html);
}
$tridy = array_filter([$spravce ? 'spravce' : '', $spravce && !$nahled && !$n['nabidka'] ? 'spravce-skryto' : '', !$spravce && !$n['nabidka'] ? 'bez-nabidky' : '']);
if ($tridy) $html = str_replace('<html lang="cs"', '<html lang="cs" class="' . implode(' ', $tridy) . '"', $html);
if ($nahled && !$n['ostry']) $html = preg_replace('/<body[^>]*>/', '$0<div class="nahled-lista" role="note">Náhled ostrého provozu, vidíte ho jen vy. <a href="sprava.php?s=provoz">Zpět do správy</a></div>', $html, 1);
echo $html;

/** Ceny, slevy a popisy podle správy. Značky <data> a <!--p:…--> z cesty zmizí. */
function doplnZbozi(string $html, array $katalog, array $ven): string {
    $p = $v = $kat = []; $upravy = upravy();
    foreach ($katalog as $x) { $p[$x['slug']] = $x; foreach ($x['varianty'] as $y) $v[$y['id']] = $y; if (!in_array($x['slug'], $ven, true)) $kat[$x['kat']][] = $x; }
    $kc = function ($c): string { return number_format((float) $c, 0, ',', "\u{a0}") . "\u{a0}Kč"; };
    $nej = function (string $kde, string $podle) use ($p, $v, $kat): ?array {
        if (strpos($kde, ',')) { $n = null; foreach (explode(',', $kde) as $i) if (isset($v[$i]) && (!$n || $v[$i][$podle] < $n[$podle])) $n = $v[$i]; return $n; }
        if ($kde[0] !== '@') return isset($p[$kde]) ? nejlevnejsi($p[$kde], $podle) : ($v[$kde] ?? null);
        $n = null; foreach ($kat[substr($kde, 1)] ?? [] as $x) { $y = nejlevnejsi($x, $podle); if (!$n || $y[$podle] < $n[$podle]) $n = $y; } return $n;
    };
    $sleva = function (string $kde) use ($p, $v): int { return (int) ($v[$kde]['sleva'] ?? $p[explode('~', $kde)[0]]['sleva'] ?? 0); };
    // dlaždice nejlevnějšího spotřebiče: z připravených zůstane ta správná
    if (preg_match('~<!--n:([^>]+)-->(.*?)<!--/n-->~s', $html, $d)) {
        $lev = []; foreach (['akce', 'cena'] as $co) foreach (array_merge([], ...array_values($kat)) as $x) if (!isset($lev[$co]) || nejlevnejsi($x, $co)[$co] < nejlevnejsi($lev[$co], $co)[$co]) $lev[$co] = $x;
        $dl = function (string $slug, string $trida) use ($d, $html): string {
            $t = $slug === $d[1] ? $d[2] : (preg_match('~<template data-n="' . $slug . '">(.*?)</template>~s', $html, $m) ? $m[1] : '');
            return $trida ? str_replace('class="po po-cenova"', "class=\"po po-cenova $trida\"", $t) : $t;
        };
        // ve výprodeji může být nejlevnější jiný spotřebič než jindy
        $jina = !$lev ? '' : ($lev['akce'] === $lev['cena'] ? $dl($lev['cena']['slug'], '') : $dl($lev['akce']['slug'], 'v-akci') . $dl($lev['cena']['slug'], 'bez-akce'));
        $html = preg_replace('~<template data-n=.*?</template>~s', '', str_replace($d[0], $jina, $html)) ?? $html;
    }
    // skryté zboží: kusy stránky, karty, odkazy a ceny v textu
    $html = preg_replace_callback('~<!--z:([^>]+)-->(.*?)<!--/z-->~s', function ($m) use ($ven) { return array_intersect(explode('+', $m[1]), $ven) ? '' : $m[2]; }, $html) ?? $html;
    $html = preg_replace_callback('~<!--v:(do|od):([\d-]+)-->(.*?)<!--/v-->~s', function ($m) { return (date('Y-m-d') < $m[2]) === ($m[1] === 'do') ? $m[3] : ''; }, $html) ?? $html;   // výkup stojí, nebo běží
    $html = preg_replace_callback('~<!--k:(\w+)-->(.*?)<!--/k-->~s', function ($m) use ($kat) { return empty($kat[$m[1]]) ? '' : $m[2]; }, $html) ?? $html;
    $html = preg_match('~id="kat-mrizka"~', $html) && !preg_match('~<li data-slug=~', $html)
        ? (preg_replace('~<div class="obal kat" id="katalog".*?<template id="kat-prazdno">(.*?)</template>~s', '$1', $html) ?? $html) : (preg_replace('~<template id="kat-prazdno">.*?</template>~s', '', $html) ?? $html);
    // výprodejové položky bez slevy
    $html = preg_replace_callback('~<li[^>]* data-vyp="([^"]+)".*?</article>.*?</li>~s', function ($m) use ($p, $ven) { return in_array($m[1], $ven, true) || !zlevneno($p[$m[1]]) ? '' : $m[0]; }, $html) ?? $html;
    if ($ven) $html = preg_replace_callback('~<article class="karta" data-slug="([^"]+)">.*?</article>~s', function ($m) use ($ven) { return in_array($m[1], $ven, true) ? '' : $m[0]; }, $html) ?? '';
    if ($ven) {
        $re = implode('|', array_map('preg_quote', $ven));
        $html = preg_replace("~<a [^>]*href=\"(?:$re)\.html[^\"]*\"[^>]*>(.*?)</a>~s", '<span>$1</span>', $html) ?? $html;
        $html = preg_replace("~<span class=\"v-akci\"><data data-c=\"(?:$re)(?:\~\d+)?\|[^\"]*\">[^<]*</data></span><span class=\"bez-akce\"><data [^>]*>[^<]*</data></span>~", 'teď nemáme', $html) ?? $html;
        $html = preg_replace("~<data data-c=\"(?:$re)(?:\~\d+)?\|cena\">[^<]*</data>~", 'teď nemáme', $html) ?? $html;
    }
    $html = preg_replace_callback('~<(p|span) class="stitek[^"]*v-akci"( data-sleva)?>−<data data-c="([^"|]+)\|sleva">.*?</\1>~s', function ($m) use ($sleva) { return $sleva($m[3]) ? $m[0] : ($m[2] ? "<$m[1] class=\"stitek stitek-akce v-akci\" data-sleva hidden></$m[1]>" : ''); }, $html) ?? $html;
    $html = preg_replace_callback('~(<p class="n-30 v-akci" data-n30)(>.*?data-c="([^"|]+)\|)~s', function ($m) use ($v) { $x = $v[$m[3]] ?? null; return $m[1] . ($x && $x['akce'] >= $x['cena'] ? ' hidden' : '') . $m[2]; }, $html) ?? $html;
    // sekce, ze kterých se skryté zboží ztratilo celé
    foreach (['~<section class="rada (?:(?!</section>).)*<ul class="rada-in">\s*</ul>.*?</section>~s', '~<section class="[^"]*\bpotreba"(?:(?!</section>).)*<div class="potreba-in">\s*</div>.*?</section>~s',
        '~<section class="dop (?:(?!</section>).)*<ul class="dop-seznam">\s*</ul>.*?</section>~s', '~<section class="sekce"><div class="obal"><div class="sekce-hl"><h2>[^<]*</h2></div><div class="mrizka">\s*</div></div></section>~s', '~<optgroup[^>]*>\s*</optgroup>~'] as $r) $html = preg_replace($r, '', $html) ?? $html;
    if (strpos($html, 'class="sekce obal prisl"') && (!strpos($html, 'name="model"') || !strpos($html, '<li data-sedi='))) $html = preg_replace('~<section class="sekce obal prisl".*?</section>\s*</div>.*?</section>~s', '', $html) ?? $html;
    $html = preg_replace_callback('~<section class="vyp-sk".*?</section>~s', function ($m) { return strpos($m[0], '<li') ? $m[0] : ''; }, $html) ?? $html;
    $html = preg_replace_callback('~ <s><span class="vh">běžná cena </span><data data-c="([^"|]+)\|puvodni">.*?</s>~s', function ($m) use ($nej) { $x = $nej($m[1], 'akce'); return $x && $x['akce'] >= $x['cena'] ? '' : $m[0]; }, $html) ?? $html;
    $html = preg_replace_callback('~<span>běžně <data data-c="([^"|]+)\|puvodni">.*?</data></span>~s', function ($m) use ($nej) { $x = $nej($m[1], 'akce'); return $x && $x['akce'] >= $x['cena'] ? '' : $m[0]; }, $html) ?? $html;
    // řazení výprodeje čte čísla z atributů
    $html = preg_replace_callback('~data-vyp="([^"]+)" data-druh="([^"]*)" data-sleva="\d+" data-koruny="\d+" data-cena="\d+"~', function ($m) use ($p) {
        $x = nejlevnejsi($p[$m[1]], 'akce'); return "data-druh=\"$m[2]\" data-sleva=\"{$p[$m[1]]['sleva']}\" data-koruny=\"" . max(uspory($p[$m[1]])) . "\" data-cena=\"{$x['akce']}\"";
    }, $html) ?? $html;
    $html = preg_replace_callback('~<data data-c="([^"|]+)\|(\w+)(?::(\d+))?">(.*?)</data>~s', function ($m) use ($p, $v, $nej, $kc, $sleva) {
        [, $kde, $co, $n, $bylo] = $m;
        if ($co === 'sleva') return (string) $sleva($kde);
        if (strpos($kde, '^')) { [$a, $b] = explode('^', $kde); return isset($v[$a], $v[$b]) ? $kc(max(0, $v[$a][$co] - $v[$b][$co])) : $bylo; }
        $x = $nej($kde, $co === 'cena' ? 'cena' : 'akce'); if (!$x) return $bylo;
        if ($co === 'uspora') { $u = isset($p[$kde]) ? uspory($p[$kde]) : [$x['cena'] - $x['akce']]; return (min($u) === max($u) ? '' : "až\u{a0}") . $kc(max($u)); }
        $c = $x[$co === 'puvodni' ? 'cena' : $co];
        return $kc($n ? ceil($c / (int) $n) : $c);
    }, $html) ?? $html;
    $html = preg_replace_callback('~<small data-od="([^"|]+)\|(cena|akce)">.*?</small>~', function ($m) use ($p, $v) { $x = $p[$m[1]]['varianty'] ?? array_intersect_key($v, array_flip(explode(',', $m[1]))); return count(array_unique(array_column($x, $m[2]))) > 1 ? '<small>od</small> ' : ''; }, $html) ?? $html;
    $rozsah = function (string $k, string $pred, string $mezi) use ($kat): string {
        $s = array_filter(array_column($kat[$k] ?? [], 'sleva')); if (!$s) return '';
        return $pred . min($s) . (min($s) === max($s) ? '' : $mezi . max($s));
    };
    $html = preg_replace_callback('~<data data-r="\*\|o">.*?</data>~s', function () use ($rozsah) {
        $o = []; foreach (['pracky' => 'pračky', 'chlazeni' => 'chlazení', 'mycky' => 'myčky', 'vareni' => 'sporáky', 'male' => 'malé spotřebiče', 'rozbalene' => 'rozbalené'] as $k => $t) if ($r = $rozsah($k, "o\u{a0}", " až\u{a0}")) $o[] = "$t $r\u{a0}%";
        $k = array_pop($o); return $k === null ? 'vybrané zboží' : ($o ? implode(', ', $o) . " a\u{a0}" : '') . $k;
    }, $html) ?? $html;
    $html = preg_replace_callback('~<div class="vyp-kat">(.*?)<data data-r="(\w+)\|-">.*?</data>(.*?)</div>~s', function ($m) use ($rozsah) { $r = $rozsah($m[2], '−', ' až −'); return $r ? "<div>$m[1]$r$m[3]</div>" : ''; }, $html) ?? $html;
    // popisy
    $html = preg_replace_callback('~(<p class="[^"]*") data-t="([^"]+)">(.*?)</p>~s', function ($m) use ($upravy) { return $m[1] . '>' . (isset($upravy[$m[2]]['claim']) ? text($upravy[$m[2]]['claim']) : $m[3]) . '</p>'; }, $html) ?? $html;
    $html = preg_replace_callback('~<!--p:([^|]+)\|(\w+)-->(.*?)<!--/p-->~s', function ($m) use ($upravy) {
        $t = $upravy[$m[1]]['texty'][$m[2]] ?? null; if ($t === null) return $m[3];
        if ($m[2] === 'perex') return $t === '' ? '' : '<p class="perex">' . text($t) . '</p>';
        [$h, $t] = is_array($t) ? $t : ['Komu sedne', $t]; if ($t === '') return '';
        $o = $h === '' ? '' : '<h2>' . text($h) . '</h2>';
        foreach (preg_split('/\R{2,}/u', $t) as $x) $o .= '<p>' . text(trim($x)) . '</p>';
        return strncmp($m[3], '<div>', 5) === 0 ? "<div>$o</div>" : $o;
    }, $html) ?? $html;
    // když správce smaže všechny texty, nezůstane po nich prázdné místo
    $html = str_replace('<div class="prokoho"></div>', '', $html);
    $html = preg_replace('~<section class="obal sekce cl-zbozi"[^>]*>(?:(?!</section>).)*<div class="mrizka">\s*</div></section>~s', '', $html) ?? $html;
    return preg_replace('~<section class="cteni [^"]*"><div class="obal cteni-in">(?:<div(?: class="cteni-t")?>\s*</div>\s*)+</div>\s*(?:<div class="cteni-f".*?</div>)?</section>~s', '', $html) ?? $html;
}
/** @return array<int,int> o kolik korun jsou varianty ve výprodeji levnější */
function uspory(array $p): array { return array_map(function ($v) { return $v['cena'] - $v['akce']; }, $p['varianty']); }
function datumSlovy(string $d): string { $t = (int) strtotime($d); return date('j', $t) . ".\u{a0}" . ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'][(int) date('n', $t) - 1] . ' ' . date('Y', $t); }
/** Přepsaný krátký popis patří i do popisu pro vyhledávače a náhledy odkazů. */
function popisStranky(string $html, string $slug, array $upravy): string {
    if (!isset($upravy[$slug]['claim'])) return $html;
    $puvodni = ''; foreach (katalogPuvodni() as $x) if ($x['slug'] === $slug) $puvodni = $x['claim'];
    return preg_replace_callback('~<meta (?:name|property)="(?:og:)?description" content="[^"]*">~', function ($t) use ($puvodni, $upravy, $slug) {
        $h = function (string $s): string { return htmlspecialchars(str_replace("\u{a0}", ' ', $s), ENT_QUOTES, 'UTF-8'); };
        return str_replace($h($puvodni), $h($upravy[$slug]['claim']), str_replace(["\u{a0}", '&nbsp;'], ' ', $t[0]));
    }, $html) ?? $html;
}
/** Text ze správy s pevnými mezerami za jednopísmennými předložkami a mezi číslem a jednotkou. */
function text(string $s): string {
    $s = preg_replace('/(?<![\p{L}\d])([kszvouai]) (?=\S)/iu', "$1\u{a0}", $s);
    $s = preg_replace('/(\d) (?=(?:GB|TB|Kč|mm|cm|W|mAh|Hz|Mpx|ks|%|\d{3})(?![\p{L}\d]))/u', "$1\u{a0}", $s);
    return htmlspecialchars((string) preg_replace('/iPhone (?=\d|Air|SE)/', "iPhone\u{a0}", $s), ENT_QUOTES, 'UTF-8');
}
