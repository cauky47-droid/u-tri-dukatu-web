// Košík a pokladna. Obsah košíku kreslí src/js/kosik.js, kroky pokladny src/js/pokladna.js.
import { esc, kc, tx, ikona, m, mc, popisZpusobu, sVykup } from '../lib/html.mjs';

import { zakaznik, firma } from '../data/zakaznik.mjs';
import { ukazka, vykup } from '../config.mjs';

const bezSkriptu = '<noscript><p class="obal kos-bezjs">Košík se skládá přímo v prohlížeči a potřebuje k tomu zapnutý JavaScript.</p></noscript>';

const kod = ukazka ? `<form class="kod" id="kod" novalidate>
<label for="kod-pole">Slevový kód</label>
<div class="kod-radek"><input id="kod-pole" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" aria-describedby="kod-stav kod-napoveda"><button class="tl tl-obrys" type="submit">Použít</button></div>
<p class="kod-stav" id="kod-stav" role="status"></p>
<p class="kod-napoveda" id="kod-napoveda">Tohle je ukázkový obchod, takže kód najdete rovnou tady: <button type="button" class="kod-vyplnit" data-kod="UKAZKA5">UKAZKA5</button> sníží cenu příslušenství o&nbsp;5&nbsp;%.</p>
</form>` : '';

const volba = (skupina, o, cena, dal = '') => m(o.id, `<li class="volba${o.ikona ? ' volba-ik' : ''}"><label><input type="radio" name="${skupina}" value="${o.id}">${o.ikona ? ikona(o.ikona) : ''}
<span class="volba-text"><strong>${esc(o.nazev)}</strong><span>${popisZpusobu(o)}</span><em data-proc hidden></em></span>
<span class="volba-cena" data-cena>${cena}</span></label>${dal}</li>`);

/** Výběr počtu splátek, rozbalí se pod zvolenou platbou. */
const splatky = o => `<div class="spl" id="spl" hidden><fieldset><legend>Počet splátek</legend><div class="spl-volby">${o.pocty.map(n => `<label><input type="radio" name="splatky" value="${n}"><span><b>${n}&nbsp;splátek</b><span data-spl="${n}"></span></span></label>`).join('').replace('3&nbsp;splátek', '3&nbsp;splátky')}</div></fieldset>
<p id="spl-text" aria-live="polite"></p></div>`;

