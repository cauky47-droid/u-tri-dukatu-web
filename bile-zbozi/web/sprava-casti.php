<?php
/* Části správy: úprava zboží, údaje o firmě a spuštění ostrého provozu. Vkládá je sprava.php. */
if (!defined('SPRAVA')) { http_response_code(404); exit; }

/* ---------- společné prvky formulářů ---------- */
/** Po neúspěšném uložení vrátí to, co správce napsal, ne poslední uložený stav. */
function bylo(string $klic, $jinak) { $x = $GLOBALS['rozepsane'][$klic] ?? $jinak; return is_string($x) ? $x : $jinak; }
function pole(string $id, string $popis, string $hodnota, string $napoveda = '', string $dalsi = ''): string {
    $chyba = $GLOBALS['chyby'][$id] ?? ''; $k = array_filter([$napoveda ? "$id-n" : '', $chyba ? "$id-ch" : '']);
    return '<div class="pole' . ($chyba ? ' zle' : '') . "\"><label for=\"$id\">" . e($popis) . "</label><input id=\"$id\" name=\"$id\" value=\"" . e(bylo($id, $hodnota)) . '"' . ($k ? ' aria-describedby="' . implode(' ', $k) . '"' : '') . ($chyba ? ' aria-invalid="true"' : '') . " $dalsi>"
        . ($napoveda ? "<p class=\"nic\" id=\"$id-n\">" . e($napoveda) . '</p>' : '') . ($chyba ? "<p class=\"sp-chyba\" id=\"$id-ch\">" . e($chyba) . '</p>' : '') . '</div>';
}
function oblast(string $jmeno, string $popis, string $hodnota, int $radku): string {
    $id = 't-' . preg_replace('/\W+/', '-', $jmeno);
    return "<div class=\"pole\"><label for=\"$id\">" . e($popis) . "</label><textarea id=\"$id\" name=\"" . e($jmeno) . "\" rows=\"$radku\" maxlength=\"4000\"" . oznac($id) . '>' . e($hodnota) . '</textarea>' . chyba($id) . '</div>';
}
/** Tlačítko, které se nejdřív zeptá. Funguje i bez JavaScriptu. */
function sPotvrzenim(string $csrf, string $co, string $popis, string $dusledek, string $ano): string {
    return "<details class=\"sp-potvrd\"><summary>" . e($popis) . '</summary><form method="post">' . $csrf . "<input type=\"hidden\" name=\"co\" value=\"$co\"><p>" . e($dusledek) . '</p><button class="tl tl-obrys">' . e($ano) . '</button></form></details>';
}
function chyba(string $id): string { $x = $GLOBALS['chyby'][$id] ?? ''; return $x === '' ? '' : "<p class=\"sp-chyba\" id=\"$id-ch\">" . e($x) . '</p>'; }
function oznac(string $id): string { return isset($GLOBALS['chyby'][$id]) ? " aria-invalid=\"true\" aria-describedby=\"$id-ch\"" : ''; }

/* ---------- zboží ---------- */
function popisy(): array { return json_decode((string) @file_get_contents(__DIR__ . '/ostre/popisy.json'), true) ?: []; }
function najdiZbozi(string $slug, array $k): ?array { foreach ($k as $p) if ($p['slug'] === $slug) return $p; return null; }

