import { karta, ikona, kc, prazdno } from '../lib/html.mjs';

export const pole = (id, popis, { typ = 'text', ac = 'off', povinne = true, napoveda = '', vzor = '', attr = '' } = {}) => `<div class="pole"><label for="${id}">${popis}${povinne ? '' : ' <small>nepovinné</small>'}</label><input id="${id}" name="${id}" type="${typ}" autocomplete="${ac}"${povinne ? ' required' : ''}${vzor ? ` data-vzor="${vzor}"` : ''}${napoveda ? ` aria-describedby="${id}-n"` : ''}${attr ? ` ${attr}` : ''}>${napoveda ? `<small class="napoveda" id="${id}-n">${napoveda}</small>` : ''}<p class="chyba" id="${id}-ch" hidden></p></div>`;

export default async ({ cesty, cfg }) => [
  { file: 'vyber.html', title: 'Vybrané cesty', desc: 'Cesty, které jste si vybrali, s termínem, pokojem a cenou.', css: ['karty', 'rezervace'], js: ['rezervace'], crumbs: [['Vybrané cesty']],
    html: `<div class="obal"><h1>Vybrané cesty</h1><div id="vyber" aria-live="polite"><p class="nacita">Načítám výběr</p></div>
<noscript>${prazdno('Výběr potřebuje JavaScript', 'Zapněte ho v prohlížeči, nebo nám zavolejte.')}</noscript></div>` },
  { file: 'rezervace.html', title: 'Rezervace', desc: 'Rezervace ve třech krocích: kontakt, cestující a platba.', css: ['rezervace'], js: ['rezervace'], crumbs: [['Vybrané cesty', 'vyber.html'], ['Rezervace']],
    html: `<div class="obal" id="rez"><h1>Rezervace</h1>
<ol class="kroky" id="kroky"><li><a href="#kontakt">Kontakt</a></li><li><a href="#cestujici">Cestující</a></li><li><a href="#platba">Platba</a></li></ol>
<div class="rez-telo"><form id="rez-form" novalidate>
<section data-krok-id="kontakt"><h2 tabindex="-1">Na koho bude smlouva</h2><div class="mrizka">${pole('jmeno', 'Jméno', { ac: 'given-name' })}${pole('prijmeni', 'Příjmení', { ac: 'family-name' })}${pole('email', 'E-mail', { typ: 'email', ac: 'email', vzor: 'email', napoveda: 'Přijde na něj smlouva a letenky.' })}${pole('telefon', 'Telefon', { typ: 'tel', ac: 'tel', vzor: 'telefon', napoveda: 'Voláme jen kvůli cestě.' })}${pole('ulice', 'Ulice a číslo', { ac: 'street-address' })}${pole('mesto', 'Město', { ac: 'address-level2' })}${pole('psc', 'PSČ', { ac: 'postal-code', vzor: 'psc', attr: 'inputmode="numeric"' })}</div>
<div class="rez-dal"><a class="odkaz" href="vyber.html">Zpět na výběr</a><button class="tl" type="button" data-dal="cestujici">Pokračovat na cestující</button></div></section>
<section data-krok-id="cestujici" hidden><h2 tabindex="-1">Kdo pojede</h2><p>Jména pište tak, jak jsou v pasu nebo občance. Čísla dokladů teď nepotřebujeme, řekneme si o ně až se smlouvou.</p><div id="osoby"></div>
<div class="pole"><label for="vzkaz">Vzkaz pro nás <small>nepovinné</small></label><textarea id="vzkaz" name="vzkaz" rows="4" maxlength="600" placeholder="Jídelní omezení, výročí, manželská postel…"></textarea></div>
<div class="rez-dal"><button class="odkaz" type="button" data-dal="kontakt">Zpět</button><button class="tl" type="button" data-dal="platba">Pokračovat na platbu</button></div></section>
<section data-krok-id="platba" hidden><h2 tabindex="-1">Jak zaplatíte</h2><fieldset class="platby"><legend class="skryte">Způsob platby</legend>${cfg.platby.map((p, i) => `<label class="platba"><input type="radio" name="platba" id="platba-${p.id}" value="${p.id}"${i === 1 ? ' checked' : ''}>${ikona(p.ikona)}<span><b>${p.nazev}</b><small>${p.popis}</small></span></label>`).join('')}</fieldset>
<div class="mrizka" id="firma" hidden>${pole('firma-nazev', 'Název firmy', { ac: 'organization' })}${pole('firma-ico', 'IČO', { vzor: 'ico', attr: 'inputmode="numeric" maxlength="8"' })}</div>
<label class="volba souhlas"><input type="checkbox" id="souhlas" required><span>Souhlasím se <a href="podminky.html">smluvními podmínkami</a> a znám <a href="platba-a-storno.html">storno poplatky</a>.</span></label><p class="chyba" id="souhlas-ch" hidden></p>
<div class="rez-dal"><button class="odkaz" type="button" data-dal="cestujici">Zpět</button><button class="tl" type="submit" id="odeslat">Dokončit ukázku</button></div><p class="drobne">Nic se neodešle ani nezaplatí. Údaje zůstanou jen v tomhle prohlížeči.</p></section>
</form><aside class="rez-souhrn" id="souhrn" aria-label="Souhrn rezervace"></aside></div></div>
<div class="obal" id="hotovo" hidden></div>` },
  { file: 'ucet.html', title: 'Moje cesty', desc: 'Přehled rezervací, plateb a dokladů k cestám.', css: ['rezervace'], js: ['rezervace'], crumbs: [['Moje cesty']],
    html: `<div class="obal"><h1>Moje cesty</h1><p class="podnadpis">Ukázka účtu. Zobrazuje jen rezervace, které jste si vyzkoušeli v tomhle prohlížeči.</p><div id="moje"><p class="nacita">Načítám cesty</p></div></div>` },
  { file: 'oblibene.html', title: 'Oblíbené', desc: 'Cesty, které jste si uložili srdíčkem.', css: ['karty', 'katalog'], js: [], crumbs: [['Oblíbené']],
    html: `<div class="obal"><h1>Oblíbené</h1><div class="karty tri" id="oblibene">${cesty.map(c => karta(c, { h: 'h2' }).replace('<article ', '<article hidden ')).join('')}</div><div id="oblibene-nic">${prazdno('Zatím tu nic není', 'Srdíčkem u cesty si ji sem uložíte. Zůstane tu, i když prohlížeč zavřete.', '<p><a class="tl" href="cesty.html">Prohlédnout cesty</a></p>')}</div></div>` },
];