const pole = (id, popis, dalsi = '', trida = '') => `<div class="pole${trida ? ' ' + trida : ''}"><label for="om-${id}">${popis}</label><input id="om-${id}" name="${id}" aria-describedby="ch-${id}" ${dalsi}><p class="chyba" id="ch-${id}"></p></div>`;
/** Ostrý obchod: pokladna na jedné stránce. Odešle ji objednat.php, ceny si přepočítá server. */
const objednavka = ({ doprava, platba }) => `${bezSkriptu}
<div class="kos pok" id="om" hidden><div class="obal kos-in"><div class="kos-hl"><h1>Objednávka</h1>
<form class="om" id="om-form" novalidate>
<fieldset class="volby" id="f-doprava" aria-describedby="ch-doprava"><legend>Jak vám to pošleme</legend><p class="chyba" id="ch-doprava" role="alert"></p>
<ul>${doprava.map(o => volba('doprava', o, o.cena ? kc(o.cena) : 'zdarma')).join('\n')}</ul></fieldset>
<fieldset class="volby" id="f-platba" aria-describedby="ch-platba"><legend>Jak zaplatíte</legend><p class="chyba" id="ch-platba" role="alert"></p>
<ul>${platba.map(o => volba('platba', o, o.cena ? '+&nbsp;' + kc(o.cena) : '')).join('\n')}</ul></fieldset>
<fieldset><legend>Kontakt</legend><div class="om-dva">
${pole('jmeno', 'Jméno a příjmení', 'autocomplete="name" maxlength="80" required', 'cela')}
${pole('email', 'E-mail', 'type="email" autocomplete="email" maxlength="120" required')}
${pole('telefon', 'Telefon', 'type="tel" autocomplete="tel" maxlength="30" required')}</div></fieldset>
<fieldset id="om-misto-p" hidden><legend>Kam to pošleme</legend>
${pole('misto', 'Výdejní místo, ⟦veze:box⟧', 'maxlength="160" autocomplete="off" placeholder="název a adresa místa"', 'cela')}
<p class="om-mapa">Místo si najděte <a href="⟦mapa:box⟧" target="_blank" rel="noopener">na mapě dopravce<span class="vh"> (nová záložka)</span></a> a opište sem jeho název s adresou.</p></fieldset>
<fieldset><legend id="om-adresa-h">Adresa</legend><div class="om-dva">
${pole('ulice', 'Ulice a číslo domu', 'autocomplete="street-address" maxlength="120" required', 'cela')}
${pole('mesto', 'Město', 'autocomplete="address-level2" maxlength="80" required')}
${pole('psc', 'PSČ', 'inputmode="numeric" autocomplete="postal-code" maxlength="10" required')}</div>
<label class="na-firmu"><input type="checkbox" id="om-naFirmu" name="naFirmu" aria-describedby="om-naFirmu-p"><span><strong>Nakupuju na firmu</strong><span id="om-naFirmu-p">Doklad vystavíme na IČO.</span></span></label>
<div class="om-dva" id="om-firma-p" hidden>${pole('firma', 'Název firmy', 'autocomplete="organization" maxlength="120"', 'cela')}
${pole('ico', 'IČO', 'inputmode="numeric" maxlength="12"')}
${pole('dic', 'DIČ, pokud ho máte', 'maxlength="14"')}</div></fieldset>
<div class="pole"><label for="om-poznamka">Poznámka, nepovinná</label><textarea id="om-poznamka" name="poznamka" rows="3" maxlength="500"></textarea></div>
<div class="vh" aria-hidden="true"><label for="om-web">Nevyplňujte</label><input id="om-web" name="web" tabindex="-1" autocomplete="off"></div>
</form></div>
<aside class="kos-panel plocha" aria-labelledby="om-h"><div class="kos-panel-in"><h2 id="om-h">Co objednáváte</h2><ul class="mini" id="om-zbozi"></ul><dl class="rozpis" id="om-rozpis"></dl><p class="celkem"><span>Celkem</span><strong id="om-celkem"></strong></p><p class="celkem-pozn" id="om-pozn"></p>
<p class="chyba om-chyba" id="om-chyba" role="alert"></p>
<button class="tl tl-lim kos-dal" id="om-poslat" form="om-form">Objednat s&nbsp;povinností platby</button>
<p class="om-souhlas">Platí <a href="obchodni-podminky.html" target="_blank" rel="noopener">obchodní podmínky<span class="vh"> (nová záložka)</span></a>. Jak pracujeme s&nbsp;údaji, píšeme v&nbsp;<a href="osobni-udaje.html" target="_blank" rel="noopener">osobních údajích<span class="vh"> (nová záložka)</span></a>.</p>
<p class="om-souhlas"><a href="kosik.html">Upravit košík</a></p></div></aside></div></div>
<div class="obal om-konec" id="om-nic" hidden><h1>Košík je prázdný</h1><p>Nejdřív si něco vyberte.</p><p><a class="tl" href="iphony.html">Vybrat iPhone</a></p></div>
<div class="obal om-konec" id="om-hotovo" hidden><h1 tabindex="-1">Objednávka dorazila</h1><dl><div><dt>Číslo objednávky</dt><dd id="om-cislo"></dd></div><div><dt>Celkem</dt><dd id="om-kolik"></dd></div></dl><p id="om-mail"></p><h2>Platba</h2><div id="om-platit"></div><p>Kdyby něco nesedělo, zavolejte na <a href="tel:⟦telefon⟧">⟦telefon⟧</a> nebo napište na <a href="mailto:⟦email⟧">⟦email⟧</a>.</p><p><a class="tl tl-obrys" href="index.html">Zpět do obchodu</a></p></div>`;

