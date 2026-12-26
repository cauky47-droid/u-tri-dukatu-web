import { ikona, foto } from '../lib/html.mjs';
import { mesice, podle } from '../data/katalog.mjs';
import { pole } from './rezervace.mjs';

export default async ({ cesty, cfg }) => {
  const z = cfg.znacka, oblasti = [...new Set(cesty.map(c => c.oblast))].sort((a, b) => a.localeCompare(b, 'cs'));
  const hotovo = t => `<div class="form-hotovo" hidden tabindex="-1"><h2>Takhle by formulář skončil</h2><p>${t} Tohle je ale ukázka, takže se nic neodeslalo a nikdo se vám neozve.</p><p class="tlacitka"><button type="button" class="tl tl-obrys" data-znovu>Vyplnit znovu</button><a class="tl" href="cesty.html">Prohlédnout cesty</a></p></div>`;
  return [
    { file: 'na-miru.html', title: 'Cesta na míru', desc: 'Popište, kam a kdy byste chtěli, a poskládáme trasu podle vás.', nav: 'na-miru.html', css: ['formular'], js: ['formular'], crumbs: [['Na míru']],
      html: `<div class="obal formular-str"><div><h1>Cesta na míru</h1><p class="podnadpis">Vyplňte, co víte. Stačí měsíc a přibližný rozpočet, zbytek probereme po telefonu.</p>
<form id="na-miru" class="formular" novalidate>
<fieldset><legend>Kam vás to táhne</legend><div class="volby-rada">${[...oblasti, 'Ještě nevím'].map((o, i) => `<label><input type="checkbox" id="nm-o${i}" name="oblast" value="${o}"><span>${o}</span></label>`).join('')}</div></fieldset>
<div class="mrizka"><div class="pole"><label for="nm-cesta">Podobná cesta z nabídky <small>nepovinné</small></label><select id="nm-cesta" name="cesta"><option value="">Žádná</option>${cesty.map(c => `<option value="${c.slug}">${c.nazev}</option>`).join('')}</select></div>
<div class="pole"><label for="nm-mesic">Kdy</label><select id="nm-mesic" name="mesic" required><option value="">Vyberte měsíc</option><option>Je mi to jedno</option>${mesice.map(m => `<option>${m[0].toUpperCase() + m.slice(1)}</option>`).join('')}</select><p class="chyba" id="nm-mesic-ch" hidden></p></div>
<div class="pole"><label for="nm-osob">Kolik vás pojede</label><input id="nm-osob" name="osob" type="number" inputmode="numeric" min="1" max="30" value="2" required><p class="chyba" id="nm-osob-ch" hidden></p></div>
<div class="pole"><label for="nm-rozpocet">Rozpočet na osobu</label><select id="nm-rozpocet" name="rozpocet"><option>Ještě nevím</option><option>Do 100 000 Kč</option><option>100 000 až 200 000 Kč</option><option>200 000 až 350 000 Kč</option><option>Víc než 350 000 Kč</option></select></div></div>
<div class="pole"><label for="nm-popis">Co má na té cestě být</label><textarea id="nm-popis" name="popis" rows="5" maxlength="1500" required aria-describedby="nm-popis-n"></textarea><small class="napoveda" id="nm-popis-n">Třeba: dva týdny, první polovina zvířata, druhá moře, žádné skupiny. <span data-znaku></span></small><p class="chyba" id="nm-popis-ch" hidden></p></div>
<div class="mrizka">${pole('nm-jmeno', 'Jméno a příjmení', { ac: 'name' })}${pole('nm-email', 'E-mail', { typ: 'email', ac: 'email', vzor: 'email' })}${pole('nm-telefon', 'Telefon', { typ: 'tel', ac: 'tel', povinne: false, vzor: 'telefon' })}</div>
<button class="tl" type="submit">Poslat poptávku</button><p class="drobne">Ukázkový formulář, nic neodesílá.</p></form>
${hotovo('Do dvou pracovních dnů by přišel první návrh trasy s cenou.')}</div>
<aside><figure>${foto('rwanda-gorily-4', { sizes: '(min-width:900px) 420px, 100vw' })}<figcaption>Ostrovy na jezeře Kivu ve Rwandě</figcaption></figure><h2>Jak to probíhá</h2><ol class="postup"><li><b>Zavoláme si</b>Asi půl hodiny, ať víme, co máte a nemáte rádi.</li><li><b>Dostanete návrh</b>Trasa po dnech, hotely, lety a cena. První dvě úpravy jsou zdarma.</li><li><b>Držíme místa</b>Letenky a pokoje blokujeme 48 hodin, pak podepíšete smlouvu.</li></ol></aside></div>` },
    { file: 'kontakt.html', title: 'Kontakt', desc: 'Telefon, e-mail, adresa kanceláře a formulář.', nav: 'kontakt.html', css: ['formular'], js: ['formular'], crumbs: [['Kontakt']],
      html: `<div class="obal formular-str"><div><h1>Kontakt</h1><dl class="fakta-radky"><div><dt>Telefon</dt><dd>${z.telefon}<br><small>${z.hodiny}</small></dd></div><div><dt>E-mail</dt><dd>${z.email}</dd></div><div><dt>Kancelář</dt><dd>${z.ulice}, ${z.psc} ${z.mesto}<br><small>Schůzku si domluvte předem, ať na vás máme čas.</small></dd></div><div><dt>Na cestě</dt><dd>Číslo nouzové linky dostanete s letenkami.</dd></div><div><dt>Firma</dt><dd>${z.firma}, IČO ${z.ico}<br><small>Smyšlené údaje, firma neexistuje.</small></dd></div></dl></div>
<div><h2>Napište nám</h2><form id="kontakt" class="formular" novalidate><div class="mrizka">${pole('k-jmeno', 'Jméno', { ac: 'name' })}${pole('k-email', 'E-mail', { typ: 'email', ac: 'email', vzor: 'email' })}</div><div class="pole"><label for="k-text">Zpráva</label><textarea id="k-text" name="text" rows="6" maxlength="1500" required></textarea><p class="chyba" id="k-text-ch" hidden></p></div><button class="tl" type="submit">Odeslat zprávu</button><p class="drobne">Ukázkový formulář, nic neodesílá.</p></form>${hotovo('Odpověď by přišla do druhého pracovního dne.')}</div></div>` },
  ];
};