/** @return string hláška o chybě, prázdná při úspěchu */
function ulozZbozi(string $slug): string {
    $p = najdiZbozi($slug, katalogPuvodni()); if (!$p) return 'Produkt neexistuje.';
    $m = []; $chyby = []; $ted = array_column(najdiZbozi($slug, katalog())['varianty'], 'sklad', 'id'); $prodano = prodano();
    // bere i 23 990, 23.990, 23 990 Kč, 23990,- a 23 990,00
    $cislo = function ($s, int $max) { $s = preg_replace('/[\s\x{a0}]/u', '', is_string($s) ? $s : '') ?? ''; $s = preg_replace('/(,(-+|–|00))?(Kč)?$/ui', '', $s) ?? ''; if (preg_match('/^\d{1,3}(\.\d{3})+$/D', $s)) $s = str_replace('.', '', $s); return preg_match('/^\d{1,7}$/D', $s) && (int) $s <= $max ? (int) $s : null; };
    $o1 = array_values(array_unique(array_column($p['varianty'], 'o1')));
    foreach ($p['varianty'] as $v) {
        $i = array_search($v['o1'], $o1, true); $j = substr($v['id'], strlen($slug) + 1);
        $c = $cislo($_POST['cena'][$i] ?? '', 999999); $s = $cislo($_POST['sklad'][$j] ?? '', 9999); $a = $_POST['akce'][$i] ?? ''; $a = is_string($a) ? trim($a) : '';
        $a = $a === '' ? $c : $cislo($a, 999999);
        if (!$c) $chyby["c$i"] = 'Napište cenu v celých korunách, třeba 23990.';
        elseif (!$a) $chyby["a$i"] = 'Napište cenu v celých korunách, třeba 21990, nebo nechte prázdné.';
        elseif ($a > $c) $chyby["a$i"] = 'Výprodejová cena je vyšší než běžná.';
        if ($s === null) $chyby["s$j"] = 'Napište celé číslo od 0 do 9999.';
        if ($chyby) continue;
        // sklad se mění o rozdíl proti tomu, co správce viděl, aby se neztratily objednávky přijaté mezitím
        $videl = $cislo($_POST['sklad0'][$j] ?? '', 9999) ?? $ted[$v['id']]; $s = max(0, $ted[$v['id']] + $s - $videl) + ($prodano[$v['id']] ?? 0);
        $x = [$c === $v['cena'] ? null : $c, $a === $v['akce'] ? null : $a, $s === $v['sklad'] ? null : $s];
        if (array_filter($x, 'is_int')) $m['v'][$v['id']] = $x;
    }
    $claim = radekTextu($_POST['claim'] ?? '', 160); if ($claim === '') $chyby['claim'] = 'Krátký popis nesmí být prázdný.';
    if ($chyby) { $GLOBALS['chyby'] = $chyby; return 'Nic se neuložilo. Opravte ' . (count($chyby) === 1 ? 'označené pole.' : 'označená pole, je jich ' . count($chyby) . '.'); }
    if ($claim !== radekTextu($p['claim'], 160)) $m['claim'] = $claim;
    $t = popisy()[$slug] ?? ['perex' => '', 'proKoho' => '', 'odstavce' => []];
    foreach (['perex', 'proKoho'] as $x) if ($t[$x] !== '') { $n = vicRadku($_POST[$x] ?? '', 4000); if ($n !== vicRadku($t[$x], 4000)) $m['texty'][$x] = $n; }
    foreach ($t['odstavce'] as $i => $puv) {
        if (!$puv) continue; [$h, $x] = $puv;   // odstavec, který stránka nezobrazuje
        $n = [radekTextu($_POST['nadpis'][$i] ?? '', 120), vicRadku($_POST['text'][$i] ?? '', 4000)];
        if ($n !== [radekTextu($h, 120), vicRadku($x, 4000)]) $m['texty'][(string) $i] = $n;
    }
    return zmen('upravy', [], function ($u) use ($slug, $m) { if ($m) $u[$slug] = $m; else unset($u[$slug]); return $u; }) ? '' : 'Uložení se nepovedlo. Složka data/ musí jít zapisovat.';
}

function skryto(array $n): string { return $n['nabidka'] ? '' : '<p class="sp-hl">Celá nabídka je teď skrytá, zákazníci zboží neuvidí. <a href="sprava.php">Zobrazit ji můžete v Přehledu.</a></p>'; }
function castZbozi(string $csrf): void {
    $k = katalog(); $n = nastaveni(); $u = upravy();
    $p = najdiZbozi(is_string($_GET['p'] ?? null) ? $_GET['p'] : '', $k);
    if ($p) { detailZbozi($p, $csrf, isset($u[$p['slug']])); return; }
    $kat = ['pracky' => 'Pračky a sušičky', 'chlazeni' => 'Chladničky a mrazáky', 'mycky' => 'Myčky nádobí', 'vareni' => 'Sporáky a trouby', 'male' => 'Mikrovlnky a ostatní', 'rozbalene' => 'Rozbalené a předváděcí']; ?>
<h1 class="sp-velky">Zboží</h1><p>Klikněte na název a přepište cenu, sklad nebo popis. Odškrtnutý produkt na webu není vidět.</p><?= skryto($n) ?>
<form method="post" class="sp-prod"><?= $csrf ?><input type="hidden" name="co" value="produkty">
<?php foreach ($kat as $id => $t): $a = array_filter($k, function ($p) use ($id) { return $p['kat'] === $id; }); if (!$a) continue; ?>
<table class="sp-zbozi"><caption><?= e($t) ?></caption><thead><tr><th scope="col">Produkt</th><th scope="col">Cena od</th><th scope="col">Skladem</th><th scope="col">Na webu</th></tr></thead><tbody>
<?php foreach ($a as $p): $s = array_sum(array_column($p['varianty'], 'sklad')); ?><tr><td><a href="sprava.php?s=zbozi&amp;p=<?= e($p['slug']) ?>"><?= e($p['nazev']) ?></a><?= isset($u[$p['slug']]) ? '<small>upraveno</small>' : '' ?></td><td><?= cislo(nejlevnejsi($p)['cena']) ?> Kč</td><td<?= $s ? '' : ' class="sp-chyba"' ?>><?= $s ? cislo($s) . ' ks' : 'vyprodáno' ?></td><td><label><span class="vh">Zobrazit <?= e($p['nazev']) ?></span><input type="checkbox" name="zobrazit[]" value="<?= e($p['slug']) ?>"<?= in_array($p['slug'], $n['skryte'], true) ? '' : ' checked' ?>></label></td></tr><?php endforeach ?>
</tbody></table><?php endforeach ?>
<button class="tl">Uložit, co je na webu</button></form>
<?php }

