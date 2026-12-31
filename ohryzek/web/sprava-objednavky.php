<?php
/* Části správy: objednávky, texty e-mailů a platební údaje. Vkládá je sprava.php. */
if (!defined('SPRAVA')) { http_response_code(404); exit; }

/* ---------- platba a e-maily ---------- */
/** @return array{0:array,1:array<string,string>} */
function ctiPostu(): array {
    $p = posta(); $ch = []; $u = trim(vstup('ucet')); $p['ucet'] = $u === '' ? '' : platnyUcet($u);
    if ($u !== '' && $p['ucet'] === '') $ch['ucet'] = 'Tohle číslo účtu neexistuje. Napište ho jako 123456789/0100, zkontrolujte číslice i kód banky.';
    $d = trim(vstup('splatnost')); if (preg_match('/^\d{1,2}$/D', $d) && (int) $d >= 1 && (int) $d <= 60) $p['splatnost'] = (int) $d; else $ch['splatnost'] = 'Napište počet dnů od 1 do 60.';
    $znacky = function (string $id, string $t) use (&$ch): void { if ($x = nezname($t)) $ch[$id] = 'Značku ' . implode(', ', $x) . ' neznáme. Seznam je nahoře.'; };
    foreach ($p['platba'] as $k => $x) { $p['platba'][$k] = vicRadku($_POST["platba-$k"] ?? '', 4000); $id = "t-platba-$k"; if ($p['platba'][$k] === '') $ch[$id] = 'Napište, jak zákazník zaplatí.'; else $znacky($id, $p['platba'][$k]); }
    foreach ($p['maily'] as $k => $x) {
        $p['maily'][$k] = ['predmet' => radekTextu($_POST["predmet-$k"] ?? '', 120), 'text' => vicRadku($_POST["text-$k"] ?? '', 4000)];
        if ($p['maily'][$k]['predmet'] === '') $ch["predmet-$k"] = 'E-mail musí mít předmět.'; else $znacky("predmet-$k", $p['maily'][$k]['predmet']);
        if ($p['maily'][$k]['text'] === '') $ch["t-text-$k"] = 'Text nesmí být prázdný.'; else $znacky("t-text-$k", $p['maily'][$k]['text']);
    }
    foreach (['info', 'zaver'] as $k) { $p[$k] = vicRadku($_POST[$k] ?? '', 4000); $znacky("t-$k", $p[$k]); }
    return [$p, $ch];
}
/** Smyšlená objednávka pro náhled a zkušební e-mail. */
function vzorObjednavky(string $druh, string $zpusob): array {
    $p = katalog(true)[0]; $v = $p['varianty'][0]; $ob = obchod(); $puv = obchodPuvodni(true); $pla = podleId($ob['platba'], $zpusob) ?: podleId($puv['platba'], $zpusob) ?: $puv['platba'][0];
    $najdi = function (string $id) use ($ob, $puv): array { return podleId($ob['doprava'], $id) ?: podleId($puv['doprava'], $id); };   // vzor funguje i s vypnutou dopravou
    $dop = $najdi( $druh === 'pripravena' || $pla['id'] === 'namiste' ? 'prodejna' : 'kuryr'); $cd = $v['cena'] < $ob['dopravaZdarmaOd'] ? $dop['cena'] : 0;
    return ['cislo' => date('Y') . '0000', 'cas' => time(), 'stav' => $druh === 'nova' ? 'nova' : 'prijata', 'zaplaceno' => false, 'polozky' => [['id' => $v['id'], 'nazev' => $p['nazev'], 'varianta' => implode(', ', array_filter([$v['o1'], mb_strtolower((string) ($v['o2'] ?? ''))])), 'ks' => 1, 'cena' => $v['cena'], 'zanovni' => false]], 'zbozi' => $v['cena'],
        'doprava' => ['id' => $dop['id'], 'nazev' => $dop['nazev'], 'cena' => $cd], 'platba' => ['id' => $pla['id'], 'nazev' => $pla['nazev'], 'cena' => $pla['cena']], 'celkem' => $v['cena'] + $cd + $pla['cena'], 'dph' => firma()['dic'] !== '',
        'zakaznik' => ['jmeno' => 'Zkušební zákazník', 'email' => 'zakaznik@vas-web.cz', 'telefon' => '+420 600 000 000', 'ulice' => 'Zkušební 1', 'mesto' => 'Brno', 'psc' => '602 00', 'misto' => '', 'firma' => '', 'ico' => '', 'dic' => '', 'poznamka' => ''], 'deje' => []];
}
/** @return array{0:string,1:bool} */
function zkusMail(string $druh, string $zpusob, string $komu): array {
    if (!isset(MAILY[$druh])) return ['Vyberte, který e-mail poslat.', true];
    if (!filter_var($komu, FILTER_VALIDATE_EMAIL)) return ['Adresa pro zkušební e-mail není platná.', true];
    if (firma()['email'] === '') return ['Nejdřív v části Firma vyplňte e-mail pro zákazníky, z něj se bude posílat.', true];
    $m = sestavMail($druh, vzorObjednavky($druh, $zpusob)); $m[0] = 'Zkouška: ' . $m[0];
    if (!posliMail($komu, $m, '', $druh === 'prijata' ? prilohy() : [])) return ['Hosting e-mail odmítl odeslat. Zeptejte se poskytovatele, jestli máte povolenou funkci mail().', true];
    zmen('posta', [], function ($x) { $x['zkouska'] = date('j. n. Y') . ' v ' . date('G:i'); return $x; });
    return ["Zkušební e-mail server odeslal na $komu. Zkontrolujte, že opravdu dorazil a není ve spamu.", false];
}
function castPosta(string $csrf): void {
    $p = posta(); $platby = array_column(obchod()['platba'], 'nazev', 'id'); $texty = $platby; if (isset($texty['prevod'])) { $texty['prevod'] .= ' v druhém e-mailu, pod číslem účtu a variabilním symbolem'; $texty['predem'] = 'Převod v prvním e-mailu, než objednávku potvrdíte'; } $kdy = ['nova' => 'Odejde sám, hned jak zákazník objedná. Pod textem bude seznam zboží, platba, adresa a informace o objednávce. Číslo účtu v něm není.', 'prijata' => 'Sám neodejde. Tenhle text se předvyplní u každé nové objednávky, tam si ho upravíte a odešlete. U převodu v něm je i částka, číslo účtu, IBAN a variabilní symbol. V příloze jsou obchodní podmínky a poučení o vrácení.', 'odeslana' => 'Odejde, když objednávku označíte jako odeslanou.', 'pripravena' => 'Odejde místo zprávy o odeslání, když si zákazník zboží vyzvedne sám.']; ?>
<h1 class="sp-velky">E-maily a účet</h1>
<p>Co tady napíšete, dostane zákazník e-mailem. <?= nastaveni()['ostry'] ? 'Změny platí hned pro další e-maily.' : 'Dokud běží ukázka, zákazníkům se nic neposílá. Zkušební e-mail si pošlete dole.' ?></p>
<details class="sp-znacky"><summary>Značky, které se v textu samy doplní</summary><dl><?php foreach (PROMENNE as $z => $t): ?><div><dt><code><?= e($z) ?></code></dt><dd><?= e($t) ?></dd></div><?php endforeach ?></dl></details>
<form method="post" class="sp-form"><?= $csrf ?><input type="hidden" name="co" value="posta">
<h2>Platební údaje</h2><div class="sp-dva"><?= pole('ucet', 'Číslo účtu pro převod', $p['ucet'], $p['ucet'] ? 'IBAN ' . iban($p['ucet']) : 'Třeba 123456789/0100. IBAN si web spočítá.', 'autocomplete="off" placeholder="123456789/0100"') ?><?= pole('splatnost', 'Na zaplacení má zákazník dnů', (string) $p['splatnost'], 'Stejná lhůta je i v obchodních podmínkách.', 'type="number" min="1" max="60"') ?></div>
<h2>Informace o platbě</h2><p class="nic">Zákazník dostane jen tu, kterou si vybral. Údaje k převodu přijdou až v druhém e-mailu, po potvrzení objednávky. Částku, účet, IBAN a variabilní symbol doplní web sám.</p>
<?php foreach ($p['platba'] as $k => $t) if (isset($texty[$k])) echo oblast("platba-$k", $texty[$k], bylo("platba-$k", $t), $k === 'prevod' ? 4 : 2); else echo '<input type="hidden" name="platba-' . e($k) . '" value="' . e($t) . '">'; ?>
<h2>Informace o objednávce</h2><?= oblast('info', 'Na konci každého e-mailu', bylo('info', $p['info']), 3) ?><?= oblast('zaver', 'Podpis', bylo('zaver', $p['zaver']), 3) ?>
<?php foreach (MAILY as $k => $t): ?><h2><?= e($t) ?></h2><p class="nic"><?= e($kdy[$k]) ?></p>
<?= pole("predmet-$k", 'Předmět', $p['maily'][$k]['predmet'], '', 'maxlength="120"') ?><?= oblast("text-$k", 'Úvodní text', bylo("text-$k", $p['maily'][$k]['text']), 5) ?>
<details class="sp-ukaz"><summary>Celý e-mail podle uložených textů</summary><iframe src="sprava.php?mail=<?= $k ?>" title="<?= e($t) ?>, náhled e-mailu" loading="lazy" sandbox></iframe></details><?php endforeach ?>
<div class="sp-tl"><button class="tl">Uložit platbu a texty</button></div></form>
<form method="post" class="sp-form sp-zkouska"><?= $csrf ?><input type="hidden" name="co" value="zkouska"><h2>Zkušební e-mail</h2><p>Pošle uložené texty se smyšlenou objednávkou. Neuložené změny v něm nebudou.</p>
<div class="sp-dva"><div class="pole"><label for="druh">Který</label><select id="druh" name="druh"><?php foreach (MAILY as $k => $t): ?><option value="<?= $k ?>"><?= e($t) ?></option><?php endforeach ?></select></div>
<div class="pole"><label for="zpusob">Platba</label><select id="zpusob" name="zpusob"><?php foreach ($platby as $k => $t): ?><option value="<?= e($k) ?>"><?= e($t) ?></option><?php endforeach ?></select></div>
<?= pole('komu', 'Kam ho poslat', firma()['email'], '', 'type="email" required') ?></div><button class="tl tl-obrys">Poslat zkušební e-mail</button></form>
<?php }

