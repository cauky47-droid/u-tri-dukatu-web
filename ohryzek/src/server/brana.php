<?php
/* Vydává stránky a podle správy z nich vynechá skryté zboží. Skryté se tak nedostane ani do zdrojového kódu. */
require __DIR__ . '/spolecne.php';
const JEN_S_NABIDKOU = ['index.html', 'iphony.html', 'zanovni.html', 'prislusenstvi.html', 'vyprodej.html', 'porovnani.html', 'kosik.html', 'pokladna.html', 'hledani.html', 'oblibene.html'];

$f = (string) ($_GET['f'] ?? '');
$n = nastaveni(); $spravce = jeSpravce();
$vse = array_column(katalog(), 'slug');
$ven = $spravce ? [] : ($n['nabidka'] ? array_values(array_intersect($vse, $n['skryte'])) : $vse);
header('Cache-Control: no-cache, private');

if ($f === 'katalog.js') {
    header('Content-Type: text/javascript; charset=utf-8');
    $js = (string) file_get_contents(__DIR__ . '/assets/js/katalog.js');
    if (!$ven) { echo $js; exit; }
    $k = array_values(array_filter(katalog(), function ($p) use ($ven) { return !in_array($p['slug'], $ven, true); }));
    echo 'window.KATALOG=' . json_encode($k, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . ";\n" . substr($js, strpos($js, "\n") + 1);
    exit;
}
header('Content-Type: text/html; charset=utf-8');
if (!preg_match('/^[a-z0-9-]+\.html$/D', $f) || !is_file(__DIR__ . "/$f")) {
    http_response_code(404);
    $f = 'nenalezeno.html';
} elseif (in_array(substr($f, 0, -5), $ven, true)) {
    http_response_code(404); $f = 'nabidka.html';
} elseif (!$n['nabidka'] && !$spravce && in_array($f, JEN_S_NABIDKOU, true)) {
    $f = 'nabidka.html';
}
$html = (string) file_get_contents(__DIR__ . "/$f");
if ($ven) {
    $html = preg_replace_callback('~<article class="karta" data-slug="([^"]+)">.*?</article>~s', function ($m) use ($ven) { return in_array($m[1], $ven, true) ? '' : $m[0]; }, $html) ?? '';
}
$trida = $spravce ? ($n['nabidka'] ? 'spravce' : 'spravce spravce-skryto') : ($n['nabidka'] ? '' : 'bez-nabidky');
if ($trida) $html = str_replace('<html lang="cs"', '<html lang="cs" class="' . $trida . '"', $html);
echo $html;