function detailZbozi(array $p, string $csrf, bool $upraveno): void {
    $r = $GLOBALS['rozepsane']; $t = popisy()[$p['slug']] ?? ['perex' => '', 'proKoho' => '', 'odstavce' => []]; $m = upravy()[$p['slug']]['texty'] ?? [];
    $o1 = array_values(array_unique(array_column($p['varianty'], 'o1'))); $jedna = count($o1) === 1;
    $cena = function (string $o): array { global $aktualni; foreach ($aktualni['varianty'] as $v) if ($v['o1'] === $o) return $v; return []; };
    $GLOBALS['aktualni'] = $p; $ostry = nastaveni()['ostry']; ?>
<p><a href="sprava.php?s=zbozi">Zpět na seznam zboží</a></p>
<div class="sp-nadpis sp-tesne"><h1 class="sp-velky"><?= e($p['nazev']) ?></h1><a href="<?= e($p['url']) ?>">Zobrazit na webu</a></div>
<form method="post" class="sp-form"><?= $csrf ?><input type="hidden" name="co" value="zbozi">
<h2>Cena</h2><?php if ($ostry): ?><p class="nic">V ostrém provozu se prodává za běžnou cenu. Výprodej se tam zatím nespouští.</p><?php endif ?>
<div class="sp-ceny" role="group" aria-label="Ceny"><?php foreach ($o1 as $i => $o): $v = $cena($o); $co = $jedna && $o === 'Standard' ? '' : ', ' . $o; ?>
<div class="sp-radek"><?php if ($co): ?><strong><?= e($o) ?></strong><?php endif ?><div class="pole"><label for="c<?= $i ?>">Běžná cena v Kč<span class="vh"><?= e($co) ?></span></label><input id="c<?= $i ?>" name="cena[<?= $i ?>]" inputmode="numeric" required value="<?= e($r['cena'][$i] ?? $v['cena']) ?>"<?= oznac("c$i") ?>><?= chyba("c$i") ?></div>
<div class="pole"><label for="a<?= $i ?>">Ve výprodeji v Kč<span class="vh"><?= e($co) ?></span></label><input id="a<?= $i ?>" name="akce[<?= $i ?>]" inputmode="numeric" placeholder="bez slevy" value="<?= e($r['akce'][$i] ?? ($v['akce'] < $v['cena'] ? $v['akce'] : '')) ?>"<?= oznac("a$i") ?>><?= chyba("a$i") ?></div></div><?php endforeach ?></div>
<h2>Sklad</h2><table class="sp-sklad"><thead><tr><th scope="col">Varianta</th><th scope="col">Kusů</th></tr></thead><tbody><?php foreach ($p['varianty'] as $v): $j = substr($v['id'], strlen($p['slug']) + 1); $nz = implode(', ', array_filter([$v['o1'] === 'Standard' ? '' : $v['o1'], $v['o2'] ?? ''])) ?: 'Jediná varianta'; ?><tr><td><label for="s<?= e($j) ?>"><?= e($nz) ?></label></td><td><input id="s<?= e($j) ?>" name="sklad[<?= e($j) ?>]" type="number" min="0" max="9999" required value="<?= e($r['sklad'][$j] ?? $v['sklad']) ?>"<?= oznac("s$j") ?>><input type="hidden" name="sklad0[<?= e($j) ?>]" value="<?= e($r['sklad0'][$j] ?? $v['sklad']) ?>"><?= chyba("s$j") ?></td></tr><?php endforeach ?></tbody></table>
<h2>Popis</h2><?= pole('claim', 'Krátký popis pod názvem', $p['claim'], 'Je vidět na kartě i v detailu, nejvýš 160 znaků.', 'required maxlength="160"') ?>
<?php if ($t['perex'] !== '') echo oblast('perex', 'Úvodní věta v detailu', $r['perex'] ?? $m['perex'] ?? $t['perex'], 4);
$n = 0; foreach ($t['odstavce'] as $i => $x) { if (!$x) continue; $x = $m[(string) $i] ?? $x; $n++; ?>
<fieldset class="sp-odst"><legend>Odstavec <?= $n ?></legend><div class="pole"><label for="n<?= $i ?>">Nadpis<span class="vh"> odstavce <?= $n ?></span></label><input id="n<?= $i ?>" name="nadpis[<?= $i ?>]" maxlength="120" value="<?= e($r['nadpis'][$i] ?? $x[0]) ?>"></div><?= oblast("text[$i]", 'Text', $r['text'][$i] ?? $x[1], 5) ?></fieldset>
<?php } if ($t['proKoho'] !== '') echo oblast('proKoho', 'Komu sedne', $r['proKoho'] ?? $m['proKoho'] ?? $t['proKoho'], 3); ?>
<p class="nic">Prázdný text se na webu neukáže. Nový odstavec začnete prázdným řádkem.</p>
<div class="sp-tl"><button class="tl">Uložit změny</button></div></form>
<?php if ($upraveno) echo sPotvrzenim($csrf, 'puvodni', 'Vrátit původní ceny, sklad a popisy', 'Všechny vaše úpravy tohoto produktu se smažou, včetně skladu. Kusy prodané přes web zůstanou odečtené. Vrátit to pak nejde.', 'Ano, smazat moje úpravy');
}