/* ---------- doprava a platba ---------- */
/** @return array{0:array,1:array<string,string>} */
function ctiZpusoby(): array {
    $z = zpusoby(); $ch = []; $ob = obchodPuvodni(true); $vse = array_merge($ob['doprava'], obchodPuvodni(false)['platba']); $z['vyp'] = []; $z['cena'] = [];
    $cislo = function (string $k, int $od, int $do) use (&$ch): int { $t = preg_replace('/[\s\x{a0}]|Kč$/u', '', vstup($k)) ?? ''; if (!preg_match('/^\d{1,7}$/D', $t) || (int) $t < $od || (int) $t > $do) { $ch[$k] = 'Napište celé číslo od ' . number_format($od, 0, ',', ' ') . ' do ' . number_format($do, 0, ',', ' ') . '.'; return $od; } return (int) $t; };
    foreach ($vse as $x) { if (vstup("zap-{$x['id']}") !== '1') $z['vyp'][] = $x['id']; if (empty($x['brana'])) $z['cena'][$x['id']] = $cislo("cena-{$x['id']}", 0, 5000); }
    if (nastaveni()['ostry']) $z['vyp'] = array_values(array_unique(array_merge($z['vyp'], array_intersect(zpusoby()['vyp'], array_column(array_filter($vse, function ($x) { return !empty($x['brana']); }), 'id')))));
    $z['zdarmaOd'] = $cislo('zdarmaOd', 1, 1000000); $z['dobirkaDo'] = $cislo('dobirkaDo', 1, 1000000); $z['splatnost'] = $cislo('splatnostF', 5, 90);
    $z['dopravce'] = []; foreach (DOPRAVCI as $id => $v) $z['dopravce'][$id] = isset($v[vstup("dopravce-$id")]) ? vstup("dopravce-$id") : (string) key($v);
    $d = trim(vstup('otevreni')); if ($d === '' || preg_match('/^(\d{4})-(\d\d)-(\d\d)$/D', $d, $m) && checkdate((int) $m[2], (int) $m[3], (int) $m[1])) $z['otevreni'] = $d; else $ch['otevreni'] = 'Vyberte datum, nebo pole nechte prázdné.';
    $zap = function (array $a) use ($z): array { return array_filter($a, function ($x) use ($z) { return !in_array($x['id'], $z['vyp'], true); }); }; $dop = $zap($ob['doprava']); $pla = $zap($ob['platba']);
    if (!$dop) $ch['doprava'] = 'Nechte zapnutou aspoň jednu dopravu.';
    elseif (nastaveni()['ostry'] && date('Y-m-d') < $z['otevreni'] && !array_filter($dop, function ($x) { return !isset($x['stoji']); })) $ch['doprava'] = 'Prodejna je zavřená a zákazník by neměl co vybrat. Nechte zapnuté aspoň jedno doručení.';
    foreach ($dop as $x) if (!array_filter($pla, function ($p) use ($x) { return empty($p['firma']) && (!isset($p['jen']) || in_array($x['id'], $p['jen'], true)); })) $ch['platba'] = 'K dopravě „' . $x['nazev'] . '“ by zákazník neměl čím zaplatit. Zapněte převod, nebo platbu, která k ní patří.';
    if (nastaveni()['ostry'] && podleId($pla, 'prevod') && posta()['ucet'] === '') $ch['platba'] = 'Pro převod nejdřív vyplňte číslo účtu v části E-maily a účet.';
    return [$z, $ch];
}
function castZpusoby(string $csrf): void {
    $z = zpusoby(); $ostry = nastaveni()['ostry']; $odeslano = (bool) $GLOBALS['rozepsane'];
    $radek = function (array $x, string $pozn = '') use ($z, $odeslano): string {
        $id = $x['id']; $zap = $odeslano ? bylo("zap-$id", '') === '1' : !in_array($id, $z['vyp'], true); $brana = !empty($x['brana']);
        return '<li><label class="sp-zap"><input type="checkbox" name="zap-' . e($id) . '" value="1"' . ($zap ? ' checked' : '') . '><span><strong>' . e($x['nazev']) . '</strong>' . ($pozn !== '' ? '<small>' . e($pozn) . '</small>' : '') . '</span></label>'
            . ($brana ? '' : '<div class="sp-kc"><label for="cena-' . e($id) . '">' . (isset($x['skup']) ? 'Cena' : 'Příplatek') . '<span class="vh"> za ' . e($x['nazev']) . '</span></label><span><input id="cena-' . e($id) . '" name="cena-' . e($id) . '" inputmode="numeric" maxlength="7" value="' . e(bylo("cena-$id", (string) ($z['cena'][$id] ?? $x['cena']))) . '"' . oznac("cena-$id") . '> Kč</span>' . chyba("cena-$id") . '</div>')
            . (isset($x['skup'], DOPRAVCI[$id]) ? '<div class="sp-kdo"><label for="dopravce-' . e($id) . '">Doručuje</label><select id="dopravce-' . e($id) . '" name="dopravce-' . e($id) . '">' . implode('', array_map(function ($k, $v) use ($id, $z) { return '<option value="' . e($k) . '"' . (bylo("dopravce-$id", $z['dopravce'][$id] ?? (string) key(DOPRAVCI[$id])) === (string) $k ? ' selected' : '') . '>' . e($v[0]) . '</option>'; }, array_keys(DOPRAVCI[$id]), DOPRAVCI[$id])) . '</select></div>' : '') . '</li>';
    };
    $platby = obchodPuvodni($ostry)['platba']; $pozn = ['prevod' => 'Číslo účtu je v části E-maily a účet.', 'faktura' => 'Jen pro firmy s IČO.', 'dobirka' => 'Jen k boxu a kurýrovi.', 'namiste' => 'Jen k vyzvednutí na prodejně.']; ?>
<h1 class="sp-velky">Doprava a platba</h1>
<p>Co vypnete, zmizí z pokladny, z patičky i z textů na webu. Ceny se přepíšou všude, i v obchodních podmínkách.</p>
<form method="post" class="sp-form"><?= $csrf ?><input type="hidden" name="co" value="zpusoby">
<fieldset class="sp-zpus" id="doprava"><legend>Doprava</legend><?= chyba('doprava') ?><ul><?php foreach (obchodPuvodni(true)['doprava'] as $x) echo $radek($x + ['skup' => 1], isset($x['stoji']) && prodejnaStoji() ? datumOtevreni($x['stoji']) . '. Zákazník ho uvidí, ale nevybere.' : ''); ?></ul></fieldset>
<div class="sp-dva"><?= pole('zdarmaOd', 'Doprava zdarma od, v Kč', (string) $z['zdarmaOd'], 'Počítá se cena zboží bez dopravy.', 'inputmode="numeric" maxlength="8"') ?></div>
<fieldset class="sp-zpus" id="platba"><legend>Platba</legend><?= chyba('platba') ?><ul><?php foreach ($platby as $x) if (empty($x['brana'])) echo $radek($x, $pozn[$x['id']] ?? ''); ?></ul></fieldset>
<div class="sp-dva"><?= pole('dobirkaDo', 'Dobírka nejvýš do, v Kč', (string) $z['dobirkaDo'], 'Dopravci berou hotovost jen do určité částky.', 'inputmode="numeric" maxlength="8"') ?><?= pole('splatnostF', 'Splatnost faktury, dnů', (string) $z['splatnost'], '', 'inputmode="numeric" maxlength="2"') ?></div>
<?php if (!$ostry): ?><fieldset class="sp-zpus"><legend>Platby přes platební bránu</legend><p class="nic">Teď je vidí jen ukázka. Naostro se samy schovají, protože potřebují smlouvu s platební bránou a její napojení.</p><ul><?php foreach ($platby as $x) if (!empty($x['brana'])) echo $radek($x); ?></ul></fieldset>
<?php else: ?><p class="nic">Karta, Apple Pay, Google Pay a splátky potřebují smlouvu s platební bránou a její napojení na web.</p><?php endif ?>
<h2>Rekonstrukce prodejny</h2><div class="sp-dva"><?= pole('otevreni', 'Prodejna otevře', $z['otevreni'], 'Do toho dne web píše, že prodejna, vyzvednutí i výkup stojí. Pak se texty přepnou samy. Když máte otevřeno, pole vymažte.', 'type="date"') ?></div>
<div class="sp-tl"><button class="tl">Uložit dopravu a platbu</button></div></form>
<?php }

