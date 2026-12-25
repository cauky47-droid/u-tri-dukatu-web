// Můj účet: přihlášení, registrace a přehled. Účet je jen značka v prohlížeči, nic se neposílá.
import { esc, kc, tx, obr, ikona } from '../lib/html.mjs';
import { zakaznik as z, firma, objednavky, krokyObjednavky } from '../data/zakaznik.mjs';
const N = '&nbsp;';
const pole = (id, popis, hodnota, extra = '') => `<div class="pole"><label for="${id}">${popis}</label><input id="${id}" type="text" value="${esc(hodnota)}" readonly autocomplete="off"${extra}></div>`;

export default ({ produkty, cfg }) => {
  if (!cfg.ukazka) return [{ file: 'ucet.html', title: `Nákup bez účtu | ${cfg.znacka.nazev}`, desc: 'U nás se neregistrujete, objednáte rovnou.', html: `<section class="stav-str plocha"><div class="obal"><h1>Účet nepotřebujete</h1><p>Objednáte bez registrace. Na stav objednávky se zeptejte e-mailem nebo telefonem.</p><ul><li><a href="iphony.html">Vybrat iPhone${ikona('sipka')}</a></li><li><a href="kontakt.html">Kontakt${ikona('sipka')}</a></li></ul></div></section>`, css: ['stavy'], body: 's-stav' }];
  const obj = objednavky.map(o => {
    const radky = o.zbozi.map(([slug, o1, ks]) => { const p = produkty.find(x => x.slug === slug), v = p && p.varianty.find(x => x.o1 === o1); return v && { p, v, ks }; }).filter(Boolean);
    return { ...o, radky, celkem: radky.reduce((a, r) => a + r.v.cena * r.ks, 0) };
  }).filter(o => o.radky.length);
  const popisV = (p, v) => [v.o1 === 'Standard' ? '' : (/model/i.test(p.l1) ? 'pro ' : '') + v.o1, v.o2.toLowerCase()].filter(Boolean).join(', ');

  const objednavka = o => `<li class="obj"><details${o.stav < krokyObjednavky.length ? ' open' : ''}><summary><span class="obj-c"><strong>${esc(o.cislo)}</strong><time data-pred="${o.predDny}"></time></span><span class="obj-s${o.stav < krokyObjednavky.length ? ' bezi' : ''}">${krokyObjednavky[o.stav - 1]}</span><b>${kc(o.celkem)}</b></summary>
<div class="obj-in"><ol class="obj-kroky" aria-label="Stav objednávky">${krokyObjednavky.map((k, i) => `<li${i < o.stav ? ' class="je"' : ''}${i === o.stav - 1 ? ' aria-current="step"' : ''}>${k}${i < o.stav ? '<span class="vh">, hotovo</span>' : ''}</li>`).join('')}</ol>
<ul class="obj-zbozi">${o.radky.map(r => `<li><img src="${obr(r.v.img)}" width="64" height="64" alt="" loading="lazy"><div><a href="${r.p.url}">${tx(r.p.nazev)}</a><span>${tx(popisV(r.p, r.v))}${r.ks > 1 ? `, ${r.ks}${N}ks` : ''}</span></div><b>${kc(r.v.cena * r.ks)}</b></li>`).join('')}</ul>
<p class="obj-jak">${esc(o.doprava)}. Platba: ${esc(o.platba)}.</p>
<div class="obj-tl"><button type="button" class="tl" data-znovu="${esc(JSON.stringify(o.radky.map(r => [r.v.id, r.ks])))}">Koupit znovu</button><a class="odkaz" href="vraceni.html">Vrátit zboží</a><a class="odkaz" href="reklamace.html">Reklamovat</a></div></div></details></li>`;

  const vstup = `<div id="uc-vstup" class="uc-vstup">
<div class="uc-prihl"><div class="uc-prihl-in">
<h1 data-h1>Přihlášení</h1>
<form id="f-prihlaseni" novalidate>
${pole('p-email', 'E-mail', z.email)}
${pole('p-heslo', 'Heslo', 'v ukázce se nezadává')}
<button class="tl" type="submit">Přihlásit se</button>
</form>
<p class="uc-pozn">Pole jsou schválně zamčená a${N}vyplněná smyšleným zákazníkem. Ukázka od vás nechce e-mail ani heslo.</p>
<div class="uc-bez"><h2>Účet k${N}nákupu nepotřebujete</h2><p>Zboží dejte do košíku a${N}objednejte rovnou. Registrace vás v${N}pokladně nikdy nezastaví.</p><a class="odkaz" href="iphony.html" data-bez>Nakoupit bez účtu${ikona('sipka')}</a></div>
</div></div>
<div class="uc-reg plocha" id="uc-reg"><div class="uc-reg-in">
<h2>Registrace</h2>
<p>Objednávky, doklady a${N}reklamace budete mít na jednom místě a${N}adresu příště nepíšete.</p>
<form id="f-registrace" novalidate>
${pole('r-jmeno', 'Jméno a příjmení', z.jmeno)}
${pole('r-email', 'E-mail', z.email)}
${pole('r-heslo', 'Heslo', 'v ukázce se nezadává')}
<label class="uc-ch"><input type="checkbox" id="r-podminky" aria-describedby="ch-podminky"><span>Souhlasím s${N}<a href="obchodni-podminky.html">obchodními podmínkami</a></span></label>
<p class="chyba" id="ch-podminky" role="alert"></p>
<label class="uc-ch"><input type="checkbox" id="r-novinky"><span>Chci dostávat novinky a${N}slevy. Nepovinné.</span></label>
<button class="tl tl-lim" type="submit">Založit účet</button>
</form>
<p class="uc-pozn">Jak s${N}údaji nakládáme, popisuje stránka <a href="osobni-udaje.html">Osobní údaje a${N}cookies</a>.</p>
</div></div>
</div>`;

  const ucet = `<div id="uc-ucet" class="obal uc" hidden>
<header class="uc-hl"><div><h1 tabindex="-1" data-h1>Můj účet</h1><p id="uc-uvitani"></p></div><button type="button" class="tl tl-obrys" id="uc-odhlasit">Odhlásit se</button></header>
<div class="uc-in">
<section aria-labelledby="uc-obj-h"><h2 id="uc-obj-h">Objednávky</h2>
<ul class="uc-obj" id="uc-obj">${obj.map(objednavka).join('\n')}</ul>
<p class="uc-pozn" id="uc-obj-p">Objednávky jsou vymyšlené, ať je vidět, jak účet vypadá v${N}provozu.</p>
<div class="prazdno" id="uc-prazdno" hidden><h3>Zatím žádná objednávka</h3><p>Účet je nový. Až něco koupíte, uvidíte tu stav zásilky i${N}doklad.</p><a class="tl" href="iphony.html">Vybrat iPhone</a></div></section>
<aside class="uc-bok" aria-label="Údaje a uložené věci">
<section><h2>Údaje</h2><dl><div><dt>Jméno</dt><dd>${esc(z.jmeno)}</dd></div><div><dt>E-mail</dt><dd>${esc(z.email)}</dd></div><div><dt>Doručovací adresa</dt><dd>${esc(z.ulice)}<br>${esc(z.psc).replace(' ', N)} ${esc(z.mesto)}</dd></div><div><dt>Firma</dt><dd>${esc(firma.nazev)}<br>IČO ${esc(firma.ico)}</dd></div></dl></section>
<section><h2>Rozdělané</h2><ul class="uc-odkazy"><li><a href="kosik.html">Košík<b data-uc="kosik"></b></a></li><li><a href="oblibene.html">Oblíbené<b data-uc="oblibene"></b></a></li><li><a href="porovnani.html">Porovnání<b data-uc="srovnani"></b></a></li><li><a href="vykup.html">Výkup telefonu<b data-uc="vykup"></b></a></li></ul></section>
<section><h2>Nastavení</h2><label class="uc-ch"><input type="checkbox" id="uc-novinky"><span>Posílat novinky a${N}slevy</span></label></section>
</aside></div></div>
<p class="vh" id="uc-hlas" role="status"></p>`;

  return [{ file: 'ucet.html', title: `Můj účet | ${cfg.znacka.nazev}`, desc: 'Přihlášení, registrace a přehled objednávek v ukázkovém obchodě Ohryzek. Nakoupit jde i bez účtu.', html: `<noscript><p class="obal">Účet v ukázce potřebuje zapnutý JavaScript.</p></noscript>${vstup}\n${ucet}`, css: ['ucet'], js: ['ucet'], body: 's-ucet' }];
};