/* ---------- firma ---------- */
const PLNE_DNY = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'];
/** @return array{0:array,1:array} očištěné údaje a chyby podle polí */
function ctiFirmu(): array {
    $f = firma(); $ch = [];
    foreach (['firma' => 120, 'ulice' => 120, 'mesto' => 80, 'zapis' => 200, 'email' => 120, 'telefon' => 30, 'prodejna' => 200] as $k => $max) $f[$k] = radekTextu($_POST[$k] ?? '', $max);
    $f['zapis'] = rtrim($f['zapis'], '. '); $f['zapis'] = mb_strtoupper(mb_substr($f['zapis'], 0, 1)) . mb_substr($f['zapis'], 1);
    foreach (['ico', 'dic', 'psc'] as $k) $f[$k] = strtoupper(preg_replace('/[^0-9A-Za-z]/', '', (string) (is_string($_POST[$k] ?? '') ? $_POST[$k] ?? '' : '')));
    if ($f['ico'] !== '' && !platneIco($f['ico'])) $ch['ico'] = 'Tohle IČO neexistuje, zkontrolujte číslice.';
    if ($f['dic'] !== '' && !preg_match('/^CZ\d{8,10}$/D', $f['dic'])) $ch['dic'] = 'DIČ má tvar CZ a 8 až 10 číslic.';
    if ($f['psc'] !== '') { if (preg_match('/^\d{5}$/D', $f['psc'])) $f['psc'] = substr($f['psc'], 0, 3) . ' ' . substr($f['psc'], 3); else $ch['psc'] = 'PSČ má pět číslic.'; }
    if ($f['email'] !== '' && (!filter_var($f['email'], FILTER_VALIDATE_EMAIL) || preg_match('/\.(example|test|invalid)$/i', $f['email']))) $ch['email'] = 'E-mail není platný.';
    if ($f['telefon'] !== '' && !preg_match('/^\+?[\d ]{9,20}$/D', $f['telefon'])) $ch['telefon'] = 'Telefon napište jako +420 a devět číslic.';
    elseif (preg_match('/^(\+420)? ?(\d{3}) ?(\d{3}) ?(\d{3})$/D', $f['telefon'], $m)) $f['telefon'] = "+420 $m[2] $m[3] $m[4]";
    for ($i = 0; $i < 7; $i++) {
        $x = str_replace([' ', '-', '—', '.'], ['', '–', '–', ':'], radekTextu($_POST["hod$i"] ?? '', 40));
        if ($x !== '' && !preg_match('/^([01]?\d|2[0-4])(:[0-5]\d)?–([01]?\d|2[0-4])(:[0-5]\d)?$/Du', $x)) $ch["hod$i"] = 'Napište třeba 9–18 nebo 9:30–17:00.';
        $f['hod'][$i] = $x;
    }
    return [$f, $ch];
}
/** Co ještě chybí, aby šel web spustit. */
function chybiFirme(array $f): array {
    $o = []; foreach (['firma' => 'název firmy', 'ico' => 'IČO', 'ulice' => 'ulice', 'mesto' => 'město', 'psc' => 'PSČ', 'zapis' => 'zápis v rejstříku', 'email' => 'e-mail', 'telefon' => 'telefon'] as $k => $n) if ($f[$k] === '') $o[$k] = $n;
    if (hodiny($f['hod']) === '') $o['hod0'] = 'otevírací doba';
    return $o;
}
function castFirma(string $csrf): void {
    $f = $GLOBALS['zAres'] ?? firma(); $ostry = nastaveni()['ostry']; ?>
<h1 class="sp-velky">Firma a kontakty</h1>
<p><?= $ostry ? 'Změny se na webu projeví hned po uložení, v patičce, kontaktech i obchodních podmínkách.' : 'Dokud běží ukázka, návštěvníci tyhle údaje nevidí. Vy si je prohlédnete v <a href="sprava.php?s=provoz">náhledu ostrého provozu</a>.' ?></p>
<form method="post" class="sp-form"><?= $csrf ?><input type="hidden" name="co" value="firma"><button class="vh" tabindex="-1" aria-hidden="true">Uložit údaje</button><?php /* Enter v poli ukládá, nespouští ARES */ ?>
<h2>Kdo prodává</h2><div class="sp-dva"><?= pole('ico', 'IČO', $f['ico'], '', 'inputmode="numeric" autocomplete="off"') ?><div class="pole sp-ares"><button class="tl tl-obrys" name="ares" value="1" formnovalidate>Doplnit podle IČO</button><p class="nic">Název, sídlo a DIČ z rejstříku ARES.</p></div>
<?= pole('firma', 'Název firmy', $f['firma'], '', 'autocomplete="organization"') ?><?= pole('dic', 'DIČ', $f['dic'], 'Kdo není plátce DPH, nechá prázdné.') ?>
<?= pole('ulice', 'Ulice a číslo sídla', $f['ulice']) ?><?= pole('mesto', 'Město', $f['mesto']) ?><?= pole('psc', 'PSČ', $f['psc'], '', 'inputmode="numeric"') ?><?= pole('zapis', 'Zápis v rejstříku', $f['zapis'], 'Celá věta, třeba: Zapsaná u Krajského soudu v Brně, oddíl C, vložka 12345. Živnostník: Fyzická osoba zapsaná v živnostenském rejstříku.') ?></div>
<h2>Kontakt</h2><div class="sp-dva"><?= pole('email', 'E-mail pro zákazníky', $f['email'], 'Chodí sem objednávky a zákazníkům z něj přijde potvrzení. Nejlíp na stejné doméně, jakou má web, jinak e-maily padají do spamu.', 'type="email"') ?><?= pole('telefon', 'Telefon', $f['telefon'], '', 'type="tel"') ?><?= pole('prodejna', 'Adresa prodejny', $f['prodejna'], 'Prázdné znamená stejnou adresu jako sídlo.') ?></div>
<h2>Otevírací doba</h2><p class="nic">Prázdný den znamená zavřeno.</p><div class="sp-hod"><?php foreach (PLNE_DNY as $i => $d) echo pole("hod$i", $d, $f['hod'][$i], '', 'placeholder="zavřeno" autocomplete="off"') ?></div>
<?php if ($GLOBALS['aresNejde']) echo rucne() ?><div class="sp-tl"><button class="tl">Uložit údaje</button></div></form>
<?php }