/* ---------- druhý e-mail ---------- */
/** Druhý e-mail se neposílá sám. Správce ho u každé objednávky dostane předvyplněný podle šablony, upraví a odešle. */
function dopisVychozi(array $o): array {
    if (isset($o['dopis'])) return $o['dopis'];
    $x = ['stav' => 'prijata'] + $o; $m = posta()['maily']['prijata'];
    return ['predmet' => dopln($m['predmet'], $x), 'text' => dopln($m['text'], $x), 'platba' => $o['zaplaceno'] ? '' : platebniText($x), 'vs' => $o['cislo']];
}
/** @return array{0:array,1:array<string,string>} */
function ctiDopis(array $o): array {
    $ch = []; $prevod = $o['platba']['id'] === 'prevod' && !$o['zaplaceno'];
    $d = ['predmet' => radekTextu(vstup('dopis-predmet'), 150), 'text' => vicRadku(vstup('dopis-text'), 4000), 'platba' => vicRadku(vstup('dopis-platba'), 4000), 'vs' => $prevod ? preg_replace('/\s+/', '', vstup('dopis-vs')) : vs($o)];
    if ($d['predmet'] === '') $ch['dopis-predmet'] = 'E-mail musí mít předmět.';
    if ($d['text'] === '') $ch['t-dopis-text'] = 'Text nesmí být prázdný.';
    if (!preg_match('/^\d{1,10}$/D', $d['vs'])) $ch['dopis-vs'] = 'Variabilní symbol má jen číslice, nejvýš deset.';
    foreach (['predmet' => 'dopis-predmet', 'text' => 't-dopis-text', 'platba' => 't-dopis-platba'] as $k => $id) if ($x = nezname($d[$k])) $ch[$id] = 'Značku ' . implode(', ', $x) . ' neznáme.';
    if ($prevod && posta()['ucet'] === '') $ch['dopis-ucet'] = 'Nejdřív vyplňte číslo účtu v části E-maily a účet. Zákazník by nevěděl, kam zaplatit.';
    return [$d, $ch];
}
/** Náhled e-mailu jako samostatná stránka do rámečku ve správě. */
function ukazMail(string $druh): void {
    if ($druh === 'dopis') { [$cislo, $d] = $_SESSION['dopis'] ?? ['', []]; $o = ctiObjednavku($cislo); $m = $o ? sestavMail('prijata', ['stav' => 'prijata', 'dopis' => $d] + $o) : null; }
    else $m = isset(MAILY[$druh]) ? sestavMail($druh, vzorObjednavky($druh, 'prevod')) : null;
    if (!$m) { http_response_code(404); exit; }
    header('X-Frame-Options: SAMEORIGIN'); header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'self'");
    echo mailJakoStranka($m); exit;
}
function formularDopisu(array $o, string $csrf): void {
    $d = dopisVychozi($o); $prevod = $o['platba']['id'] === 'prevod' && !$o['zaplaceno']; $nova = $o['stav'] === 'nova'; $kam = 'sprava.php?s=objednavky&p=' . $o['cislo']; ?>
<form method="post" action="<?= e($kam) ?>" class="sp-form sp-dopis"><?= $csrf ?><input type="hidden" name="co" value="prijata"><input type="hidden" name="byl" value="<?= e($o['stav']) ?>">
<?= pole('dopis-predmet', 'Předmět', $d['predmet'], '', 'maxlength="150"') ?><?= oblast('dopis-text', 'Text', bylo('dopis-text', $d['text']), 7) ?>
<?php if ($prevod): $u = platebniUdaje(['stav' => 'prijata'] + $o); ?><h3>Platební údaje</h3><p class="nic">Částku, účet a IBAN doplní web. V e-mailu budou hned pod textem, i s variabilním symbolem.</p>
<dl class="sp-udaje"><?php foreach (['Částka', 'Číslo účtu', 'IBAN'] as $k): ?><div><dt><?= $k ?></dt><dd><?= e($u[$k]) ?></dd></div><?php endforeach ?></dl><?= chyba('dopis-ucet') ?>
<div class="sp-dva"><?= pole('dopis-vs', 'Variabilní symbol', $d['vs'], 'Předvyplněné je číslo objednávky. Podle něj platbu na výpisu poznáte.', 'inputmode="numeric" maxlength="10" autocomplete="off"') ?></div><?php endif ?>
<?php if (!$o['zaplaceno']) echo oblast('dopis-platba', $prevod ? 'Text pod platebními údaji' : 'Text o platbě', bylo('dopis-platba', $d['platba']), 4); ?>
<p class="nic">Pod tím bude seznam zboží, adresa a podpis. V příloze odejdou obchodní podmínky a poučení o vrácení.</p>
<div class="sp-tl sp-akce"><button class="tl tl-obrys" name="nahled" value="1" formaction="<?= e($kam) ?>#dopis-nahled">Zobrazit náhled</button><button class="tl"><?= $nova ? 'Potvrdit objednávku a odeslat' : 'Odeslat znovu' ?></button></div></form>
<?php if (vstup('co') === 'prijata' && vstup('nahled') === '1' && !$GLOBALS['chyby']): $_SESSION['dopis'] = [$o['cislo'], ctiDopis($o)[0]]; ?>
<section class="sp-ukaz" id="dopis-nahled"><h3>Náhled, zatím neodeslaný</h3><p>Komu: <?= e($o['zakaznik']['email']) ?><br>Předmět: <strong><?= e($_SESSION['dopis'][1]['predmet']) ?></strong></p><iframe src="sprava.php?mail=dopis" title="Náhled e-mailu" sandbox></iframe></section><?php endif ?>
<?php }