export default ({ produkty, cfg }) => {
  const { doprava, platba, skupinyPlateb, znacka, dopravaZdarmaOd, vraceniDnu } = cfg;
  const prisl = produkty.filter(p => p.kat === 'prislusenstvi'), mapa = klic => Object.fromEntries(prisl.filter(p => p[klic]).map(p => [p.slug, p[klic]]));
  const sedi = { sedi: mapa('sedi'), podle: mapa('sediPodle') };
  const jistoty = `<ul class="kos-jistoty"><li>Na vrácení máte ${vraceniDnu}&nbsp;dní.</li>${m('prodejna', `<li>${sVykup(`Vyzvednutí na prodejně spustíme ${vykup.odSlovy}, teď ji rekonstruujeme.`, `Na prodejně${ukazka ? ' v&nbsp;Brně' : ''} připravíme zboží do 2&nbsp;hodin.`)}</li>`)}<li><a href="doprava-a-platba.html">Všechno o&nbsp;dopravě a&nbsp;platbě</a></li></ul>`;
  const data = (id, x) => `<script type="application/json" id="${id}">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`;

  const kosik = `${bezSkriptu}
<div class="kos" id="kos" hidden>
<div class="obal kos-in">
<div class="kos-hl">
<h1>Košík</h1>
<ul class="kos-radky" id="kos-radky"></ul>
</div>
<aside class="kos-panel plocha" aria-labelledby="kos-panel-h"><div class="kos-panel-in">
<h2 id="kos-panel-h">Kolik to bude</h2>
<div class="kos-doprava" id="kos-doprava"></div>
<dl class="rozpis" id="kos-rozpis"></dl>
${kod}
<p class="celkem"><span>Celkem bez dopravy</span><strong id="kos-celkem"></strong></p>
<p class="celkem-pozn" id="kos-pozn"></p>
<a class="tl tl-lim kos-dal" href="pokladna.html">${ukazka ? 'Vybrat dopravu a platbu' : 'Pokračovat k objednávce'}</a>
<p class="kos-bezuctu">Objednáte ${ukazka ? 'i&nbsp;' : ''}bez registrace.</p>
${jistoty}
</div></aside>
<section class="kos-hodi" id="kos-hodi" aria-labelledby="kos-hodi-h" hidden><h2 id="kos-hodi-h"></h2><ul id="kos-hodi-ul"></ul></section>
</div>
</div>
<div class="kos-prazdny" id="kos-prazdny" hidden>
<div class="kos-prazdny-text plocha"><div>
<div data-misto-h1></div>
<p>Telefony máme v&nbsp;jednom regálu, kryty a&nbsp;nabíječky hned vedle.</p>
<p class="kos-neuklada" id="kos-neuklada" hidden></p>
<ul class="kos-vraceni" id="kos-vraceni"></ul>
<p class="kos-tl"><a class="tl tl-lim" href="iphony.html">Vybrat iPhone</a><a class="tl tl-obrys" href="prislusenstvi.html">Příslušenství</a></p>
</div></div>
<div class="kos-prazdny-foto"><img src="assets/img/iphone-17-salvejova-800.webp" width="645" height="800" alt=""></div>
</div>
<p class="vh" id="kos-hlas" role="status"></p>
${data('kosik-sedi', sedi)}`;

  const pokladna = `${bezSkriptu}
<div class="kos pok" id="pok" hidden>
<div class="obal kos-in">
<div class="kos-hl">
<h1 id="pok-h1">Pokladna</h1>
<nav aria-label="Kroky objednávky"><ol class="kroky" id="kroky"><li><a href="#doprava">Doprava a platba</a></li><li><a href="#udaje">Údaje</a></li><li><a href="#souhrn">Rekapitulace</a></li></ol></nav>

<section data-krok="doprava" hidden>
<h2 tabindex="-1">Doprava a platba</h2>
<fieldset class="volby" id="f-doprava" aria-describedby="ch-doprava"><legend>Jak vám to pošleme</legend>
<p class="chyba" id="ch-doprava" role="alert"></p>
<ul>${doprava.map(o => volba('doprava', o, o.cena ? kc(o.cena) : 'zdarma')).join('\n')}</ul></fieldset>
<p class="poznamka" id="pok-zdarma">Od ${mc('limit', dopravaZdarmaOd)} za zboží neplatíte za dopravu nic.</p>
<fieldset class="volby" id="f-platba" aria-describedby="ch-platba"><legend>Jak zaplatíte</legend>
<p class="chyba" id="ch-platba" role="alert"></p>
${Object.entries(skupinyPlateb).map(([id, t]) => [id, t, platba.filter(o => o.skupina === id)]).filter(x => x[2].length).map(([id, t, a]) => m(a.map(o => o.id).join(','), `<h3 class="sk-h" id="sk-${id}">${t}</h3><ul aria-labelledby="sk-${id}">${a.map(o => volba('platba', o, o.cena ? '+&nbsp;' + kc(o.cena) : '', o.id === 'splatky' ? splatky(o) : '')).join('\n')}</ul>`)).join('\n')}</fieldset>
<p><a class="odkaz" href="kosik.html">Zpět do košíku</a></p>
</section>

<section data-krok="udaje" hidden>
<h2 tabindex="-1">Údaje</h2>
<div class="pok-ucet"><p data-bez-uctu><strong>Nakupujete bez účtu.</strong> Registrace není potřeba, objednávka se dokončí i tak.</p><a class="odkaz" data-bez-uctu href="ucet.html#pokladna">Přihlásit se nebo založit účet</a><p data-ucet hidden><strong>Přihlášený zákazník.</strong> Adresu jsme doplnili z&nbsp;účtu a&nbsp;objednávka se do něj uloží.</p><a class="odkaz" data-ucet hidden href="ucet.html">Můj účet</a></div>
<p class="pok-uvod" data-bez-uctu>Sem byste psali jméno a adresu. Ukázka osobní údaje nesbírá, proto za vás nakupuje Jan Ukázka. Neexistuje a&nbsp;nikam ho neposíláme. Vyplňovat nemusíte nic.</p>
<label class="na-firmu"><input type="checkbox" id="na-firmu" aria-describedby="na-firmu-p"><span><strong>Nakupuju na firmu</strong><span id="na-firmu-p">Doklad vystavíme na IČO.</span></span></label>
<div class="zakaznik">
<div><h3>Kdo nakupuje</h3><dl><dt>Jméno</dt><dd>${zakaznik.jmeno}</dd><dt>E-mail</dt><dd>${zakaznik.email}</dd></dl></div>
<div><h3>Fakturační adresa</h3><p><span data-bez-firmy>${zakaznik.jmeno}</span><span data-firma hidden>${firma.nazev}<br>IČO ${firma.ico}<br>DIČ ${firma.dic}</span><br>${zakaznik.ulice}<br>${zakaznik.psc.replace(' ', '&nbsp;')} ${zakaznik.mesto}</p></div>
<div><h3 id="pok-kam-h"></h3><p id="pok-kam"></p></div>
</div>
<p><a class="odkaz" href="#doprava">Zpět k dopravě a platbě</a></p>
</section>

<section data-krok="souhrn" hidden>
<h2 tabindex="-1">Rekapitulace</h2>
<ul class="rek" id="rek"></ul>
<p><a class="odkaz" href="kosik.html">Upravit košík</a></p>
<div class="rek-volby">
<div><h3>Doprava</h3><p id="rek-doprava"></p><a class="odkaz" href="#doprava" aria-label="Změnit dopravu">Změnit</a></div>
<div><h3>Platba</h3><p id="rek-platba"></p><a class="odkaz" href="#doprava" aria-label="Změnit platbu">Změnit</a></div>
<div><h3>Zákazník</h3><p>${zakaznik.jmeno}<br><span data-firma hidden>${firma.nazev}, IČO ${firma.ico}<br></span>${zakaznik.email}<br>${zakaznik.ulice}, ${zakaznik.psc.replace(' ', '&nbsp;')}&nbsp;${zakaznik.mesto}</p><a class="odkaz" href="#udaje" aria-label="Zobrazit údaje zákazníka">Zobrazit údaje</a></div>
</div>
</section>
</div>
<aside class="kos-panel plocha" aria-labelledby="pok-panel-h"><div class="kos-panel-in">
<h2 id="pok-panel-h">Vaše objednávka</h2>
<ul class="mini" id="pok-mini"></ul>
<dl class="rozpis" id="pok-rozpis"></dl>
<p class="celkem"><span id="pok-celkem-t">Celkem</span><strong id="pok-celkem"></strong></p>
<p class="celkem-pozn" id="pok-pozn"></p>
<div class="souhlas" id="pok-souhlas" hidden><label><input type="checkbox" id="souhlas" aria-describedby="ch-souhlas"><span>Souhlasím s&nbsp;<a href="obchodni-podminky.html" target="_blank" rel="noopener">obchodními podmínkami<span class="vh"> (nová záložka)</span></a></span></label><p class="chyba" id="ch-souhlas" role="alert"></p></div>
<button type="button" class="tl tl-lim kos-dal" id="pok-dal"></button>
<p class="pok-demo" id="pok-demo" hidden>Zkusit to můžete bez obav. Tlačítko nic neodešle a&nbsp;nic neplatíte.</p>
${jistoty}
</div></aside>
</div>
</div>

<div class="kos-prazdny" id="pok-prazdna" hidden>
<div class="kos-prazdny-text plocha"><div>
<div data-misto-h1></div>
<p>V&nbsp;košíku nic není, takže tu zatím není co platit. Vyberte si a&nbsp;pak se sem vraťte.</p>
<p class="kos-tl"><a class="tl tl-lim" href="iphony.html">Vybrat iPhone</a><a class="tl tl-obrys" href="kosik.html">Zpět do košíku</a></p>
</div></div>
<div class="kos-prazdny-foto"><img src="assets/img/iphone-air-modra-800.webp" width="645" height="800" alt=""></div>
</div>

<div class="kos-prazdny konec" id="pok-konec" hidden>
<div class="kos-prazdny-text plocha"><div>
<div data-misto-h1></div>
<p class="konec-perex">Došli jste až na konec pokladny. Nic se neodeslalo, objednávka nevznikla a&nbsp;nic neplatíte.</p>
<h2>Co by teď udělal skutečný obchod</h2>
<ul class="konec-dal" id="konec-dal"></ul>
<p class="konec-ucet" id="konec-ucet"><a href="ucet.html">Založit si účet</a> jde i po nákupu, objednávku by k&nbsp;němu obchod přiřadil podle e-mailu.</p>
<p class="kos-tl"><a class="tl tl-lim" href="index.html">Zpět do obchodu</a><button type="button" class="tl tl-obrys" id="konec-vyprazdnit">Vyprázdnit košík</button></p>
<p class="konec-stav" id="konec-stav" role="status"></p>
</div></div>
<div class="kos-prazdny-foto"><img id="konec-foto" src="assets/img/iphone-17-pro-oranzova-800.webp" width="659" height="800" alt=""></div>
</div>
<p class="vh" id="kos-hlas" role="status"></p>
${data('pok-data', { zakaznik, prodejna: { nazev: 'Prodejna ' + znacka.nazev, ulice: znacka.ulice, psc: znacka.psc, mesto: znacka.mesto, hodiny: znacka.hodiny } })}`;

  return [
    { file: 'kosik.html', title: 'Košík | Ohryzek', desc: 'Obsah košíku v obchodě Ohryzek: počty kusů a cena celkem.', html: kosik, css: ['kosik'], js: ['kosik'], body: 's-kosik' },
    ukazka ? { file: 'pokladna.html', title: 'Pokladna | Ohryzek', desc: 'Pokladna ukázkového obchodu Ohryzek: doprava, platba a rekapitulace. Objednávka se neodesílá.', html: pokladna, css: ['kosik'], js: ['kosik', 'pokladna'], body: 's-kosik s-pokladna' }
      : { file: 'pokladna.html', title: 'Objednávka | Ohryzek', desc: 'Vyberte dopravu a platbu, vyplňte adresu a objednejte.', html: objednavka(cfg), css: ['kosik'], js: ['kosik', 'objednavka'], body: 's-kosik s-pokladna' },
  ];
};