/* ---------- rejstříky ---------- */
/** @return array{0:int,1:array} stav odpovědi (0 = server neodpověděl) a data */
function rejstrik(string $url): array {
    $s = false; $kod = 0;
    if (function_exists('curl_init')) {
        $c = curl_init($url); curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_CONNECTTIMEOUT => 4, CURLOPT_HTTPHEADER => ['Accept: application/json, application/rdap+json']]);
        $s = curl_exec($c); $kod = (int) curl_getinfo($c, CURLINFO_RESPONSE_CODE);
    } elseif (ini_get('allow_url_fopen')) {
        if ($h = @fopen($url, 'r', false, stream_context_create(['http' => ['timeout' => 6, 'ignore_errors' => true]]))) {
            $s = stream_get_contents($h); foreach ((array) (stream_get_meta_data($h)['wrapper_data'] ?? []) as $x) if (preg_match('~^HTTP/\S+ (\d{3})~', (string) $x, $m)) $kod = (int) $m[1]; fclose($h);
        }
    }
    $d = is_string($s) ? json_decode($s, true) : null;
    if ($kod === 404) return [404, []];
    return $kod === 200 && is_array($d) ? [200, $d] : [0, []];
}
function ares(string $ico): array { return rejstrik("https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty/$ico"); }
function rucne(): string { return '<label class="sp-ano"><input type="checkbox" name="rucne" value="1"><span>ARES teď neodpovídá. Název a IČO souhlasí s tím, co uvádí ares.gov.cz.</span></label>'; }
/** @return array{0:string,1:string,2:string} [ok|zle|nejde, vysvětlení, pole] */
function overFirmu(array $f): array {
    [$kod, $a] = ares($f['ico']);
    if ($kod === 0) return ['nejde', 'Rejstřík ARES teď neodpovídá. Zkuste to za chvíli, nebo firmu ověřte ručně a potvrďte to.', 'ico'];
    if ($kod === 404) return ['zle', 'Firma s tímhle IČO v rejstříku ARES není.', 'ico'];
    if (!empty($a['datumZaniku'])) return ['zle', 'Firma podle rejstříku ARES zanikla.', 'ico'];
    if (holyNazev($a['obchodniJmeno'] ?? '') !== holyNazev($f['firma'])) return ['zle', 'V rejstříku má tohle IČO firma ' . ($a['obchodniJmeno'] ?? 'jiného jména') . ' a název musí souhlasit.', 'firma'];
    return ['ok', 'Název i IČO souhlasí s rejstříkem ARES.', ''];
}
function firmaZAres(array $f): ?array {
    [$kod, $d] = ares($f['ico']); if ($kod !== 200) return null; $s = $d['sidlo'] ?? []; $byla = firma();
    $cislo = ($s['cisloDomovni'] ?? '') . (isset($s['cisloOrientacni']) ? '/' . $s['cisloOrientacni'] . ($s['cisloOrientacniPismeno'] ?? '') : '');
    $psc = (string) ($s['psc'] ?? '');
    $f = ['firma' => (string) ($d['obchodniJmeno'] ?? ''), 'dic' => (string) ($d['dic'] ?? ''), 'ulice' => trim(($s['nazevUlice'] ?? $s['nazevCastiObce'] ?? $s['nazevObce'] ?? '') . ' ' . $cislo), 'mesto' => (string) ($s['nazevObce'] ?? ''), 'psc' => strlen($psc) === 5 ? substr($psc, 0, 3) . ' ' . substr($psc, 3) : $psc] + $f;
    if (($d['seznamRegistraci']['stavZdrojeDph'] ?? '') !== 'AKTIVNI') $f['dic'] = '';
    [$kod, $r] = rejstrik("https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty-vr/{$f['ico']}");
    $z = $r['zaznamy'][0]['spisovaZnacka'] ?? []; $z = $z ? end($z) : null;
    $soudy = ['MSPH' => 'Městského soudu v Praze', 'KSCB' => 'Krajského soudu v Českých Budějovicích', 'KSPL' => 'Krajského soudu v Plzni', 'KSUL' => 'Krajského soudu v Ústí nad Labem', 'KSHK' => 'Krajského soudu v Hradci Králové', 'KSBR' => 'Krajského soudu v Brně', 'KSOS' => 'Krajského soudu v Ostravě'];
    if ($z && isset($soudy[$z['soud'] ?? ''])) $f['zapis'] = 'Zapsaná u ' . $soudy[$z['soud']] . ", oddíl {$z['oddil']}, vložka {$z['vlozka']}";
    elseif (in_array((string) ($d['pravniForma'] ?? ''), ['101', '102', '103', '104', '105', '106', '107', '108'], true)) $f['zapis'] = 'Fyzická osoba zapsaná v živnostenském rejstříku';
    elseif ($byla['ico'] !== $f['ico']) $f['zapis'] = '';   // zápis předchozí firmy k nové nepatří
    return $f;
}
function holyNazev(string $s): string { return preg_replace('/[^\p{L}\p{N}]+/u', '', mb_strtolower($s)) ?? ''; }