/* ---------- objednávky ---------- */
/** @return array{0:string,1:bool} */
function zmenStav(string $cislo, string $co, array $dopis = []): array {
    $o = ctiObjednavku($cislo); if (!$o) return ['Objednávka neexistuje.', true];
    if ($co === 'smazat') { if (!in_array($o['stav'], ['odeslana', 'zrusena'], true)) return ['Smazat jde jen odeslaná nebo zrušená objednávka.', true]; @unlink(DATA . "/objednavka-$cislo.php"); @unlink(DATA . "/objednavka-$cislo.zamek.php"); unset($_GET['p']); return ["Objednávka $cislo je smazaná.", false]; }
    if ($co === 'znovu') return napis($o['posledni'] ?? 'nova', $o) ? ['E-mail jsme poslali znovu.', false] : ['Hosting e-mail odmítl odeslat.', true];
    if ($co === 'zaplaceno') return zmenObjednavku($cislo, function ($x) { $x['zaplaceno'] = !$x['zaplaceno']; $x['deje'][] = [time(), $x['zaplaceno'] ? 'Označená jako zaplacená' : 'Označená jako nezaplacená', true]; return $x; }) ? ['Uložené.', false] : ['Uložení se nepovedlo.', true];
    if ($co === 'prijata' && $o['stav'] === 'prijata') return zmenObjednavku($cislo, function ($x) use ($dopis) { $x['dopis'] = $dopis; return $x; }) && napis('prijata', ctiObjednavku($cislo)) ? ['Upravený e-mail zákazníkovi odešel.', false] : ['Hosting e-mail odmítl odeslat.', true];
    $z = ['prijata' => ['nova'], 'odeslana' => ['prijata'], 'zrusena' => ['nova', 'prijata']][$co]; $slo = false;
    $ok = zmenObjednavku($cislo, function ($x) use ($co, $z, $dopis, &$slo) { if (in_array($x['stav'], $z, true)) { $slo = true; $x['stav'] = $co; if ($dopis) $x['dopis'] = $dopis; $x['deje'][] = [time(), ['prijata' => 'Potvrzená', 'odeslana' => $x['doprava']['id'] === 'prodejna' ? 'Připravená k vyzvednutí' : 'Odeslaná', 'zrusena' => 'Zrušená, zboží je zpátky na skladě'][$co], true]; } return $x; });
    if (!$ok) return ['Uložení se nepovedlo.', true]; if (!$slo) return ['Objednávku mezitím někdo změnil, podívejte se na její stav.', true];
    if ($co === 'zrusena') { zmenSklad($o['polozky'], 1); return ['Objednávka je zrušená a zboží zpátky na skladě. Zákazníkovi dejte vědět sami, e-mail se neposílá.', false]; }
    return napis($co === 'odeslana' && $o['doprava']['id'] === 'prodejna' ? 'pripravena' : $co, ctiObjednavku($cislo)) ? ['Uložené, zákazník dostal e-mail.', false] : ['Stav je uložený, ale e-mail zákazníkovi se nepodařilo odeslat. Zavolejte mu.', true];
}
function stavObjednavky(array $o): string { return $o['stav'] === 'odeslana' && $o['doprava']['id'] === 'prodejna' ? 'připravená' : STAVY[$o['stav']]; }
function castObjednavky(string $csrf): void {
    $o = ctiObjednavku(is_string($_GET['p'] ?? null) ? $_GET['p'] : ''); if ($o) { detailObjednavky($o, $csrf); return; }
    $vse = objednavky(); $str = max(1, (int) (is_string($_GET['strana'] ?? null) ? $_GET['strana'] : 1)); $na = 50; ?>
<h1 class="sp-velky">Objednávky</h1>
<?php if (!$vse): ?><p><?= nastaveni()['ostry'] ? 'Zatím žádná objednávka. Až nějaká přijde, uvidíte ji tady a dostanete i e-mail.' : 'Objednávky začnou chodit, až web spustíte naostro. Texty e-mailů a číslo účtu si můžete připravit v části <a href="sprava.php?s=posta">E-maily a účet</a>.' ?></p><?php return; endif ?>
<table class="sp-obj"><thead><tr><th scope="col">Číslo</th><th scope="col">Zákazník</th><th scope="col">Celkem</th><th scope="col">Stav</th></tr></thead><tbody>
<?php foreach (array_slice($vse, ($str - 1) * $na, $na) as $x): ?><tr><td><a href="sprava.php?s=objednavky&amp;p=<?= e($x['cislo']) ?>"><?= e($x['cislo']) ?></a><small><?= date('j. n. Y G:i', $x['cas']) ?></small></td><td><?= e($x['zakaznik']['jmeno']) ?><small><?= e($x['platba']['nazev']) ?><?= $x['zaplaceno'] ? ', zaplaceno' : '' ?></small></td><td><?= e(koruny($x['celkem'])) ?></td><td><span class="sp-st <?= e($x['stav']) ?>"><?= e(stavObjednavky($x)) ?></span></td></tr><?php endforeach ?></tbody></table>
<?php if (count($vse) > $na): ?><p class="sp-strany"><?php if ($str > 1): ?><a href="?s=objednavky&amp;strana=<?= $str - 1 ?>">Novější</a><?php endif ?><?php if ($str * $na < count($vse)): ?><a href="?s=objednavky&amp;strana=<?= $str + 1 ?>">Starší</a><?php endif ?></p><?php endif ?>
<?php }
function detailObjednavky(array $o, string $csrf): void {
    $z = $o['zakaznik']; $prod = $o['doprava']['id'] === 'prodejna'; $tl = function (string $co, string $t, string $tr = 'tl') use ($csrf): string { return '<form method="post">' . $csrf . "<input type=\"hidden\" name=\"co\" value=\"$co\"><button class=\"$tr\">" . e($t) . '</button></form>'; };
    $maily = array_filter($o['deje'], function ($x) { return strncmp($x[1], 'E-mail', 6) === 0; }); $bezMailu = $maily && !end($maily)[2]; ?>
<p><a href="sprava.php?s=objednavky">Zpět na objednávky</a></p>
<div class="sp-nadpis sp-tesne"><h1 class="sp-velky">Objednávka <?= e($o['cislo']) ?></h1><span class="sp-st <?= e($o['stav']) ?>"><?= e(stavObjednavky($o)) ?></span></div>
<p class="nic"><?= date('j. n. Y G:i', $o['cas']) ?><?= $o['zaplaceno'] ? ', zaplaceno' : '' ?></p>
<?php if ($bezMailu): ?><p class="sp-hl zle">Poslední e-mail zákazníkovi neodešel. Zavolejte mu, nebo ho zkuste poslat znovu.</p><?php endif ?>
<div class="sp-akce"><?php if ($o['stav'] === 'nova') echo '<a class="tl" href="#dopis">Napsat druhý e-mail</a>'; if ($o['stav'] === 'prijata') echo $tl('odeslana', $prod ? 'Připravená, poslat e-mail' : 'Odeslaná, poslat e-mail'); if ($o['stav'] !== 'zrusena') echo $tl('zaplaceno', $o['zaplaceno'] ? 'Vrátit na nezaplacenou' : 'Označit jako zaplacenou', 'tl tl-obrys') . $tl('znovu', 'Poslat poslední e-mail znovu', 'tl tl-obrys'); ?></div>
<table class="sp-pol"><thead><tr><th scope="col">Zboží</th><th scope="col">Kusů</th><th scope="col">Cena</th></tr></thead><tbody><?php foreach ($o['polozky'] as $x): ?><tr><td><?= e($x['nazev']) ?><?= $x['varianta'] !== '' ? '<small>' . e($x['varianta']) . '</small>' : '' ?></td><td><?= (int) $x['ks'] ?></td><td><?= e(koruny($x['cena'] * $x['ks'])) ?></td></tr><?php endforeach ?>
<tr><td><?= e($o['doprava']['nazev']) ?></td><td></td><td><?= $o['doprava']['cena'] ? e(koruny($o['doprava']['cena'])) : 'zdarma' ?></td></tr><tr><td>Platba: <?= e($o['platba']['nazev']) ?><?= $o['platba']['id'] === 'prevod' ? '<small>variabilní symbol ' . e(vs($o)) . '</small>' : '' ?></td><td></td><td><?= $o['platba']['cena'] ? e(koruny($o['platba']['cena'])) : 'bez příplatku' ?></td></tr></tbody><tfoot><tr><th scope="row">Celkem</th><td></td><td><?= e(koruny($o['celkem'])) ?></td></tr></tfoot></table>
<div class="sp-mriz"><section><h2>Zákazník</h2><p><?= e($z['jmeno']) ?><br><a href="mailto:<?= e($z['email']) ?>"><?= e($z['email']) ?></a><br><a href="tel:<?= e(preg_replace('/[^+\d]/', '', $z['telefon'])) ?>"><?= e($z['telefon']) ?></a></p><p><?php if ($z['firma']) echo e($z['firma']) . '<br>IČO ' . e($z['ico']) . ($z['dic'] ? '<br>DIČ ' . e($z['dic']) : '') . '<br>'; ?><?= e($z['ulice']) ?><br><?= e($z['psc'] . ' ' . $z['mesto']) ?></p></section>
<section><h2><?= $prod ? 'Vyzvednutí' : 'Kam to poslat' ?></h2><p><?= implode('<br>', array_map('e', kam($o))) ?></p><?php if ($z['poznamka'] !== ''): ?><h2>Poznámka</h2><p><?= nl2br(e($z['poznamka'])) ?></p><?php endif ?></section></div>
<?php if ($o['stav'] === 'nova'): ?><section id="dopis"><h2>Druhý e-mail zákazníkovi</h2><p>Sám se nepošle. Upravte si ho a odešlete, objednávka se tím potvrdí<?= $o['platba']['id'] === 'prevod' && !$o['zaplaceno'] ? ' a zákazník se dozví, kam zaplatit' : '' ?>.</p><?php formularDopisu($o, $csrf) ?></section>
<?php elseif ($o['stav'] === 'prijata'): ?><details class="sp-ukaz" id="dopis"<?= vstup('co') === 'prijata' ? ' open' : '' ?>><summary>Upravit druhý e-mail a poslat ho znovu</summary><?php formularDopisu($o, $csrf) ?></details><?php endif ?>
<section><h2>Co se s ní dělo</h2><ul class="sp-deje"><?php foreach ($o['deje'] as [$t, $x, $ok]): ?><li<?= $ok ? '' : ' class="sp-chyba"' ?>><span><?= date('j. n. G:i', $t) ?></span><?= e($x) ?></li><?php endforeach ?></ul></section>
<?php if (in_array($o['stav'], ['nova', 'prijata'], true)) echo sPotvrzenim($csrf, 'zrusena', 'Zrušit objednávku', 'Zboží se vrátí na sklad. Zákazníkovi se e-mail nepošle, dejte mu vědět sami.', 'Ano, zrušit objednávku');
    else echo sPotvrzenim($csrf, 'smazat', 'Smazat objednávku i s údaji zákazníka', 'Smazání nejde vrátit. Doklady k prodeji musíte ze zákona uchovat, mějte je uložené jinde.', 'Ano, smazat objednávku');
}
