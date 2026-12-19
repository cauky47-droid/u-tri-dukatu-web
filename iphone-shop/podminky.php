<?php
require __DIR__ . '/includes/layout.php';
render_header('Obchodní podmínky a reklamační řád', 'Obchodní podmínky, reklamační řád a zásady zpracování osobních údajů e-shopu ' . cfg('site_name', 'Fenix Mobile') . '.', ['canonical' => '/podminky.php']);
$co = cfg('company');
$mail = cfg('site_email');
$mailA = '<a href="mailto:' . e($mail) . '">' . e($mail) . '</a>';
$shop = cfg('site_name', 'Fenix Mobile');
$web = abs_url('/');
?>
<div class="wrap narrow prose legal">
  <h1>Obchodní podmínky</h1>
  <p class="lead">Platné od 19. 12. 2026. Najdete zde obchodní podmínky, <a href="#reklamace">reklamační řád</a>, <a href="#odstoupeni">poučení o odstoupení od smlouvy</a> a <a href="#osobni-udaje">zásady zpracování osobních údajů</a>.</p>
  <nav class="legal-toc" aria-label="Obsah">
    <ol>
      <li><a href="#uvod">Úvodní ustanovení</a></li>
      <li><a href="#objednavka">Objednávka a uzavření smlouvy</a></li>
      <li><a href="#cena">Cena a platba</a></li>
      <li><a href="#dodani">Dodání zboží</a></li>
      <li><a href="#pouzite">Použité zboží</a></li>
      <li><a href="#odstoupeni">Odstoupení od smlouvy</a></li>
      <li><a href="#reklamace">Reklamační řád</a></li>
      <li><a href="#osobni-udaje">Ochrana osobních údajů</a></li>
      <li><a href="#spory">Řešení sporů a závěrečná ustanovení</a></li>
    </ol>
  </nav>

  <h2 id="uvod">1. Úvodní ustanovení</h2>
  <p>Tyto obchodní podmínky upravují práva a povinnosti mezi prodávajícím a kupujícím při nákupu v internetovém obchodě <?= e($shop) ?> na adrese <a href="<?= e($web) ?>"><?= e($web) ?></a>.</p>
  <p><strong>Prodávající:</strong> <?= e($co) ?>. E-mail: <?= $mailA ?><?= cfg('site_phone') ? ', telefon: ' . e(cfg('site_phone')) : '' ?>.</p>
  <p>Je-li kupujícím spotřebitel, řídí se vztahy neupravené těmito podmínkami zákonem č. 89/2012 Sb., občanský zákoník, a zákonem č. 634/1992 Sb., o ochraně spotřebitele. Je-li kupujícím podnikatel, který nakupuje v rámci své podnikatelské činnosti, ustanovení na ochranu spotřebitele se na něj nevztahují.</p>

  <h2 id="objednavka">2. Objednávka a uzavření smlouvy</h2>
  <ol>
    <li>Nabídka zboží v obchodě je výzvou k podání objednávky, nikoli závazným návrhem smlouvy.</li>
    <li>Objednávku odešlete tlačítkem „Odeslat objednávku“. Před odesláním můžete zkontrolovat a opravit všechny zadané údaje.</li>
    <li>Přijetí objednávky vám potvrdíme e-mailem. Kupní smlouva je uzavřena okamžikem doručení tohoto potvrzení. Smlouvu uzavíráme v českém jazyce, uzavřenou smlouvu archivujeme v elektronické podobě a není přístupná třetím osobám.</li>
    <li>Pokud zboží nelze z vážných důvodů dodat (vyprodání, zjevná chyba v ceně), kontaktujeme vás a nabídneme řešení. Zaplacenou částku v takovém případě vrátíme do 14 dnů.</li>
    <li>Náklady na komunikaci na dálku (internet, telefon) nese kupující a neliší se od běžné sazby.</li>
  </ol>

  <h2 id="cena">3. Cena a platba</h2>
  <ol>
    <li>Ceny jsou uvedeny v Kč včetně DPH a platí v okamžiku odeslání objednávky. Akční ceny platí po dobu uvedenou u akce nebo do vyprodání zásob.</li>
    <li>Způsoby platby:
      <ul><?php foreach (cfg('payment') as $o): ?><li><?= e($o[0]) ?><?= $o[1] ? ' – příplatek ' . e(money($o[1])) : ' – zdarma' ?></li><?php endforeach; ?></ul>
    </li>
    <li>Při platbě převodem vám platební údaje pošleme e-mailem po přijetí objednávky. Kupní cena je splatná do 7 dnů. Pokud platba v této lhůtě nedorazí, můžeme objednávku zrušit.</li>
    <li>Daňový doklad (fakturu) vystavíme po zaplacení a zašleme jej e-mailem nebo přiložíme k zásilce.</li>
  </ol>

  <h2 id="dodani">4. Dodání zboží</h2>
  <ol>
    <li>Způsoby dopravy a jejich cena:
      <ul><?php foreach (cfg('shipping') as $o): ?><li><?= e($o[0]) ?> – <?= $o[1] ? e(money($o[1])) : 'zdarma' ?></li><?php endforeach; ?></ul>
    </li>
    <li>Zboží skladem odesíláme obvykle do 2 pracovních dnů od přijetí objednávky, při platbě převodem od připsání platby.</li>
    <li>Při převzetí zkontrolujte neporušenost obalu. Je-li zásilka poškozená, sepište s dopravcem záznam o škodě nebo zásilku nepřebírejte.</li>
    <li>Vlastnické právo ke zboží přechází na kupujícího zaplacením kupní ceny a převzetím zboží.</li>
  </ol>

  <h2 id="pouzite">5. Použité zboží</h2>
  <ol>
    <li>Použité (bazarové) telefony jsou v obchodě označeny jako „Použitý“. U každého kusu uvádíme jeho stav, kondici baterie, obsah balení a fotografie konkrétního kusu.</li>
    <li>Prodávající neodpovídá za vady odpovídající míře používání nebo opotřebení, které měla věc při převzetí, ani za vady, na které byl kupující výslovně upozorněn v popisu zboží (například odřeniny nebo snížená kapacita baterie).</li>
    <li>Doba, ve které lze u použitého zboží uplatnit právo z vadného plnění, je v souladu s § 2167 občanského zákoníku zkrácena na 12 měsíců od převzetí.</li>
    <li>Každý použitý telefon před odesláním kontrolujeme a dodáváme odhlášený z účtů a uvedený do továrního nastavení.</li>
  </ol>

  <h2 id="odstoupeni">6. Odstoupení od smlouvy</h2>
  <ol>
    <li>Spotřebitel může od smlouvy uzavřené na dálku odstoupit bez udání důvodu do <strong>14 dnů od převzetí zboží</strong>. Stačí, když nám v této lhůtě pošlete oznámení o odstoupení na <?= $mailA ?>. Můžete použít <a href="#formular">vzorový formulář</a>.</li>
    <li>Zboží nám pošlete zpět nejpozději do 14 dnů od odstoupení, ne na dobírku. Přímé náklady na vrácení zboží nese kupující.</li>
    <li>Peníze včetně nákladů na nejlevnější nabízený způsob dopravy vrátíme do 14 dnů od odstoupení, stejným způsobem, jakým byly přijaty, nebo jinak po dohodě. Platbu můžeme zadržet, dokud zboží neobdržíme.</li>
    <li>Zboží vraťte nepoškozené, kompletní a pokud možno v původním obalu. Za snížení hodnoty zboží v důsledku nakládání nad rámec nutného seznámení se s ním (například poškozený displej, aktivovaný zámek aktivace / iCloud) odpovídá kupující a jeho náhradu můžeme započíst proti vracené částce.</li>
    <li>Telefon před vrácením odhlaste z účtu Apple ID (funkce Najít) a vymažte data.</li>
  </ol>
  <div class="legal-form" id="formular">
    <h3>Vzorový formulář pro odstoupení od smlouvy</h3>
    <p>Adresát: <?= e($co) ?>, e-mail: <?= e($mail) ?></p>
    <p>Oznamuji, že tímto odstupuji od kupní smlouvy o nákupu tohoto zboží: ………………<br>
    Číslo objednávky: ……… · Datum objednání / převzetí: ………<br>
    Jméno a příjmení: ……… · Adresa: ………<br>
    Číslo účtu pro vrácení peněz: ………<br>
    Datum a podpis (jen u listinné podoby): ………</p>
  </div>

  <h2 id="reklamace">7. Reklamační řád</h2>
  <ol>
    <li><strong>Odpovědnost za vady.</strong> Prodávající odpovídá, že zboží při převzetí nemá vady, zejména že odpovídá popisu, je funkční a má sjednané vlastnosti.</li>
    <li><strong>Lhůta.</strong> Vady nového zboží můžete uplatnit do <strong>24 měsíců</strong> od převzetí, u použitého zboží do <strong>12 měsíců</strong> od převzetí. Vada, která se projeví během prvního roku od převzetí, se považuje za vadu existující už při převzetí, pokud to neodporuje povaze věci nebo neprokážeme opak.</li>
    <li><strong>Jak reklamovat.</strong> Napište na <?= $mailA ?> číslo objednávky, popis vady a kontakt. Domluvíme způsob předání a zboží nám pošlete i s dokladem o koupi nebo číslem objednávky. Telefon odhlaste z Apple ID (funkce Najít), jinak jej nelze diagnostikovat.</li>
    <li><strong>Vaše práva.</strong> Při vadě můžete požadovat opravu nebo výměnu zboží. Pokud to není možné, nebo se vada opakuje či ji neodstraníme v přiměřené době, můžete požadovat přiměřenou slevu nebo od smlouvy odstoupit.</li>
    <li><strong>Vyřízení.</strong> Přijetí reklamace potvrdíme e-mailem. Reklamaci vyřídíme bez zbytečného odkladu, nejpozději do <strong>30 dnů</strong> od jejího uplatnění, pokud se s vámi nedohodneme na delší lhůtě. O vyřízení vás informujeme e-mailem a vydáme potvrzení o způsobu a době vyřízení.</li>
    <li><strong>Náklady.</strong> Účelně vynaložené náklady na uplatnění oprávněné reklamace (například poštovné) vám uhradíme.</li>
    <li><strong>Na co se reklamace nevztahuje.</strong> Na opotřebení odpovídající běžnému používání, mechanické poškození (pád, prasklý displej), poškození vodou nad rámec deklarované odolnosti, neodborné zásahy a vady, na které byl kupující výslovně upozorněn u použitého zboží.</li>
    <li>Na nové iPhony se navíc vztahuje celosvětová záruka výrobce Apple, kterou lze uplatnit v autorizovaném servisu.</li>
  </ol>

  <h2 id="osobni-udaje">8. Ochrana osobních údajů</h2>
  <ol>
    <li><strong>Správce:</strong> <?= e($co) ?>, e-mail <?= $mailA ?>.</li>
    <li><strong>Jaké údaje a proč.</strong> Jméno, adresu, e-mail a telefon zpracováváme za účelem vyřízení objednávky a plnění smlouvy (čl. 6 odst. 1 písm. b GDPR) a údaje z dokladů kvůli zákonným povinnostem v účetnictví a daních (čl. 6 odst. 1 písm. c GDPR).</li>
    <li><strong>Příjemci.</strong> Údaje nezbytné pro doručení předáváme dopravci (Zásilkovna, PPL). Pokud se účastníte programu Ověřeno zákazníky, předáváme e-mail a objednané zboží společnosti Heureka Group a.s. pro zaslání dotazníku spokojenosti (oprávněný zájem). Z dotazníku se můžete kdykoli odhlásit.</li>
    <li><strong>Doba uložení.</strong> Údaje o objednávkách uchováváme po dobu nutnou pro plnění smlouvy a uplatnění práv z ní (nejdéle 4 roky) a doklady po dobu stanovenou účetními a daňovými předpisy (10 let).</li>
    <li><strong>Vaše práva.</strong> Máte právo na přístup k údajům, opravu, výmaz, omezení zpracování, přenositelnost a vznést námitku. Stížnost můžete podat u Úřadu pro ochranu osobních údajů (<a href="https://uoou.gov.cz" rel="noopener">uoou.gov.cz</a>).</li>
    <li><strong>Cookies.</strong> Obchod používá pouze nezbytné cookies pro fungování košíku a přihlášení. Pro reklamní účely cookies nepoužíváme.</li>
  </ol>

  <h2 id="spory">9. Řešení sporů a závěrečná ustanovení</h2>
  <ol>
    <li>Stížnosti vyřizujeme na <?= $mailA ?>. Dozor nad dodržováním předpisů na ochranu spotřebitele vykonává Česká obchodní inspekce (<a href="https://www.coi.cz" rel="noopener">coi.cz</a>).</li>
    <li>Spotřebitel má právo na mimosoudní řešení sporu. Příslušným subjektem je Česká obchodní inspekce, Ústřední inspektorát – oddělení ADR, Gorazdova 1969/24, 120 00 Praha 2, <a href="https://adr.coi.cz" rel="noopener">adr.coi.cz</a>.</li>
    <li>Prodávající je oprávněn k prodeji zboží na základě živnostenského oprávnění, dozor provádí příslušný živnostenský úřad.</li>
    <li>Tyto podmínky můžeme měnit, pro každou objednávku platí znění účinné v den jejího odeslání.</li>
  </ol>
</div>
<?php render_footer();