/* ---------- ostrý provoz ---------- */
function domena(): string { return getenv('BILEZBOZI_DOMENA') ?: strtolower(preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? ''))); }
function jeHttps(): bool { return getenv('BILEZBOZI_DOMENA') || (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'; }
function adresaWebu(): string {   // podle adresy v prohlížeči, hosting může mít web ve vlastní podsložce
    $c = preg_match('~^/(?:[\w.-]+/)*(?=sprava(?:\.php)?(?:\?|$))~', (string) ($_SERVER['REQUEST_URI'] ?? ''), $m) ? $m[0] : '/';
    return 'https://' . domena() . $c;
}
/** Dočasná adresa hostingu pro náhled, web na ní zůstat nemá. */
function docasna(): bool { return staraKopie() || strpos(domena(), '.preview.') !== false; }
/** @return array<int,array{0:string,1:string,2:string}> [ok|brani|pozor, co, vysvětlení] */
function overeni(): array {
    $f = firma(); $n = nastaveni(); $o = []; $d = domena();
    $chybi = chybiFirme($f);
    $o[] = $chybi ? ['brani', 'Údaje o firmě', 'Chybí ' . implode(', ', $chybi) . '. Doplníte je v části Firma.'] : ['ok', 'Údaje o firmě', $f['firma'] . ', IČO ' . $f['ico']];
    if ($f['ico'] !== '' && $f['firma'] !== '') {
        $x = overFirmu($f); if ($x[0] === 'nejde') $GLOBALS['aresNejde'] = true;
        $o[] = [['ok' => 'ok', 'zle' => 'brani', 'nejde' => 'pozor'][$x[0]], 'Kontrola v rejstříku', $x[1]];
    }
    $p = posta(); $prevod = podleId(obchod()['platba'], 'prevod');
    if ($prevod) $o[] = $p['ucet'] !== '' ? ['ok', 'Účet pro převod', $p['ucet'] . ", IBAN " . iban($p['ucet'])] : ['brani', 'Účet pro převod', 'Zákazník by nevěděl, kam poslat peníze. Číslo účtu doplníte v části E-maily a účet.'];
    if (!array_filter(obchod()['doprava'], function ($x) { return !isset($x['stoji']); })) $o[] = ['brani', 'Doprava', 'Zapnuté je jen vyzvednutí na prodejně. V části Doprava a platba zapněte i doručení.'];
    $o[] = $p['zkouska'] !== '' ? ['ok', 'E-maily zákazníkům', 'Zkušební e-mail server odeslal ' . $p['zkouska'] . '.'] : ['pozor', 'E-maily zákazníkům', 'Pošlete si v části E-maily a účet zkušební e-mail. Některé hostingy, hlavně ty zdarma, e-maily neposílají.'];
    $o[] = docasna() ? ['brani', 'Adresa webu', staraKopie() ? 'Tahle kopie slouží jen jako ukázka. Obchod spustíte ve správě na elektrodum.ohryzkarna.cz.' : "$d je jen dočasný náhled hostingu. Otevřete správu na skutečné doméně."] : ['ok', 'Adresa webu', "$d. Když web později přesunete na jinou doménu, správa vám na ní nabídne přepsání adresy pro vyhledávače."];
    if ($veze = array_filter(array_map(function ($x) { return isset($x['dopravce']) ? $x['nazev'] . ': ' . $x['dopravce'] : ''; }, obchod()['doprava']))) $o[] = ['pozor', 'Dopravci', implode(', ', $veze) . '. Stejné dopravce uvidí zákazník v pokladně i srovnávače. Pokud máte smlouvu s někým jiným, změňte to v části Doprava a platba.'];
    $o[] = jeHttps() ? ['ok', 'Zabezpečené spojení', 'Web běží přes https.'] : ['brani', 'Zabezpečené spojení', 'Otevřete správu přes https. Certifikát zapnete u poskytovatele hostingu.'];
    if (preg_match('/([a-z0-9-]+\.cz)$/', $d, $m)) {
        $r = rejstrik('https://rdap.nic.cz/domain/' . $m[1])[1]; $drz = '';
        foreach ($r['entities'] ?? [] as $x) if (in_array('registrant', $x['roles'] ?? [], true)) {
            $x = isset($x['vcardArray']) ? $x : rejstrik('https://rdap.nic.cz/entity/' . rawurlencode((string) ($x['handle'] ?? '')))[1];
            $kdo = []; foreach ($x['vcardArray'][1] ?? [] as $y) if (is_string($y[3] ?? null)) $kdo[$y[0]] = trim($y[3]);
            $drz = ($kdo['org'] ?? '') ?: ($kdo['fn'] ?? '');   // fn bývá jméno kontaktní osoby
        }
        if ($drz !== '' && $f['firma'] !== '') $o[] = holyNazev($drz) === holyNazev($f['firma']) ? ['ok', 'Držitel domény', $drz] : ['pozor', 'Držitel domény', "V registru domén je jako držitel $drz a prodávat má " . rtrim($f['firma'], '.') . ". Ověřte, že je to v pořádku."];
    }
    $videt = count(array_diff(array_column(katalogPuvodni(), 'slug'), $n['skryte']));
    $o[] = ['pozor', 'Oznámení o záruce', 'Na stránce Reklamace zatím není jednotné evropské oznámení o zákonné záruce (nařízení EU 2025/1960), jen odkaz na něj. Proberte ho s právníkem.'];
    if ($n['ostry'] && !$n['nabidka']) $o[] = ['pozor', 'Zboží', 'Nabídka je skrytá, zákazníci nevidí žádné zboží. Zobrazíte ji v Přehledu.'];
    else $o[] = $videt ? ['ok', 'Zboží', "Zákazníci uvidí produkty: $videt."] : ['brani', 'Zboží', 'Všechny produkty jsou skryté.'];
    return $o;
}
/** @return string hláška o chybě, prázdná při úspěchu */
function spust(): string {
    if (empty($_POST['firma-vi']) || empty($_POST['udaje-sedi'])) return 'Nejdřív potvrďte obě věty nad tlačítkem.';
    $overena = firma(); foreach (overeni() as $x) if ($x[0] === 'brani') return $x[1] . ': ' . $x[2];
    if ($GLOBALS['aresNejde'] && vstup('rucne') !== '1') return 'ARES neodpovídá, firma není ověřená. Zkuste to za chvíli, nebo potvrďte, že jste ji zkontrolovali sami.';
    $adresa = adresaWebu();
    $stejna = true;
    $ok = zmenNastaveni(function ($n) use ($adresa, $overena, &$stejna) {
        if (!($stejna = firma() === $overena)) return $n;   // firmu mezitím někdo přepsal, ověřená byla jiná
        if (!$n['ostry']) { $n['pred'] = $n['nabidka']; $n['od'] = date('Y-m-d'); }
        $n['ostry'] = true; $n['nabidka'] = true; $n['adresa'] = $adresa; return $n;
    });
    return !$stejna ? 'Údaje o firmě se během kontroly změnily. Zkontrolujte je a spusťte web znovu.' : ($ok ? '' : 'Uložení se nepovedlo.');
}
function seznamOvereni(array $o, string $brani): string {
    $h = ''; foreach ($o as [$stav, $co, $proc]) $h .= "<li class=\"$stav\"><strong>" . e($co) . '</strong><span>' . ['ok' => 'v pořádku', 'brani' => $brani, 'pozor' => 'zkontrolujte'][$stav] . '</span><p>' . e($proc) . '</p></li>';
    return "<ul class=\"sp-over\">$h</ul>";
}
function castProvoz(string $csrf): void {
    $n = nastaveni(); $o = overeni(); $brani = count(array_filter($o, function ($x) { return $x[0] === 'brani'; }));
    if ($n['ostry']): ?>
<section class="sp-stav plocha"><div><h1>Web běží v ostrém provozu</h1><p>Zmínky o ukázce jsou pryč a web smí do vyhledávačů. Objednávky najdete v části Objednávky a chodí i na adresu <?= e(firma()['email']) ?>.</p></div>
</section>
<h2 class="sp-velky sp-mez">Kontrola</h2><?= seznamOvereni($o, 'opravte') ?>
<?= sPotvrzenim($csrf, 'ukazka', 'Vrátit web na ukázku', 'Obchod se okamžitě zavře: vrátí se horní lišta a smyšlená firma a nepůjde objednat.', 'Ano, vrátit na ukázku') ?>
<?php return; endif ?>
<section class="sp-stav plocha"><div><h1>Web je teď ukázka</h1><p>V náhledu uvidíte web přesně tak, jak bude vypadat po spuštění: bez zmínek o ukázce a s údaji firmy. Vidíte ho jen vy.</p></div>
<form method="post"><?= $csrf ?><input type="hidden" name="co" value="nahled"><button class="tl tl-lim">Otevřít náhled</button></form></section>
<h2 class="sp-velky sp-mez">Před spuštěním</h2>
<?= seznamOvereni($o, 'brání spuštění') ?>
<h2>Co se spuštěním změní</h2><ul class="sp-seznam"><li>Zmizí horní lišta, ukázkové texty, slevový kód a vzorový účet.</li><li>Na webu bude skutečná firma, kontakty a obchodní podmínky na její jméno.</li><li>Nabídka se zobrazí a web najdou vyhledávače.</li><li>Zákazník objedná přímo na webu a e-mailem dostane shrnutí. Účet a variabilní symbol mu přijdou v dalším e-mailu, až objednávku potvrdíte. Zaplatí převodem, dobírkou nebo na prodejně, firma i na fakturu.</li><li>Platba kartou, splátky a zákaznické účty se neukážou, dokud nebudou napojené.</li></ul>
<form method="post" class="sp-form"><?= $csrf ?><input type="hidden" name="co" value="spustit">
<label class="sp-ano"><input type="checkbox" name="firma-vi" value="1" required<?= $brani ? ' disabled' : '' ?>><span>Firma uvedená ve správě o obchodu ví a zboží prodává ona.</span></label>
<label class="sp-ano"><input type="checkbox" name="udaje-sedi" value="1" required<?= $brani ? ' disabled' : '' ?>><span>Ceny, sklad, doprava, výkup, vracení a podmínky odpovídají tomu, jak obchod opravdu funguje. Podmínky viděl právník.</span></label>
<?php if ($GLOBALS['aresNejde']) echo rucne() ?>
<button class="tl"<?= $brani ? ' disabled aria-describedby="proc-ne"' : '' ?>>Spustit ostrý provoz</button><?php if ($brani): ?><p class="nic" id="proc-ne">Tlačítko se odemkne, až bude seznam nahoře bez položek, které brání spuštění.</p><?php endif ?></form>
<?php }
