// Informační stránky: doprava, vrácení, reklamace, dotazy, o obchodu, kontakt, podmínky, údaje.
// Právní stav ověřen 25. 12. 2026. Údaje o firmě, dopravě, platbě a akci se berou jen z configu.
import { kc, esc, obr, splatka, sVykup, m, mc, mVycet, priplatek, odKdy, popisZpusobu } from '../lib/html.mjs';
import { vraceniDnu as DNU, ukazka as U, vykup as VYKUP } from '../config.mjs';

const PLATNOST = '27. prosince 2026';   // od kdy platí texty podmínek
const ZANOVNI = '12 měsíců';            // ujednaná doba u zánovních telefonů (zákonné minimum je rok)

/** Pevné mezery v textu mezi značkami; atributy nechá být. */
const JEDN = 'Kč|%|dn[ůyíe]|den|dny|let|rok[uy]?|měsíc|hodin|pracovní|kalendářní|cm|m²|W|mm|GB|Sb\\.|ks|cykl';
const MES = 'ledna|února|března|dubna|května|června|července|srpna|září|října|listopadu|prosince';
const nb = html => html.split(/(<[^>]+>)/).map((t, i) => i % 2 ? t : t
  .replace(/(^|[\s(„])([kszvouaiKSZVOUAI]) (?=\S|$)/g, '$1$2\u00a0').replace(/(^|[\s(„\u00a0])([kszvouaiKSZVOUAI]) (?=\S|$)/g, '$1$2\u00a0')
  .replace(/§ (?=\d)/g, '§\u00a0').replace(/\b(č|odst|písm|čl|tel)\. (?=\S)/g, '$1.\u00a0')
  .replace(new RegExp(`(\\d) (?=(?:${JEDN}))`, 'g'), '$1\u00a0').replace(new RegExp(`(\\d\\.) (?=(?:\\d|${MES}))`, 'g'), '$1\u00a0')
  .replace(/(\d) (?=\d{3}\b)/g, '$1\u00a0').replace(/\be-mail/gi, x => x[0] + '-\u2060mail')).join('');

const seznam = (a, tag = 'ul') => `<${tag}>${a.map(x => `<li>${x}</li>`).join('')}</${tag}>`;
const ven = (url, t) => `<a href="${url}" rel="noopener">${t}</a>`;
const list = d => new Date(d).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Prague' });

/** Stránka s obsahem po straně. sekce: [id, nadpis, html, nadpis do obsahu] */
function text({ hlava, sekce, cisla = false, dale = [] }) {
  const n = i => cisla ? `${i + 1}. ` : '';
  const odkazy = `<ol class="${cisla ? 'cis' : ''}">${sekce.map(([id, h, , k]) => `<li><a href="#${id}">${k || h}</a></li>`).join('')}</ol>`;
  return nb(`${hlava}
<div class="obal inf">
<nav class="inf-obsah" aria-label="Obsah stránky"><h2>Na této stránce</h2>${odkazy}</nav>
<details class="inf-obsah-mob"><summary>Na této stránce</summary><nav aria-label="Obsah stránky">${odkazy}</nav></details>
<div class="inf-text proza">
${sekce.map(([id, h, html], i) => `<section aria-labelledby="${id}"><h2 id="${id}">${n(i)}${h}</h2>\n${html}</section>`).join('\n')}
${dale.length ? `<p class="inf-dale">Souvisí s tím: ${dale.map(([u, t]) => `<a href="${u}">${t}</a>`).join(', ')}.</p>` : ''}
</div></div>`);
}
const hlavaProsta = (h1, perex, pod = '') => `<header class="obal inf-hlava"><h1>${h1}</h1><p class="inf-perex">${perex}</p>${pod}</header>`;
/** Hlava s tím nejdůležitějším v číslech: [[popisek, hodnota]] */
const hlavaCisla = (h1, perex, cisla) => `<header class="plocha inf-plna"><div class="obal"><div class="inf-plna-t"><h1>${h1}</h1><p class="inf-perex">${perex}</p></div><dl class="inf-cisla">${cisla.map(([a, b, id]) => { const h = `<div><dt>${a}</dt><dd>${b}</dd></div>`; return id ? m(id, h) : h; }).join('')}</dl></div></header>`;

export default ({ produkty, cfg }) => {
  const { znacka: z, akce, doprava, platba, dopravaZdarmaOd: LIMIT } = cfg;
  const box = doprava.find(d => d.id === 'box'), kuryr = doprava.find(d => d.id === 'kuryr'), prod = doprava.find(d => d.id === 'prodejna');
  const ma = id => platba.find(p => p.id === id), dob = ma('dobirka'), spl = ma('splatky'), fak = ma('faktura');
  const skup = s => platba.filter(p => p.skupina === s).map(p => [p.id, p.veta + priplatek(p, c => ` s příplatkem ${c}`) + odKdy(p)]);
  const cenyDopravy = [['box', `box ${mc('box', box.cena)}`], ['kuryr', `kurýr ${mc('kuryr', kuryr.cena)}`]], OD = VYKUP.odSlovy;
  const nebo = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' nebo ' + a[a.length - 1]);
  const vyctySkupin = [['Předem', 'hned'], ['Později', 'pozdeji'], ['Při převzetí', 'prevzeti']].map(([t, s]) => [t, skup(s)]).filter(x => x[1].length).map(([t, a]) => m(a.map(x => x[0]).join(','), `${t} ${mVycet(a, ' nebo ')}. `)).join('');
  const adresa = `${z.ulice}, ${z.psc} ${z.mesto}`, prodejna = z.prodejna || adresa, vBrne = U ? ' v Brně' : '';
  const limit = mc('limit', LIMIT), podLimit = mc('podlimit', LIMIT - 1);
  const adapter = produkty.find(p => /20\s*W/.test(p.nazev));

  const coiAdr = `<address>Česká obchodní inspekce, Ústřední inspektorát, oddělení ADR<br>Gorazdova 1969/24, 120 00 Praha 2<br>${ven('https://adr.coi.cz/', 'adr.coi.cz')}, adr@coi.gov.cz</address>`;

  /* ───────── doprava a platba ───────── */
  const kdeplati = p => [kdeDoprava(p), p.od && `od ${kc(p.od)}`, p.do && `do ${mc('dobirkado', p.do)}`, p.firma && 'jen s IČO'].filter(Boolean).join(', ');
  const kdeDoprava = p => !p.jen ? 'u všech způsobů dopravy' : mVycet(p.jen.map(id => [id, { box: 'u boxu a pobočky', kuryr: 'u kurýra', prodejna: 'u vyzvednutí na prodejně' }[id]]));
  const dopravaHtml = text({
    hlava: hlavaCisla('Doprava a platba', `Balík k vám jede jeden až dva pracovní dny. ${m('prodejna', sVykup(`Vyzvednutí na prodejně spustíme ${OD}, až skončí rekonstrukce.`, `Na prodejně${vBrne} bývá zboží připravené do dvou hodin.`))}`, [['Box nebo pobočka', mc('box', box.cena), 'box'], ['Kurýr', mc('kuryr', kuryr.cena), 'kuryr'], [`Prodejna${vBrne}`, mc('prodejna', prod.cena), 'prodejna'], [`Nákup od ${limit}`, 'zdarma']]),
    sekce: [
      ['doprava', 'Způsoby dopravy', `<table class="inf-tab"><thead><tr><th scope="col">Způsob</th><th scope="col">Do ${podLimit}</th><th scope="col">Od ${limit}</th></tr></thead><tbody>
${doprava.map(d => m(d.id, `<tr><th scope="row">${esc(d.nazev)}<span>${popisZpusobu(d)}</span></th><td data-l="Menší nákup">${mc(d.id, d.cena)}</td><td data-l="Nad limit">zdarma</td></tr>`)).join('\n')}
</tbody></table>
<p>Do limitu se počítá cena zboží${U ? ' po slevě a po uplatnění kódu' : ''}, bez dopravy a bez příplatku za platbu. Když vám chybí pár korun, košík ukáže kolik.</p>`],
      ['terminy', 'Kdy to dorazí', `<p>Doručujeme po celé České republice. Dny se počítají od potvrzení objednávky${m('prevod', ', u převodu od chvíle, kdy peníze dorazí na účet')}. Pracovní den je pondělí až pátek kromě svátků.</p>
${m('kuryr', `<p>Příklad: objednávku z nedělního večera potvrdíme v pondělí a kurýr ji přiveze v úterý.${m('box', ' Box a pobočka mají na doručení nejvýš dva pracovní dny, tedy do středy.')}</p>`)}
${m('prodejna', sVykup(`<p>Prodejnu rekonstruujeme. Vyzvednutí na ní bude možné od ${OD}, do té doby si vyberte doručení.</p>`, `<p>Na prodejně bývá zboží připravené do 2 hodin v otevírací době. Počkejte prosím na zprávu, že je připraveno. Když přijdete dřív, zboží vám dáme, jen u toho možná budete stát.</p>`))}`],
      ['platba', 'Způsoby platby', `<table class="inf-tab"><thead><tr><th scope="col">Způsob</th><th scope="col">Příplatek</th><th scope="col">Kdy jde vybrat</th></tr></thead><tbody>
${platba.map(p => m(p.id, `<tr><th scope="row">${esc(p.nazev)}<span>${popisZpusobu(p)}</span></th><td data-l="Příplatek">${mc(p.id, p.cena, 'žádný')}</td><td data-l="Kdy jde vybrat">${kdeplati(p)}</td></tr>`)).join('\n')}
</tbody></table>
${dob ? m('priplatek', `<p>Příplatek za dobírku ${mc('dobirka', dob.cena)} se platí i u objednávek nad ${limit}. Zdarma je doprava, ne počítání hotovosti.</p>`) : ''}
${ma('prevod') ? m('prevod', `<p>${U ? '' : 'Číslo účtu a variabilní symbol pošleme e-mailem spolu s potvrzením objednávky. '}U převodu zboží rezervujeme do ${U ? '5 pracovních dnů' : '⟦splatnost⟧'} od potvrzení objednávky. Když platba do té doby nepřijde, rezervaci zrušíme a dáme vám vědět.</p>`) : ''}
${spl ? m('splatky', `<h3>Splátky</h3><p>Rozložit jde nákup od ${kc(spl.od)} na ${nebo(spl.pocty.map(String))} měsíčních splátek. Nic se nenavyšuje, RPSN je 0 %. Příklad: nákup za 30 000 Kč rozložený na ${Math.max(...spl.pocty)} splátek vyjde na ${kc(splatka(30000, Math.max(...spl.pocty)))} měsíčně a celkem zaplatíte 30 000 Kč.</p><p>Úvěr poskytuje splátková společnost, ne my. Posoudí vaši žádost a může ji zamítnout.${U ? ' Podmínky jsou tady jen ukázkové.' : ''}</p>`) : ''}
${fak ? m('faktura', `<h3>Faktura pro firmy</h3><p>Firmám a podnikatelům s IČO posíláme zboží na fakturu se splatností ${fak.splatnost} dnů. Před prvním nákupem firmu ověříme, u větší částky si můžeme říct o platbu předem.</p>`) : ''}`],
      ['prevzeti', 'Převzetí balíku', `<p>Podívejte se na krabici, než ji převezmete. Protržená páska nebo promáčknutý roh stojí za to vyfotit a říct řidiči, ať to zapíše. Balík s vážným poškozením můžete odmítnout.</p>
<p>Když poškození najdete až doma, ozvěte se co nejdřív a obal nevyhazujte. Pozdější nahlášení vaše práva neruší, jen se hůř dohledává, kde se to stalo.</p>
<p>Za zboží odpovídáme do chvíle, kdy ho převezmete. Balík ztracený cestou je naše starost.</p>`],
      ['nevyzvednuti', 'Když balík nestihnete', `<p>Nevyzvednutý balík se vrátí k nám a my vám napíšeme. Domluvíme nové doručení, nebo objednávku zrušíme a peníze vrátíme. Pokutu za nevyzvednutí si neúčtujeme.</p>`],
    ],
    dale: [['vraceni.html', 'vrácení zboží'], ['reklamace.html', 'reklamace'], ['caste-dotazy.html', 'časté dotazy']],
  });

  /* ───────── vrácení ───────── */
  const formular = `<div class="inf-form" id="formular-tisk">
<h3>Oznámení o odstoupení od smlouvy</h3>
<p class="inf-form-pozn">Vyplňte tento formulář a pošlete ho zpět pouze v případě, že chcete odstoupit od smlouvy.</p>
<dl>
<div><dt>Adresát</dt><dd>${esc(z.firma)}, ${esc(adresa)}, ${esc(z.email)}</dd></div>
<div class="siroky"><dt>Oznamuji/oznamujeme (*), že tímto odstupuji/odstupujeme (*) od smlouvy o nákupu tohoto zboží (*)</dt><dd class="linka vyssi"></dd></div>
<div><dt>Datum objednání (*) / datum obdržení (*)</dt><dd class="linka"></dd></div>
<div><dt>Číslo objednávky</dt><dd class="linka"></dd></div>
<div><dt>Jméno a příjmení spotřebitele/spotřebitelů</dt><dd class="linka"></dd></div>
<div><dt>Adresa spotřebitele/spotřebitelů</dt><dd class="linka"></dd></div>
<div><dt>Podpis (jen u listinné podoby)</dt><dd class="linka"></dd></div>
<div><dt>Datum</dt><dd class="linka"></dd></div>
</dl>
<p class="inf-form-pozn">(*) Nehodící se škrtněte nebo údaje doplňte.</p></div>`;
  const vraceniHtml = text({
    hlava: hlavaCisla('Vrácení zboží', 'Důvod uvádět nemusíte, ale když nám ho řeknete, budeme rádi. Lhůta běží od převzetí balíku.', [['Podle zákona', '14 dní'], ['U nás', `${DNU} dní`], ['Peníze zpátky', 'do 14 dnů']]),
    sekce: [
      ['postup', 'Jak na to', seznam([
        'Dejte nám ve lhůtě vědět, že od smlouvy odstupujete. Stačí e-mail s číslem objednávky, telefonát s následným potvrzením nebo papírový formulář níže. Rozhoduje den, kdy zprávu odešlete.',
        'Telefon zálohujte, vypněte na něm Najít a smažte ho. Přesný postup je <a href="#telefon">o kousek níž</a>.',
        sVykup('Zboží pošlete do 14 dnů', 'Zboží pošlete nebo přineste do 14 dnů') + ' od odstoupení. Přibalte všechno, co bylo v krabici, a kopii dokladu.',
        'Peníze vrátíme do 14 dnů od odstoupení stejnou cestou, jakou přišly. Počkat s tím můžeme jen do chvíle, než zboží dorazí nebo než nám pošlete doklad o odeslání.',
      ], 'ol')],
      ['lhuta', 'Zákonných 14 dní a našich 30', `<table class="inf-tab"><thead><tr><th scope="col">&nbsp;</th><th scope="col">Podle zákona</th><th scope="col">U nás</th></tr></thead><tbody>
<tr><th scope="row">Nákup přes web</th><td data-l="Podle zákona">14 dní od převzetí</td><td data-l="U nás">${DNU} dní od převzetí</td></tr>
<tr><th scope="row">Nákup přímo na prodejně</th><td data-l="Podle zákona">bez nároku</td><td data-l="U nás">${DNU} dní s dokladem</td></tr>
<tr><th scope="row">Vrácení peněz</th><td data-l="Podle zákona">do 14 dnů</td><td data-l="U nás">do 14 dnů</td></tr>
</tbody></table>
<p>Prodloužená lhůta je náš dobrovolný závazek a platí pro ni stejná pravidla jako pro zákonnou. Na zákonných právech vám nic neubírá. Když si koupíte víc věcí a dorazí postupně, počítá se od převzetí poslední z nich.</p>
<p>Lhůta 14 dní vychází z § 1829 občanského zákoníku. Kdybychom vás o právu odstoupit řádně nepoučili, prodloužila by se o rok.</p>`, 'Lhůta 14 a 30 dní'],
      ['stav', 'V jakém stavu zboží vrátit', `<p>Krabici otevřít smíte. Zboží si můžete prohlédnout a vyzkoušet tak, jak byste to udělali v kamenném obchodě: zapnout, osahat, vyfotit pár snímků, zkusit velikost v kapse.</p>
<p>Odpovídáte až za to, co jde nad běžné vyzkoušení. Škrábance, prasklé sklo, chybějící kabel nebo týdny každodenního používání snižují hodnotu a o tu částku můžeme vrácené peníze zkrátit. Vždycky vám napíšeme kolik a proč, s fotkami.</p>
<p>Originální krabice pomůže, podmínkou ale není. Ochranné sklo, které už jednou drželo na displeji, podruhé neprodáme, takže u něj počítejte s výrazným snížením hodnoty.</p>
<p>Zákon zná výjimky, u kterých odstoupit nejde, třeba věci vyrobené na míru. V našem běžném sortimentu žádné takové nejsou.</p>`, 'Stav zboží'],
      ['naklady', 'Kdo platí dopravu', `<p>Spolu s cenou zboží vracíme i to, co jste zaplatili za doručení k vám, a to až do výše nejlevnějšího způsobu, který jsme nabízeli. ${m('placene', `Dnes je to ${mc('nejmin', box.cena)}.`)} Při vrácení jen části objednávky doručení nevracíme.</p>
<p>Cestu zpátky platíte vy. ${sVykup(`Zdarma to půjde na prodejně, až ji ${OD} znovu otevřeme.`, `Zdarma je to na prodejně: ${esc(prodejna)}, ${esc(z.hodiny)}.`)} Balík na dobírku nepřebíráme, protože by se v tom ztratily peníze i přehled.</p>`],
      ['telefon', 'Než vrátíte iPhone', seznam([
        'Zálohujte ho na iCloud nebo do počítače.',
        'V Nastavení klepněte na své jméno, pak na Najít a Najít iPhone. Vypněte ho. Bez toho zůstane telefon zamčený na váš Apple účet a nikdo další ho nespustí.',
        'V Nastavení otevřete Obecné, úplně dole položku pro přenos a reset a v ní zvolte smazání dat a nastavení.',
        'Vyndejte SIM kartu, pokud v telefonu nějaká je. Pokud používáte eSIM, domluvte si její převod s operátorem předem.',
      ], 'ol') + '<p>Heslo k Apple účtu ani kód telefonu nám neposílejte. K ničemu je nepotřebujeme.</p>'],
      ...(U ? [['tlacitko', 'Tlačítko Odstoupit od smlouvy', `<p>Od 1. ledna 2027 musí každý český e-shop umožnit odstoupení i přímo na webu. Ukládá to nový § 1830a občanského zákoníku, který doplnil zákon č. 159/2026 Sb. podle směrnice (EU) 2023/2673. Unie s tím počítala od 19. června 2026, česká úprava dorazila později.</p>
<p>V ostrém obchodě by tlačítko bylo na této stránce, v patičce a v potvrzení objednávky po celých ${DNU} dní. Funguje na dvě kliknutí:</p>${seznam([
        'Kliknete na „Odstoupit od smlouvy“ a uvedete jméno, číslo objednávky a e-mail, kam má přijít potvrzení.',
        'Zkontrolujete údaje a kliknete na „Potvrdit odstoupení od smlouvy“.',
        'Bez zbytečného odkladu dostanete potvrzení s obsahem vašeho prohlášení, datem a časem odeslání.',
      ], 'ol')}
<p>Odstoupit e-mailem nebo dopisem půjde samozřejmě dál. <strong>V této ukázce tlačítko není</strong>, protože tu žádná smlouva nevzniká a žádné údaje nesbíráme.</p>`]] : []),
      ['formular', 'Vzorový formulář', `<p>Použít ho nemusíte, postačí jakákoli zpráva, ze které je jasné, že od smlouvy odstupujete. Znění vychází z nařízení vlády č. 29/2023 Sb., navíc je jen řádek pro číslo objednávky.${U ? ' Vzor mění novela č. 66/2026 Sb. účinná od 19. června 2026, ostrý obchod proto musí formulář porovnat s aktuální přílohou.' : ''}</p>
<p><button type="button" class="tl tl-obrys inf-netisk" data-tisk>Vytisknout formulář</button></p>${formular}
<p class="poznamka inf-netisk">Formulář se vyplňuje rukou na papíře. Na web se nic nepíše a nic se nikam neposílá.</p>`],
      ['vada', 'Když je zboží vadné', `<p>To není vrácení, ale <a href="reklamace.html">reklamace</a>. Dopravu při ní platíme my a máte na ni mnohem víc času.</p>`],
    ],
    dale: [['reklamace.html', 'reklamace a záruka'], ['obchodni-podminky.html', 'obchodní podmínky']],
  });

  /* ───────── reklamace ───────── */
  const opravaPravidlo = `<p>Od 1. ledna 2027 se doba po opravě prodlužuje. Zavádí to zákon č. 271/2026 Sb. a týká se smluv uzavřených od tohoto dne:</p>${seznam([
    'u nového zboží, které při reklamaci opravíme, odpovídáme za vady celkem 3 roky od převzetí,',
    'u použitého zboží se ujednaná doba při první opravě prodlouží o 1 rok.',
  ])}<p>Pro nákupy do 31. prosince 2026 platí dosavadní pravidla: doba po opravě neběží znovu, jen se zastaví na dny, kdy jste zboží kvůli oprávněné reklamaci nemohli používat.</p>`;
  const reklamaceHtml = text({
    hlava: hlavaProsta('Reklamace a záruka', `Na nové zboží máte dva roky, na zánovní ${ZANOVNI}. Reklamaci vyřídíme nejpozději do 30 dnů a cestu k nám zaplatíme.`),
    sekce: [
      ['doba', 'Jak dlouho za zboží odpovídáme', `<table class="inf-tab"><thead><tr><th scope="col">Zboží</th><th scope="col">Vadu můžete vytknout</th><th scope="col">Vadu při převzetí nemusíte dokazovat</th></tr></thead><tbody>
<tr><th scope="row">Nový telefon a příslušenství</th><td data-l="Vadu můžete vytknout">2 roky od převzetí</td><td data-l="Nemusíte dokazovat">první rok</td></tr>
<tr><th scope="row">Zánovní telefon</th><td data-l="Vadu můžete vytknout">${ZANOVNI} od převzetí</td><td data-l="Nemusíte dokazovat">první rok</td></tr>
</tbody></table>
<p>Lidé tomu říkají záruka, zákon práva z vadného plnění. Odpovídáme za to, že zboží při převzetí nemělo vadu. Když se závada objeví během prvního roku, má se za to, že tam byla už od začátku, a opak musíme prokázat my. Později je dokazování na vás, pokud se nedohodneme jinak.</p>
<p>U použitého zboží zákon dovoluje dvouletou dobu zkrátit až na jeden rok. Děláme to u zánovních telefonů a ${ZANOVNI} vždy uvádíme předem.</p>`, 'Doby pro nové a zánovní'],
      ['co', 'Co je vada a co není', `<p>Vada je, když zboží nemá vlastnosti, které jsme popsali, nehodí se k běžnému použití, chybí mu příslušenství nebo k němu nechodí aktualizace, které můžete rozumně čekat. Příklady: hluchý řádek na displeji, reproduktor, který chrčí při normální hlasitosti, kryt, který nesedí na model uvedený na obalu.</p>
<p>Vadou není běžné opotřebení, poškození pádem nebo vodou ani závada, na kterou jsme vás před nákupem upozornili a vy jste s ní výslovně souhlasili.</p>
<p>Baterie časem ztrácí kapacitu a samotný pokles vadou není. Když ale kapacita spadne nápadně rychleji, než odpovídá stáří a používání, reklamujte ji. U zánovních telefonů nejsou vadou stopy používání, které odpovídají popsanému stavu. Nefunkční tlačítko mezi ně nepatří.</p>`],
      ['narok', 'Na co máte právo', `<p>Nejdřív se vada odstraňuje. Vyberete si, jestli chcete <strong>opravu</strong>, nebo <strong>výměnu za nový kus</strong>. Odmítnout zvolený způsob můžeme jen tehdy, když není možný nebo je proti tomu druhému nepřiměřeně drahý.</p>
<p><strong>Slevu z ceny nebo vrácení peněz</strong> můžete chtít, když:</p>${seznam([
        'vadu odmítneme odstranit nebo ji neodstraníme včas,',
        'se vada objeví znovu,',
        'je vada podstatným porušením smlouvy,',
        'je zjevné, že ji v přiměřené době nebo bez značných obtíží neodstraníme.',
      ])}
<p>Kvůli nevýznamné vadě od smlouvy odstoupit nejde. Že je nevýznamná, ale musíme prokázat my.</p>`],
      ['postup', 'Jak reklamovat', seznam([
        `Napište na ${esc(z.email)} nebo zavolejte na ${esc(z.telefon)}. Uveďte číslo objednávky, co se děje a co si přejete.`,
        sVykup(`Pošleme vám štítek a balík od vás vyzvedneme na naše náklady. Prodejnu rekonstruujeme, zboží na ni můžete přinést od ${OD}.`, `Zboží přineste na prodejnu (${esc(prodejna)}, ${esc(z.hodiny)}), nebo vám pošleme štítek a balík od vás vyzvedneme na naše náklady.`),
        'Telefon předtím zálohujte. Kód ani heslo k Apple účtu nepotřebujeme, na postupu pro konkrétní závadu se domluvíme.',
        'Hned dostanete písemné potvrzení: kdy jste reklamovali, co, jakou vadu, co požadujete a kam vám máme dát vědět.',
        'Do 30 dnů reklamaci vyřídíme a řekneme vám výsledek. Potom přijde potvrzení o datu a způsobu vyřízení, u opravy i o tom, co se opravilo a jak dlouho to trvalo. Zamítnutí zdůvodníme písemně.',
      ], 'ol') + `<p>Původní krabici k reklamaci nechceme. Doklad pomůže, ale koupi můžete prokázat i jinak, třeba výpisem z účtu.</p><p>Delší lhůta než 30 dnů platí jen tehdy, když se na ní spolu domluvíme. Když termín bez dohody propásneme, můžete od smlouvy odstoupit nebo chtít přiměřenou slevu.</p>`],
      ['naklady', 'Kdo platí dopravu', '<p>U oprávněné reklamace my, tam i zpátky. Když jste za cestu něco utratili sami, pošlete nám účtenku a účelně vynaložené náklady vrátíme. Řekněte si o ně nejpozději do měsíce po skončení doby, ve které lze vadu vytknout.</p>'],
      ['po-oprave', 'Doba po opravě a výměně', opravaPravidlo],
      ['vyrobce', 'Záruka výrobce', `<p>Apple dává ke svým výrobkům vlastní omezenou roční záruku. Platí vedle vašich práv vůči nám a nic z nich neubírá. Můžete si vybrat, na koho se obrátíte. U nás reklamujete podle českého zákona, u výrobce podle jeho podmínek.</p>
<p>Od 1. ledna 2027 platí také zákon č. 272/2026 Sb. o opravách výrobků. Výrobce podle něj musí na žádost opravit i telefon, na který se už odpovědnost prodejce nevztahuje, pokud pro daný výrobek existují evropská pravidla opravitelnosti. Oprava může být placená.</p>`],
      ['oznameni', 'Evropské oznámení o zákonné záruce', `<p>Nařízení (EU) 2025/1960 zavedlo jednotné oznámení o zákonné záruce a použije se od 27. září 2026. ${U ? 'Od kdy přesně ho musí ukazovat český obchod, ať před spuštěním ověří právník. Podobu oznámení nesmí obchod měnit, takže ho tu nenapodobujeme. Do ostrého provozu patří originál ze stránek' : 'Celé znění najdete na stránkách'} ${ven('https://europa.eu/youreurope/business/selling-in-eu/consumer-contracts-guarantees/eu-legal-guarantee-notice-and-garan-label/index_cs.htm', 'Your Europe')}.</p>`, 'Evropské oznámení'],
      ['spor', 'Když se nedohodneme', `<p>Obraťte se na Českou obchodní inspekci, která spotřebitelské spory řeší mimosoudně a zdarma. Návrh jde podat do jednoho roku od chvíle, kdy jste u nás svůj nárok uplatnili poprvé, a je potřeba doložit, že jste se s námi zkusili domluvit.</p>${coiAdr}
<p>Evropská platforma pro řešení sporů on-line (ODR) skončila 20. července 2025, odkaz na ni proto už nikde nehledejte. Pro nákup v jiné zemi Unie je tu ${ven('https://evropskyspotrebitel.gov.cz/', 'Evropské spotřebitelské centrum')}.</p>`],
    ],
    dale: [['vraceni.html', 'vrácení bez udání důvodu'], ['obchodni-podminky.html#vady', 'vadné plnění v obchodních podmínkách'], ['kontakt.html', 'prodejna a kontakt']],
  });

  /* ───────── časté dotazy ───────── */
  const fd = (q, a, trida = '', otevrit = false) => `<details${trida ? ` class="${trida}"` : ''}${otevrit ? ' open' : ''}><summary>${q}</summary><div>${a}</div></details>`;
  const dotazy = [
    ['obchod', 'Obchod a ceny', [
      ...(U ? [fd('Je Ohryzek skutečný obchod?', '<p>Není. Je to ukázka e-shopu se smyšlenou firmou. Můžete vybírat, porovnávat, plnit košík a projít pokladnu, ale objednávka se neodešle a nic nezaplatíte.</p>', '', true)] : []),
      U && fd('Co znamená přeškrtnutá cena?', `<p>V ostrém obchodě nejnižší cenu, za kterou se výrobek prodával v posledních 30 dnech před slevou. Tak to chce § 12a zákona o ochraně spotřebitele. V ukázce žádná historie prodejů není, takže jde jen o orientační běžnou cenu.</p>`),
      U && fd('Do kdy platí povánoční ceny?', `<p>Od ${list(akce.od)} do ${list(akce.do)}, do poslední minuty dne. Platí cena, kterou vidíte v pokladně při odeslání objednávky. Zboží vložené do košíku si slevu po skončení akce nepodrží.</p>`, 'v-akci'),
      fd('Dostanu fakturu na firmu?', '<p>Ano, IČO a DIČ se uvádějí v objednávce. Při nákupu na firmu ale neplatí spotřebitelská pravidla, hlavně zákonné vrácení do 14 dnů a dvouletá doba na vytknutí vad. Podrobnosti jsou v <a href="obchodni-podminky.html#firmy">obchodních podmínkách</a>.</p>'),
    ]],
    ['telefony', 'Telefony a příslušenství', [
      fd('Je u iPhonu nabíječka?', `<p>Není. V krabici nového iPhonu je kabel USB-C, adaptér do zásuvky Apple nepřidává. ${adapter ? `Když doma žádný nemáte, vezměte si <a href="${adapter.url}">${esc(adapter.nazev)}</a>.` : 'Adaptéry najdete v <a href="prislusenstvi.html">příslušenství</a>.'}</p>`),
      fd('Vejde se do iPhonu Air moje SIM karta?', '<p>Nevejde, iPhone Air nemá přihrádku na SIM. Funguje jen s eSIM, kterou vám nahraje operátor. Zařiďte si ji dřív, než starý telefon smažete.</p>'),
      fd('V čem se liší zánovní „Jako nový“ a „Běžné stopy“?', '<p>Ve vzhledu a v ceně. „Jako nový“ nemá stopy, které byste při držení v ruce viděli. „Běžné stopy“ mají vlasové škrábance na rámu nebo zádech, fungují ale stejně. Vyberete si u <a href="zanovni.html">zánovních telefonů</a>. Fotky ukazují model a barvu, ne konkrétní kus.</p>'),
      fd('Bude mi kryt z předchozího iPhonu sedět na nový?', '<p>Spolehněte se jen na model uvedený u výrobku. Telefony se stejnou úhlopříčkou mívají jinak velký fotoaparát nebo posunutá tlačítka. Číslo svého modelu najdete v Nastavení, Obecné, Informace.</p>'),
      fd('Můžu s iPhonem do bazénu?', '<p>Radši ne. Odolnost proti vodě se měří v klidné sladké vodě a s používáním klesá. Poškození tekutinou Apple do své záruky nezahrnuje. Pád do umyvadla telefon obvykle ustojí, plavání s ním neplánujte.</p>'),
    ]],
    ['doruceni', 'Doprava a platba', [
      fd('Kdy telefon dorazí?', `<p>${m('kuryr', 'Kurýrem příští pracovní den po potvrzení objednávky. ')}${m('box', `Do boxu nebo na pobočku do 2 pracovních dnů${U ? '' : ', doručuje ⟦veze:box⟧'}. `)}${m('prodejna', sVykup(`Vyzvednutí na prodejně bude kvůli rekonstrukci možné až od ${OD}.`, `Na prodejně${vBrne} je zboží připravené do 2 hodin v otevírací době.`))}</p>`),
      fd('Od kolika korun je doprava zdarma?', `<p>Od ${limit} za zboží${U ? ' po slevě' : ''}. ${m('box,kuryr', `Pod touto částkou platí ceník: ${mVycet(cenyDopravy)}.`)}</p>`),
      fd('Musím se kvůli nákupu registrovat?', '<p>Nemusíte. ' + (U ? 'Objednávku dokončíte i bez účtu. <a href="ucet.html">Účet</a> se hodí, když chcete mít objednávky, doklady a reklamace pohromadě a nepsat pokaždé adresu.' : 'Objednáte bez účtu, stačí nám jméno, kontakt a adresa.') + '</p>'),
      fd('Jak můžu zaplatit?', `<p>${vyctySkupin}${dob ? m('priplatek', 'Příplatek za dobírku se platí i u objednávek s dopravou zdarma. ') : ''}Která platba jde ke které dopravě, ukazuje <a href="doprava-a-platba.html#platba">přehled plateb</a>.</p>`),
      ...(spl ? [m('splatky', fd('Jak fungují splátky?', `<p>U nákupu od ${kc(spl.od)} si v pokladně vyberete ${nebo(spl.pocty.map(String))} splátek a hned vidíte, kolik budete měsíčně platit. Bez navýšení a s RPSN 0 %. O schválení rozhoduje splátková společnost.</p>`))] : []),
      ...(fak ? [fd('Můžu nakoupit na firmu?', `<p>Ano. V pokladně zaškrtnete nákup na firmu a doklad vystavíme na IČO.${m('faktura', ` Zaplatit pak jde i na fakturu se splatností ${fak.splatnost} dnů.`)} Na nákup na IČO se ale nevztahuje spotřebitelské právo na vrácení bez udání důvodu.</p>`)] : []),
    ]],
    ['potom', 'Vrácení a reklamace', [
      fd('Můžu vrátit rozbalený telefon?', `<p>Ano, do ${DNU} dnů od převzetí. Vyzkoušet ho smíte jako v obchodě. Škrábance nebo delší používání ale snižují hodnotu a o tu část můžeme vrácené peníze zkrátit. Předtím vypněte Najít a telefon smažte, <a href="vraceni.html#telefon">návod je tady</a>. Peníze pošleme do 14 dnů od odstoupení stejným způsobem, jakým jste platili.</p>`),
      fd('Jak dlouho trvá reklamace?', '<p>Nejvýš 30 dnů včetně opravy. Když lhůtu bez dohody nedodržíme, můžete chtít slevu nebo peníze zpátky.</p>'),
      fd('Vztahuje se reklamace i na baterii?', '<p>Na vadnou ano, na obyčejné stárnutí ne. Apple u iPhonu 15 a novějších uvádí, že baterie má při běžných podmínkách po 1 000 nabíjecích cyklech udržet 80 % původní kapacity. Když ta vaše klesá výrazně rychleji, ozvěte se.</p>'),
      fd('Kam se starým telefonem?', `<p>${sVykup(`Funkční budeme znovu vykupovat od ${VYKUP.odSlovy}, teď rekonstruujeme prodejnu. <a href="vykup.html">Orientační cenu</a> si můžete spočítat předem.`, 'Funkční zkuste nabídnout do <a href="vykup.html">výkupu</a>.')} Nefunkční od vás při nákupu nového vezmeme zdarma, kus za kus, a předáme k recyklaci. Víc je v <a href="obchodni-podminky.html#elektroodpad">podmínkách</a>.</p>`),
    ]],
  ];
  const dotazyHtml = text({
    hlava: hlavaProsta('Časté dotazy', 'Otázky, na které bychom jinak odpovídali do telefonu. Když tu ta vaše chybí, podívejte se na <a href="kontakt.html">kontakt</a>.'),
    sekce: dotazy.map(([id, h, q]) => [id, h, `<div class="inf-dotazy">${q.filter(Boolean).join('\n')}</div>`]),
  });

  /* ───────── o obchodu ───────── */
  const oNasHtml = nb(`<header class="inf-onas"><div class="inf-onas-t plocha"><div><h1>Malý obchod s jedním druhem telefonů</h1><p class="inf-perex">Prodáváme iPhony a věci, které k nim patří. Nic jiného neumíme tak dobře, abychom to mohli radit druhým.</p></div></div>
<div class="inf-onas-f"><img src="${obr('iphone-18-pro-burgundska', 800)}" width="671" height="800" alt="Zadní strana a displej iPhonu 18 Pro v burgundské barvě"></div></header>
<div class="obal inf-onas-obsah">
<section class="inf-dva"><h2>Proč zrovna ohryzek</h2><div><p>Protože z jablka nakonec vždycky zůstane. A taky se nám líbilo jméno, které se nesnaží znít jako technologická firma.</p>
<p>Ve znaku je telefon ukousnutý z obou stran. Kdo ho vidí poprvé, hádá přesýpací hodiny. Zvykli jsme si.</p></div></section>
<section class="inf-dva"><h2>Jak prodáváme</h2><div>
<p>U každého modelu píšeme, pro koho je a pro koho není. Když vám stačí levnější telefon, chceme, abyste to na webu poznali dřív než na účtu. Od toho je <a href="porovnani.html">porovnání</a> a <a href="poradna.html">poradna</a>.</p>
<p>Zánovní telefony mají vlastní oddělení i vlastní popis stavu, aby se nepletly s novými. A na vrácení necháváme ${DNU} dní místo povinných 14, protože první týden s novým telefonem lidi hlavně přenášejí fotky.</p>
<p>Pojištění displeje, prodlouženou záruku ani čisticí sadu za tři stovky vám v pokladně nabízet nebudeme.</p></div></section>
</div>
${U ? `<section class="plocha-sv inf-priznani"><div class="obal"><h2>Co je na tomhle webu skutečné</h2>
<table class="inf-tab"><tbody>
<tr><th scope="row">Telefony a příslušenství</th><td>Skutečné. Modely existují a jejich parametry vycházejí z údajů výrobců.</td></tr>
<tr><th scope="row">Ceny</th><td>Orientační, podle běžných cen na českém trhu v prosinci 2026. Za tyto peníze vám tu nikdo nic neprodá.</td></tr>
<tr><th scope="row">Firma, prodejna a kontakty</th><td>Smyšlené, včetně téhle stránky. IČO ${esc(z.ico)} nikomu nepatří.</td></tr>
<tr><th scope="row">Košík a pokladna</th><td>Fungují až k odeslání objednávky. Tam ukázka končí.</td></tr>
<tr><th scope="row">Recenze a počty zákazníků</th><td>Žádné tu nejsou, protože žádní zákazníci nejsou.</td></tr>
</tbody></table>
<p class="inf-odkazy"><a class="tl" href="iphony.html">Prohlédnout iPhony</a><a class="odkaz" href="kontakt.html">Prodejna a kontakt</a></p></div></section>` : ''}`);

  /* ───────── kontakt ───────── */
  const DNY = ['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'], PLNE = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'];
  const hodiny = Array(7).fill('zavřeno');
  if (!U) hodiny.forEach((_, i) => { hodiny[i] = `⟦hod${i}⟧`; });
  else for (const cast of z.hodiny.split(',')) { const [d, h] = cast.trim().split(/\s+/), [a, b = a] = d.split('–'); for (let i = DNY.indexOf(a); i <= DNY.indexOf(b); i++) hodiny[i] = h.replace('–', ':00–') + ':00'; }
  const kontaktHtml = nb(`<header class="plocha inf-kontakt"><div class="obal"><div><h1>Prodejna a kontakt</h1>
<address class="inf-adresa">${U ? `${esc(z.ulice)}<br>${esc(z.psc)} ${esc(z.mesto)}` : esc(prodejna)}</address>
<p class="inf-spoj">${U ? `<span>${esc(z.telefon)}</span><a href="mailto:${esc(z.email)}">${esc(z.email)}</a></p>
<p class="inf-pozor">Adresa a telefon jsou smyšlené. Prosíme, nikam nejezděte ani nevolejte, obchod je zatím jen ukázka.` : `<a href="tel:${z.telefon}">${z.telefon}</a><br><a href="mailto:${z.email}">${z.email}</a>`}</p></div>
<div class="inf-hodiny"><h2>${sVykup(`Otevírací doba od ${OD}`, 'Otevírací doba')}</h2>${sVykup('<p class="inf-zavreno">Prodejnu rekonstruujeme a teď máme zavřeno. E-shop, telefon i e-mail fungují dál.</p>', '')}<table data-hodiny><tbody>${PLNE.map((d, i) => `<tr data-den="${(i + 1) % 7}"><th scope="row">${d}</th><td>${hodiny[i]}</td></tr>`).join('')}</tbody></table><p>O státních svátcích máme zavřeno.</p></div></div></header>
<div class="obal inf-kontakt-obsah">
<section class="inf-dva"><h2>Jak se nejlíp domluvit</h2><div>
<table class="inf-tab"><thead><tr><th scope="col">Co řešíte</th><th scope="col">Kudy na to</th></tr></thead><tbody>
<tr><th scope="row">Výběr telefonu</th><td>${sVykup('Zavolejte nebo napište, poradíme vám na dálku.', 'Zavolejte, nebo přijďte. Osobně to trvá deset minut a můžete si telefony porovnat v ruce.')}</td></tr>
<tr><th scope="row">Objednávka na cestě</th><td>Zavolejte ${sVykup('v pracovní den', 'v otevírací době')} a mějte po ruce číslo objednávky.</td></tr>
<tr><th scope="row">Vrácení zboží</th><td>E-mail s číslem objednávky. Postup a formulář jsou na stránce <a href="vraceni.html">Vrácení zboží</a>.</td></tr>
<tr><th scope="row">Reklamace</th><td>E-mail s popisem závady, ideálně s fotkou nebo videem. Další kroky popisuje <a href="reklamace.html#postup">Reklamace a záruka</a>.</td></tr>
<tr><th scope="row">Výkup</th><td>${sVykup(`Kvůli rekonstrukci prodejny ho spustíme znovu ${VYKUP.odSlovy}. Cenu si můžete odhadnout předem na stránce <a href="vykup.html">Výkup</a>.`, 'Cenu si odhadnete na stránce <a href="vykup.html">Výkup</a>, telefon pak přinesete na prodejnu nebo pošlete.')}</td></tr>
</tbody></table>
<p>Na e-maily odpovídáme do příštího pracovního dne. Heslo k Apple účtu, kód telefonu ani číslo karty po vás nikdy chtít nebudeme.</p></div></section>
${sVykup('', `<section class="inf-dva"><h2>Než dorazíte na prodejnu</h2><div>${m('prodejna', '<p>Když jdete pro objednávku, počkejte na zprávu, že je připravená.</p>')}${seznam([
    'K reklamaci vezměte telefon a doklad. Krabici můžete nechat doma.',
    `Telefon na výkup nebo k vrácení předem zálohujte a vypněte na něm Najít. U pultu to jde taky, jen déle.`,
    'Zaplatit můžete hotově i kartou.',
  ])}
${U ? '<p>Mapu tu nenajdete schválně. Dům, který neexistuje, by na ní vypadal přesvědčivěji, než je zdrávo.</p>' : ''}</div></section>`)}
<section class="inf-dva"><h2>Údaje o firmě</h2><div><dl class="inf-udaje"><div><dt>Název</dt><dd>${esc(z.firma)}</dd></div><div><dt>Sídlo</dt><dd>${esc(adresa)}</dd></div><div><dt>IČO</dt><dd>${esc(z.ico)}</dd></div><div><dt>DIČ</dt><dd>${U ? esc(z.dic) : '⟦dic nebo ne⟧'}</dd></div>${U ? '' : '<div><dt>Zápis</dt><dd>⟦zapis⟧</dd></div>'}</dl>
${U ? '<p class="poznamka">Čísla jsou záměrně neplatná. V obchodním rejstříku firmu nehledejte.</p>' : ''}</div></section></div>`);

  /* ───────── obchodní podmínky ───────── */
  const p = (...a) => a.filter(Boolean).map(x => `<p>${x}</p>`).join('\n');
  const podminkyHtml = text({
    cisla: true,
    hlava: hlavaProsta('Obchodní podmínky', 'Co platí, když u nás nakoupíte. Psali jsme je tak, aby se daly přečíst na jedno posezení.', U ? `<p class="inf-vzor"><strong>Tohle je vzor pro ukázkový obchod.</strong> Před ostrým použitím ho musí projít právník. Znění k ${PLATNOST}.</p>` : ''),
    sekce: [
      ['kdo', 'Kdo prodává a pro koho podmínky platí', p(
        `Prodávající je ${esc(z.firma)}, se sídlem ${esc(adresa)}, IČO ${esc(z.ico)}${U ? `, DIČ ${esc(z.dic)}` : '⟦, dic⟧'}. ${U ? '' : '⟦zapis⟧. '}Spojit se s námi můžete na ${esc(z.telefon)} a ${esc(z.email)}.${U ? ' (Firma, adresa i telefon jsou smyšlené.)' : ''}`,
        'Podmínky upravují kupní smlouvu mezi námi a vámi při nákupu na webu a přiměřeně i na prodejně. Jsou součástí smlouvy podle § 1751 občanského zákoníku. Co v nich není, řeší zákon č. 89/2012 Sb., občanský zákoník, a u spotřebitelů i zákon č. 634/1992 Sb., o ochraně spotřebitele.',
        'Spotřebitel je člověk, který nakupuje mimo své podnikání. Když se s námi písemně dohodnete na něčem jiném, má dohoda přednost před těmito podmínkami.'), 'Kdo prodává'],
      ['smlouva', 'Jak vznikne smlouva', p(
        'Zboží vložíte do košíku, zvolíte dopravu a platbu a zkontrolujete souhrn. Až do odeslání můžete všechno změnit nebo opravit.',
        U && 'Objednat můžete s účtem i bez něj, podmínky jsou stejné. Účet je zdarma, přihlašovací údaje si chraňte a zrušit ho můžete kdykoliv. Na už uzavřené smlouvy zrušení účtu vliv nemá.',
        'Objednávku odešlete tlačítkem „Objednat s povinností platby“.' + (U ? '' : ' Můžete ji také nadiktovat telefonem.') + ' Tím nám navrhujete uzavření smlouvy. Hned potom vám e-mailem potvrdíme, že objednávka dorazila. Smlouva vznikne ve chvíli, kdy vám objednávku potvrdíme jako přijatou. Vystavení zboží na webu samo o sobě závaznou nabídkou není a § 1732 odst. 2 občanského zákoníku se nepoužije.',
        'S potvrzením dostanete shrnutí objednávky, tyto podmínky a poučení o odstoupení v podobě, kterou si můžete uložit. Smlouvu uzavíráme v češtině, archivujeme ji a cizím lidem ji neukazujeme. Za použití internetu nebo telefonu si nic neúčtujeme, platíte jen svého operátora.',
        U && 'V této ukázce žádná smlouva nevznikne. Objednávka se neodešle.')],
      ['ceny', 'Ceny a slevy', p(
        `Ceny jsou konečné, ${U ? 'včetně DPH a' : '⟦dph?včetně DPH a|včetně⟧'} zákonných poplatků, i recyklačního. Dopravu a příplatek za platbu vidíte zvlášť ještě před odesláním objednávky. Platí cena z okamžiku, kdy objednávku odešlete.`,
        'Když oznámíme slevu, uvedeme u ní i nejnižší cenu, za kterou jsme výrobek prodávali v posledních 30 dnech před slevou. Slevu v procentech počítáme z této ceny. Vyžaduje to § 12a zákona o ochraně spotřebitele. Pokud se sleva během jedné akce postupně zvyšuje, počítá se 30 dnů před jejím začátkem.',
        U && 'Slevový kód se počítá z ceny po případné slevě a platí jen na zboží, u kterého je to uvedeno. Kódy se mezi sebou nesčítají.')
        + (U ? `\n<p class="v-akci">${esc(akce.nazev)} trvá od ${list(akce.od)} do ${list(akce.do)} včetně, nebo do vyprodání zásob daného výrobku.</p>` : '')],
      ['platba', 'Platba', p(
        `Platit můžete těmito způsoby: ${mVycet(platba.map(x => [x.id, `${esc(x.veta)}${priplatek(x, c => ` (příplatek ${c})`)}${odKdy(x)}`]), ', ')}. Které z nich jdou vybrat ke které dopravě, ukazuje stránka <a href="doprava-a-platba.html#platba">Doprava a platba</a>.`,
        ...(ma('prevod') ? [m('prevod', (U ? '' : 'Údaje k převodu dostanete e-mailem spolu s potvrzením objednávky. ') + 'U platby převodem je cena splatná do ' + (U ? '5 pracovních dnů' : '⟦splatnost⟧') + ' od potvrzení objednávky. Když peníze nepřijdou, můžeme od smlouvy odstoupit a zboží uvolnit. Předem vás na to upozorníme.')] : []),
        ...(spl ? [m('splatky', 'Splátky poskytuje splátková společnost na základě samostatné smlouvy, kterou uzavíráte přímo s ní. Když žádost zamítne, můžete zvolit jiný způsob platby, nebo objednávku bez následků zrušit.')] : []),
        ...(fak ? [m('faktura', `Platba na fakturu je určená podnikatelům s IČO. Faktura je splatná do ${fak.splatnost} dnů od vystavení.`)] : []),
        (U ? 'Daňový doklad' : '⟦dph?Daňový doklad|Doklad⟧') + ' posíláme elektronicky. Vlastníkem zboží se stáváte zaplacením celé ceny.')],
      ['dodani', 'Doprava a převzetí', p(
        `Doručujeme po České republice. ${m('box,kuryr', `Ceny doručení: ${mVycet([['box', `box nebo pobočka ${mc('box', box.cena)}`], ['kuryr', `kurýr ${mc('kuryr', kuryr.cena)}`]])}. `)}${m('prodejna', `Vyzvednutí na prodejně: ${mc('prodejna', prod.cena)}${sVykup(`, kvůli rekonstrukci možné až od ${OD}`, '')}. `)}Od ${limit} za zboží je zdarma každý způsob dopravy.`,
        'Obvyklé termíny jsou na stránce <a href="doprava-a-platba.html#terminy">Doprava a platba</a>. Zboží vám předáme nejpozději do 30 dnů od uzavření smlouvy. Kdybychom to nestihli ani v přiměřené lhůtě navíc, kterou nám dáte, můžete od smlouvy odstoupit.',
        'Nebezpečí poškození nebo ztráty přechází na spotřebitele až převzetím zboží od dopravce. Zjevně poškozenou zásilku nemusíte převzít. Poškození zjištěné později prosím nahlaste co nejdřív, vaše práva z vad tím nejsou dotčena.')],
      ['odstoupeni', 'Odstoupení od smlouvy do 14 dnů', p(
        'Spotřebitel může od smlouvy uzavřené přes web odstoupit bez udání důvodu do 14 dnů ode dne, kdy převzal zboží. U objednávky dodané po částech se počítá od převzetí poslední části. Stačí oznámení odeslat poslední den lhůty.',
        'Odstoupíte jakýmkoli jednoznačným prohlášením. Můžete použít <a href="vraceni.html#formular">vzorový formulář</a>. Zboží nám pošlete nebo předejte do 14 dnů od odstoupení, náklady na vrácení nesete vy.',
        'Do 14 dnů od odstoupení vám vrátíme všechny přijaté peníze včetně nákladů na dodání, a to ve výši nejlevnějšího způsobu, který jsme nabízeli. Použijeme stejný způsob platby, pokud se nedohodneme jinak. Peníze nemusíme vrátit dřív, než zboží dostaneme nebo než prokážete, že jste ho odeslali.',
        'Za snížení hodnoty zboží odpovídáte jen tehdy, když jste s ním zacházeli jinak, než je nutné k seznámení s jeho povahou, vlastnostmi a funkčností.',
        U && 'Od 1. ledna 2027 musí jít od smlouvy odstoupit také funkcí „Odstoupit od smlouvy“ přímo na webu (§ 1830a občanského zákoníku ve znění zákona č. 159/2026 Sb.). Po odeslání vám bez zbytečného odkladu přijde potvrzení s obsahem prohlášení, datem a časem. Ostrý obchod ji musí před tímto dnem doplnit. Ukázka ji nemá, protože v ní nevznikají smlouvy.',
        'Odstoupit nelze v případech podle § 1837 občanského zákoníku, například u zboží vyrobeného podle vašich požadavků.')],
      ['tricet', `Našich ${DNU} dní na vrácení`, p(
        `Lhůtu 14 dnů dobrovolně prodlužujeme na ${DNU} dní od převzetí. Od patnáctého do třicátého dne platí stejná pravidla jako v předchozím článku.`,
        `Stejně dlouho můžete vrátit i zboží koupené přímo na prodejně, když přinesete doklad. Na to zákonný nárok není, jde o náš závazek vůči spotřebitelům.`)],
      ['nase-odstoupeni', 'Kdy můžeme od smlouvy odstoupit my', p(
        'Jen když zboží po objednání nejde dodat, protože se přestalo vyrábět nebo ho dodavatel nedodal, a když jste ani po upozornění nezaplatili. Dáme vám vědět bez zbytečného odkladu a do 14 dnů vrátíme všechno, co jste zaplatili. Pokud to půjde, nabídneme náhradu, kterou ale nemusíte přijmout.',
        'Smlouva nevznikne u ceny, která je na první pohled chybná, například nový iPhone za 199 Kč. V takovém případě se ozveme a domluvíme se.')],
      ['vady', 'Práva z vadného plnění u nového zboží', p(
        'Odpovídáme za to, že zboží při převzetí nemá vady. Má tedy ujednané vlastnosti, hodí se k obvyklému účelu, odpovídá tomu, co lze u takového zboží rozumně čekat včetně životnosti, funkčnosti, kompatibility a bezpečnosti, a je dodané s příslušenstvím a návodem (§ 2161 občanského zákoníku). U telefonů a další elektroniky sem patří i aktualizace, které můžete rozumně očekávat.',
        'Vadu, která se projeví do 2 let od převzetí, nám můžete vytknout. Projeví-li se v průběhu prvního roku, má se za to, že ji zboží mělo už při převzetí, ledaže to povaha zboží nebo vady vylučuje.',
        'Můžete požadovat odstranění vady podle své volby novou věcí nebo opravou, ledaže je zvolený způsob nemožný nebo ve srovnání s druhým nepřiměřeně nákladný. Zboží k tomu převezmeme na vlastní náklady.',
        'Přiměřenou slevu nebo odstoupení od smlouvy můžete požadovat, když vadu odmítneme odstranit nebo ji neodstraníme řádně, když se projeví opakovaně, když jde o podstatné porušení smlouvy nebo když je zjevné, že vada nebude odstraněna v přiměřené době či bez značných obtíží. Pro nevýznamnou vadu odstoupit nelze; má se za to, že vada není nevýznamná.')
        + `\n${opravaPravidlo}`, 'Vady nového zboží'],
      ['pouzite', 'Zánovní a použité zboží', p(
        `U zánovních telefonů zkracujeme dobu, ve které můžete vadu vytknout, na ${ZANOVNI} od převzetí. Dovoluje to § 2168 občanského zákoníku. Na zkrácení upozorňujeme u výrobku i v souhrnu objednávky a je součástí smlouvy. Ostatní práva jsou stejná jako u nového zboží, včetně domněnky v prvním roce.`,
        'Vadou není opotřebení, které odpovídá stáří a popsanému stavu telefonu. Na konkrétní odchylku, například vyměněný díl, vás zvlášť upozorníme a necháme si ji od vás výslovně potvrdit.',
        'Náhradní kus stejného stavu nemusí být k dispozici. Pokud nepůjde vada opravit ani telefon vyměnit, máte právo na slevu nebo vrácení peněz.')],
      ['reklamace', 'Vyřízení reklamace', p(
        `Reklamovat můžete ${sVykup(`e-mailem nebo zasláním zboží, od ${OD} i na prodejně`, 'na prodejně, e-mailem nebo zasláním zboží')}. Vydáme vám písemné potvrzení o tom, kdy a co jste reklamovali, jakou vadu a jaký způsob vyřízení požadujete. Reklamaci včetně odstranění vady vyřídíme nejpozději do 30 dnů, pokud se nedohodneme na delší lhůtě. O vyřízení dostanete potvrzení, u zamítnutí s písemným odůvodněním.`,
        'Po marném uplynutí lhůty můžete od smlouvy odstoupit nebo požadovat přiměřenou slevu. Při oprávněné reklamaci máte právo na náhradu účelně vynaložených nákladů. Celý postup popisuje stránka <a href="reklamace.html">Reklamace a záruka</a>.')],
      ['firmy', 'Nákup na firmu', p(
        'Když při objednávce uvedete IČO, máme za to, že nakupujete jako podnikatel. Nepoužijí se pak ustanovení pro spotřebitele, hlavně články o odstoupení do 14 dnů, o našich 30 dnech, o dvouleté době pro vytknutí vad a o mimosoudním řešení sporů.',
        'Práva z vad se řídí § 2099 a následujícími občanského zákoníku. Vady oznamte bez zbytečného odkladu poté, co jste je mohli při včasné prohlídce zjistit.')],
      ['vykup', 'Výkup telefonů', p(
        `${sVykup(`Kvůli rekonstrukci kamenné prodejny telefony nevykupujeme, výkup spustíme znovu ${VYKUP.odSlovy}. `, '')}Cena na stránce <a href="vykup.html">Výkup</a> je nezávazný odhad a z ceny nákupu ji odečíst nejde. Konečnou nabídku dostanete po kontrole telefonu. Když ji odmítnete, telefon vám vrátíme. O výkupu uzavíráme samostatnou smlouvu, ve které jste prodávajícím vy.`)],
      ['spory', 'Mimosoudní řešení sporů a dohled', p(
        'Stížnost nám pošlete na e-mail uvedený v prvním článku, odpovíme do příštího pracovního dne. Když se nedohodneme, může spotřebitel podat návrh na mimosoudní řešení sporu u České obchodní inspekce. Musí to stihnout do 1 roku ode dne, kdy u nás svůj nárok uplatnil poprvé.')
        + coiAdr + p(
        'Evropská platforma pro řešení sporů on-line (ODR) ukončila provoz 20. července 2025. Při přeshraničním sporu pomáhá Evropské spotřebitelské centrum Česká republika. Žádným kodexem chování vůči zákazníkům se nad rámec těchto podmínek neřídíme.',
        'Na dodržování zákona o ochraně spotřebitele dohlíží Česká obchodní inspekce, na ochranu osobních údajů Úřad pro ochranu osobních údajů a na živnostenské podnikání příslušný živnostenský úřad.'), 'Spory a dohled'],
      ['elektroodpad', 'Staré telefony, baterie a elektroodpad', p(
        'Telefon, nabíječka, kabel ani baterie nepatří do směsného odpadu. Označuje to symbol přeškrtnuté popelnice. Lithiová baterie se může v popelářském voze vznítit.',
        `Při nákupu nového elektrozařízení od vás zdarma převezmeme staré podobného typu a použití, kus za kus. ${sVykup('Na předání se s námi domluvte při objednávce', 'Můžete ho přinést na prodejnu, nebo se při objednávce s dopravou domluvit na předání')} (zákon č. 542/2020 Sb., o výrobcích s ukončenou životností). Vybité přenosné baterie bereme na prodejně zdarma i bez nákupu${sVykup(`, znovu od ${OD}`, '')}.`,
        'Elektroodpad můžete bezplatně odevzdat také ve sběrném dvoře nebo na jiném místě zpětného odběru. Před odevzdáním telefon smažte a odhlaste z Apple účtu.'), 'Elektroodpad a baterie'],
      ['udaje', 'Osobní údaje', p('Jak pracujeme s údaji a co si web ukládá do prohlížeče, popisuje stránka <a href="osobni-udaje.html">Osobní údaje a cookies</a>.')],
      ['zaver', 'Závěrečná ustanovení', p(
        'Smlouva se řídí českým právem. Pokud bydlíte v jiném státě Unie, neztrácíte tím ochranu, kterou vám dávají jeho předpisy a od které se nelze smluvně odchýlit.',
        'Podmínky můžeme měnit, pro vaši objednávku ale vždy platí znění účinné v den jejího odeslání. Když se některé ustanovení ukáže jako neplatné, ostatní platí dál.',
        `Toto znění platí od ${U ? PLATNOST : '⟦platiod⟧'}.`)],
    ],
    dale: [['reklamace.html', 'reklamace a záruka'], ['vraceni.html', 'vrácení zboží'], ['doprava-a-platba.html', 'doprava a platba']],
  });

  /* ───────── osobní údaje ───────── */
  const udajeHtml = text({
    hlava: hlavaProsta('Osobní údaje a cookies', (U ? 'Košík a vaše volby zůstávají jen ve vašem prohlížeči.' : 'Košík zůstává ve vašem prohlížeči, dokud ho neodešlete jako objednávku.') + ' Server počítá návštěvy, ale bez cookies a tak, aby z toho nešlo poznat, kdo jste.'),
    sekce: [
      ['ulozeno', 'Co si ukládá prohlížeč', `<p>Návštěvníkům web neukládá cookies. Používá místní úložiště prohlížeče (localStorage a sessionStorage), aby košík a vaše volby přežily přechod na další stránku. Data zůstávají ve vašem zařízení, my je nevidíme.</p>
<table class="inf-tab"><thead><tr><th scope="col">Záznam</th><th scope="col">Co v něm je</th><th scope="col">Jak dlouho</th></tr></thead><tbody>
<tr><th scope="row"><code>ohryzek.kosik</code></th><td data-l="Co v něm je">označení variant a počty kusů</td><td data-l="Jak dlouho">dokud ho nesmažete</td></tr>
<tr><th scope="row"><code>ohryzek.oblibene</code></th><td data-l="Co v něm je">označení oblíbených výrobků</td><td data-l="Jak dlouho">dokud ho nesmažete</td></tr>
<tr><th scope="row"><code>ohryzek.srovnani</code></th><td data-l="Co v něm je">nejvýš čtyři telefony k porovnání</td><td data-l="Jak dlouho">dokud ho nesmažete</td></tr>
${[...(U ? [['kod', 'slevový kód použitý v košíku']] : []), ...(U ? [['pokladna', 'zvolená doprava a platba, počet splátek a volba nákupu na firmu']] : []), ['model', 'telefon vybraný u příslušenství na úvodní stránce'], ...(U ? [['ucet', 'jestli jste v ukázkovém účtu přihlášení a jestli jste zaškrtli novinky']] : [])].map(([k, t]) => `<tr><th scope="row"><code>ohryzek.${k}</code></th><td data-l="Co v něm je">${t}</td><td data-l="Jak dlouho">dokud ho nesmažete</td></tr>`).join('\n')}
${U ? `<tr><th scope="row"><code>ohryzek.akce</code></th><td data-l="Co v něm je">volba náhledu cen z horní lišty</td><td data-l="Jak dlouho">do zavření panelu</td></tr>` : '<tr><th scope="row"><code>ohryzek.rozepsana</code></th><td data-l="Co v něm je">co jste vyplnili v pokladně, aby se to neztratilo při návratu do košíku</td><td data-l="Jak dlouho">do odeslání objednávky nebo zavření panelu</td></tr>'}
</tbody></table>
<p>Souhlas k tomu nepotřebujeme. Podle § 89 odst. 3 zákona č. 127/2005 Sb., o elektronických komunikacích, se neptáme na uložení, které je nutné pro službu, o kterou jste si sami řekli. Košík je přesně ten případ. Proto tu nevyskakuje žádná lišta.</p>`, 'Co si ukládá prohlížeč'],
      ['navstevnost', 'Jak počítáme návštěvnost', '<p>U každé návštěvy si zapíšeme, která stránka se otevřela, čas, z jakého webu nebo přes jaký označený odkaz jste přišli a jestli šlo o telefon, tablet nebo počítač. Také jestli někdo něco přidal do košíku a kam v pokladně došel. Vidíme tak i průběh jedné návštěvy během dne, ale ne to, čí byla. Zajímá nás, co lidé hledají, ne kdo jsou.</p><p>Abychom jednoho člověka nepočítali víckrát, spočítáme z IP adresy a údajů o prohlížeči otisk s náhodným klíčem. Klíč platí jeden den a pak ho přepíšeme, takže návštěvy z různých dnů spojit nejde. Samotnou IP adresu neukládáme. Záznamy mažeme po 90 dnech a nikomu je nepředáváme.</p><p>Když máte v prohlížeči zapnuté Do Not Track nebo Global Privacy Control, nepočítáme vás vůbec. Přihlášení správce obchodu používá jednu nezbytnou cookie, návštěvníků se netýká.</p>'],
      ['smazat', 'Smazat uložená data', `<div class="inf-ulozeno" data-ulozeno><p data-ulozeno-stav>Uložená data smažete v nastavení prohlížeče, když vymažete data tohoto webu.</p><button type="button" class="tl tl-obrys" data-smazat hidden>Smazat vše z tohoto prohlížeče</button></div>`],
      ['nedela', U ? 'Co ukázka nedělá' : 'Co web nedělá', seznam([
        U ? 'Nechce po vás jméno, adresu, e-mail, heslo ani číslo karty. Pole v registraci a přihlášení jsou zamčená a vyplněná smyšleným zákazníkem, se kterým počítá i pokladna. Ta skončí dřív, než by něco odeslala.' : 'Nechce po vás heslo, číslo karty ani rodné číslo.',
        'Nemá reklamní kódy ani obsah načítaný z cizích serverů. Písma i obrázky jsou přímo na webu.',
        'Neodesílá hledané výrazy. Hledá se rovnou v prohlížeči.',
      ]) + '<p>Jednu věc ovlivnit nemůžeme: server, na kterém web běží, vidí jako každý jiný server IP adresu a čas požadavku a může si je po omezenou dobu ukládat do provozních záznamů. Řídí se to pravidly poskytovatele hostingu. Odkazy na úřady vedou na cizí weby s vlastními pravidly.</p>'],
      U ? ['ostry', 'Jak by to bylo v ostrém obchodě', `<p class="inf-vzor"><strong>Odtud dál jde o vzor.</strong> Popisuje zpracování, které by skutečný obchod potřeboval podle nařízení (EU) 2016/679 (GDPR). V ukázce neprobíhá a před použitím ho musí projít právník.</p>
<p>Správcem údajů by byla ${esc(z.firma)}, ${esc(adresa)}, ${esc(z.email)}. Pověřence pro ochranu osobních údajů bychom neměli, u obchodu téhle velikosti ho zákon nevyžaduje.</p>`, 'Vzor pro ostrý obchod'] : ['spravce', 'Kdo údaje spravuje', `<p>Správcem údajů je ${esc(z.firma)}, ${esc(adresa)}, IČO ${esc(z.ico)}. S dotazy pište na ${esc(z.email)}. Pověřence pro ochranu osobních údajů nemáme.</p>`],
      ['ucely', 'Účely a doby uložení', `<table class="inf-tab inf-tab-4"><thead><tr><th scope="col">K čemu</th><th scope="col">Jaké údaje</th><th scope="col">Proč smíme</th><th scope="col">Jak dlouho</th></tr></thead><tbody>
<tr><th scope="row">Vyřízení objednávky</th><td data-l="Jaké údaje">jméno, adresa, e-mail, telefon, obsah objednávky</td><td data-l="Proč smíme">plnění smlouvy</td><td data-l="Jak dlouho">do vyřízení, pak pro reklamace</td></tr>
<tr><th scope="row">Reklamace a vrácení</th><td data-l="Jaké údaje">údaje z objednávky, popis vady, číslo účtu pro vrácení peněz</td><td data-l="Proč smíme">zákonná povinnost</td><td data-l="Jak dlouho">4 roky od nákupu</td></tr>
<tr><th scope="row">Účetnictví a daně</th><td data-l="Jaké údaje">údaje na daňovém dokladu</td><td data-l="Proč smíme">zákonná povinnost</td><td data-l="Jak dlouho">10 let od konce roku, kdy se nákup uskutečnil</td></tr>
<tr><th scope="row">Obrana při sporu</th><td data-l="Jaké údaje">objednávka a komunikace</td><td data-l="Proč smíme">oprávněný zájem</td><td data-l="Jak dlouho">4 roky, při sporu do jeho konce</td></tr>
${U ? '<tr><th scope="row">Novinky e-mailem</th><td data-l="Jaké údaje">e-mail</td><td data-l="Proč smíme">souhlas, u zákazníků oprávněný zájem</td><td data-l="Jak dlouho">do odhlášení</td></tr>' : ''}
</tbody></table>
<p>${U ? 'Číslo platební karty by obchod vůbec neviděl, zadává se u platební brány. Automatické rozhodování ani profilování s právními důsledky by neprobíhalo.' : 'Objednávku ukládáme na serveru, kde web běží, a její shrnutí pošleme e-mailem vám i sobě. Aby nikdo neposílal objednávky ve velkém, uložíme si otisk vaší IP adresy s náhodným klíčem. Po hodině ho i s klíčem smažeme. Automaticky o vás nerozhodujeme a neděláme profilování s právními důsledky.'}</p>`],
      ['prijemci', U ? 'Kdo další by údaje viděl' : 'Kdo další údaje vidí', !U ? '<p>Jen ti, bez kterých objednávka nejde vyřídit: dopravce, banka, účetní, provozovatel hostingu a e-mailu, u reklamace servis. Jejich jména vám na požádání sdělíme.</p>' : '<p>Jen ti, bez kterých objednávka nejde vyřídit: dopravce, poskytovatel platební brány, banka, účetní, provozovatel hostingu a e-mailu, u reklamace servis. Se zpracovateli by měl obchod smlouvu a jejich jmenovitý seznam by patřil na tuto stránku. Kdyby některý z nich předával údaje mimo Evropský hospodářský prostor, muselo by tu stát kam a na jakém základě.</p>', 'Příjemci údajů'],
      ['prava', 'Vaše práva', `<p>${U ? 'V ostrém obchodě byste mohli' : 'Můžete'}:</p>${seznam([
        'zjistit, jaké údaje o vás obchod má, a dostat jejich kopii,',
        'nechat opravit chyby,',
        'žádat výmaz nebo omezení zpracování, pokud údaje nemusí uchovat zákon,',
        'dostat údaje ve strojově čitelném formátu a přenést je jinam,',
        'vznést námitku proti zpracování z oprávněného zájmu, u reklamy bez vysvětlování,',
        'kdykoli odvolat souhlas.',
      ])}<p>${U ? 'Na žádost má obchod odpovědět bez zbytečného odkladu, nejpozději do 1 měsíce. Ve složitých případech si může vzít další 2 měsíce, ale musí to včas oznámit a zdůvodnit.' : 'Na žádost odpovíme bez zbytečného odkladu, nejpozději do 1 měsíce. Ve složitých případech můžeme potřebovat další 2 měsíce, včas vám to ale oznámíme a zdůvodníme.'}</p>
<p>Stížnost přijímá ${ven('https://uoou.gov.cz/', 'Úřad pro ochranu osobních údajů')}, Pplk. Sochora 27, 170 00 Praha 7.</p>`],
      U && ['cookies', 'Cookies v ostrém obchodě', '<p>Dokud by si web ukládal jen košík a podobné nezbytnosti, stačilo by o tom napsat jako tady. Měření přes cookies nebo reklama by potřebovaly souhlas předem. Odmítnout by muselo jít stejně snadno jako přijmout a web by musel fungovat i bez souhlasu.</p>'],
    ].filter(Boolean),
    dale: [['obchodni-podminky.html', 'obchodní podmínky'], ['kontakt.html', 'kontakt']],
  });

  const s = (file, nazev, title, desc, html, js = ['informace']) => ({ file, title: `${title} | ${z.nazev}`, desc: nb(desc), html, css: ['informace'], js, crumbs: [[nazev]], body: 'str-informace' });
  return [
    s('doprava-a-platba.html', 'Doprava a platba', 'Doprava a platba', 'Kolik stojí doprava, od kolika je zdarma, kdy balík dorazí a čím můžete zaplatit.', dopravaHtml),
    s('vraceni.html', 'Vrácení zboží', `Vrácení zboží do ${DNU} dnů`, `Na vrácení máte ${DNU} dní od převzetí bez udání důvodu. Postup, vrácení peněz a vzorový formulář k vytištění.`, vraceniHtml),
    s('reklamace.html', 'Reklamace a záruka', 'Reklamace a záruka', `Nové zboží 2 roky, zánovní ${ZANOVNI}. Jak reklamovat, na co máte právo a co se mění od ledna 2027.`, reklamaceHtml),
    s('caste-dotazy.html', 'Časté dotazy', 'Časté dotazy', 'Odpovědi na otázky k telefonům, dopravě, platbě, vrácení a reklamacím v obchodě Ohryzek.', dotazyHtml),
    s('o-nas.html', 'O obchodu', 'O obchodu', U ? 'Ukázkový obchod s iPhony a příslušenstvím z Brna. Proč ohryzek, jak prodáváme a co je na webu skutečné.' : 'Obchod s iPhony a příslušenstvím. Proč ohryzek a jak prodáváme.', oNasHtml),
    s('kontakt.html', 'Prodejna a kontakt', 'Prodejna a kontakt', U ? `Smyšlená prodejna Ohryzek v Brně: adresa, otevírací doba ${z.hodiny} a jak se domluvit.` : 'Adresa prodejny Ohryzek, otevírací doba, telefon a e-mail.', kontaktHtml),
    s('obchodni-podminky.html', 'Obchodní podmínky', 'Obchodní podmínky', (U ? 'Vzorové obchodní podmínky ukázkového e-shopu' : 'Obchodní podmínky') + ': objednávka, ceny a slevy, doprava, odstoupení, vady, spory.', podminkyHtml),
    s('osobni-udaje.html', 'Osobní údaje a cookies', 'Osobní údaje a cookies', U ? 'Ukázka si pamatuje jen košík a vaše volby, a to v prohlížeči. K tomu vzor zásad pro skutečný obchod.' : 'Jaké údaje potřebujeme k objednávce, jak dlouho je máme a co si ukládá prohlížeč.', udajeHtml),
  ];
};
