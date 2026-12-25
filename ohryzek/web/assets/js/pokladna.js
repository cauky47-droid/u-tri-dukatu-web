/* Pokladna: tři kroky v #hash, za nimi závěrečná obrazovka. Nic se nikam neposílá. */
(function () {
  'use strict';
  var O = window.Ohryzek, K = window.OhryzekKosik, esc = O.esc, kc = O.kc;
  var $ = function (s, e) { return (e || document).querySelector(s); }, $$ = function (s, e) { return [].slice.call((e || document).querySelectorAll(s)); };
  var box = $('#pok'), prazdna = $('#pok-prazdna'), konec = $('#pok-konec'), h1 = $('#pok-h1'), h1Doma = h1.parentNode, hlas = $('#kos-hlas'), dal = $('#pok-dal'), souhlas = $('#souhlas');
  var D = JSON.parse($('#pok-data').textContent), DOP = O.obchod.doprava, PLA = O.obchod.platba;
  var KROKY = ['doprava', 'udaje', 'souhrn'], NAZVY = { doprava: 'Doprava a platba', udaje: 'Údaje', souhrn: 'Rekapitulace', konec: 'Konec ukázky' };
  var TL = { doprava: 'Pokračovat k údajům', udaje: 'Pokračovat k rekapitulaci', souhrn: 'Objednat s povinností platby' };
  var krok = null, hotovo = false;

  function najdi(a, id) { return a.find(function (x) { return x.id === id; }) || null; }
  /* proč platba nejde vybrat, prázdný text = jde. castka = kolik se platí bez příplatku za platbu */
  function proc(p, d, castka) {
    if (p.jen && d && p.jen.indexOf(d.id) < 0) return 'Jde jen k dopravě: ' + p.jen.map(function (x) { var o = najdi(DOP, x); return o ? o.nazev.toLowerCase().replace('brně', 'Brně') : ''; }).filter(Boolean).join(', ') + '.';
    if (p.od && castka < p.od) return 'Jde až od ' + kc(p.od) + '.';
    if (p.do && castka > p.do) return 'Jde jen do ' + kc(p.do) + '.';
    return '';
  }
  function kPlatbe(d) { return K.spocitej(d, null).celkem; }
  function uloz(zmena) { var v = O.cti('pokladna', null) || {}, n = { doprava: v.doprava || null, platba: v.platba || null, splatky: v.splatky || null, firma: v.firma === true }; for (var k in zmena) n[k] = zmena[k]; O.pis('pokladna', n); }
  function vyber() {
    var v = O.cti('pokladna', null) || {}, d = najdi(DOP, v.doprava), p = najdi(PLA, v.platba);
    if (p && proc(p, d, kPlatbe(d))) p = null;
    var po = p && p.pocty; return { d: d, p: p, n: po ? (po.indexOf(v.splatky) > -1 ? v.splatky : Math.max.apply(0, po)) : 0, firma: v.firma === true || !!(p && p.firma) };
  }
  function zHashe() { var h = location.hash.slice(1); return KROKY.indexOf(h) > -1 || h === 'konec' ? h : null; }
  function jdi(k) { if (location.hash === '#' + k) prepni(true); else location.hash = k; }
  function zobraz(ktery) {
    box.hidden = ktery !== box; prazdna.hidden = ktery !== prazdna; konec.hidden = ktery !== konec;
    h1.textContent = ktery === box ? 'Pokladna' : ktery === konec ? 'Tady ukázka končí' : 'Pokladna čeká na zboží';
    if (ktery === box) h1Doma.insertBefore(h1, h1Doma.firstChild); else $('[data-misto-h1]', ktery).appendChild(h1);
  }

  /* Který krok smí být vidět. Nedokončené kroky se přeskočit nedají ani ručně psanou adresou. */
  function prepni(fokus) {
    var chci = zHashe() || krok || 'doprava', v = vyber(), smi = chci;
    if (chci === 'konec' && !hotovo) smi = 'souhrn';
    if (smi !== 'konec' && !O.kosik.pocet()) { krok = null; hotovo = false; zobraz(prazdna); document.title = 'Pokladna | Ohryzek'; return; }
    if ((smi === 'udaje' || smi === 'souhrn') && !(v.d && v.p)) smi = 'doprava';
    if (smi !== chci) { location.replace('#' + smi); return; }
    if (smi !== 'konec') hotovo = false; /* další nákup musí projít všemi kroky znovu */
    var zmena = krok !== smi; krok = smi;
    zobraz(krok === 'konec' ? konec : box); document.title = NAZVY[krok] + ' | Pokladna Ohryzek';
    if (krok === 'konec') vykresliKonec(); else vykresli();
    if (fokus && zmena) { window.scrollTo(0, 0); var c = krok === 'konec' ? h1 : $('[data-krok="' + krok + '"] h2'); c.tabIndex = -1; c.focus({ preventScroll: true }); }
  }

  function vykresli() {
    var v = vyber(), s = K.spocitej(v.d, v.p), i = KROKY.indexOf(krok);
    $$('[data-krok]').forEach(function (x) { x.hidden = x.dataset.krok !== krok; });
    $$('#kroky a').forEach(function (a, n) {
      if (n === i) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
      var jde = n <= i || (v.d && v.p); if (jde) a.removeAttribute('aria-disabled'); else a.setAttribute('aria-disabled', 'true');
    });
    /* doprava a platba */
    $$('#f-doprava input').forEach(function (r) { var o = najdi(DOP, r.value); r.checked = !!v.d && v.d.id === o.id; r.closest('label').querySelector('[data-cena]').textContent = o.cena && !s.zdarma ? kc(o.cena) : 'zdarma'; });
    var castka = kPlatbe(v.d);
    $$('#f-platba input[name=platba]').forEach(function (r) {
      var o = najdi(PLA, r.value), t = proc(o, v.d, castka), em = $('[data-proc]', r.closest('label'));
      r.checked = !!v.p && v.p.id === o.id; r.disabled = !!t; em.hidden = !t; em.textContent = t;
    });
    var spl = $('#spl');
    if (spl) {
      spl.hidden = !v.n;
      $$('input', spl).forEach(function (r) { var n = Number(r.value); r.checked = n === v.n; $('[data-spl="' + n + '"]', spl).textContent = kc(K.splatky(s.celkem, n).mesic) + ' měsíčně'; });
      if (v.n) { var x = K.splatky(s.celkem, v.n), tx = (x.posledni === x.mesic ? '' : 'Poslední splátka je ' + kc(x.posledni) + '. ') + 'Celkem zaplatíte ' + kc(s.celkem) + ', RPSN 0\u00a0%. Podmínky jsou ukázkové, skutečné určuje splátková společnost a ta také žádost schvaluje.'; if ($('#spl-text').textContent !== tx) $('#spl-text').textContent = tx; }
    }
    $('#pok-zdarma').textContent = s.zdarma ? 'Nákup přesáhl ' + kc(O.obchod.dopravaZdarmaOd) + ', za dopravu nic neplatíte.' : 'Od ' + kc(O.obchod.dopravaZdarmaOd) + ' za zboží je doprava zdarma. Vám chybí ' + kc(s.chybi) + '.';
    /* nákup na firmu; platba na fakturu ho vyžaduje */
    var naFirmu = $('#na-firmu'), nucene = !!(v.p && v.p.firma);
    naFirmu.checked = v.firma; naFirmu.disabled = nucene; $('#na-firmu-p').textContent = nucene ? 'Platba na fakturu je jen pro firmy, proto to nejde vypnout.' : 'Doklad vystavíme na IČO.';
    $$('[data-firma]').forEach(function (e) { e.hidden = !v.firma; }); $$('[data-bez-firmy]').forEach(function (e) { e.hidden = v.firma; });
    var u = O.cti('ucet', null), jeU = !!(u && u.prihlasen === true);
    $$('[data-ucet]').forEach(function (e) { e.hidden = !jeU; }); $$('[data-bez-uctu]').forEach(function (e) { e.hidden = jeU; });
    /* kam to jde */
    if (v.d) {
      var z = D.zakaznik, p = D.prodejna, kam = { box: ['Výdejní místo', ['Ukázkový box', z.ulice, z.psc + ' ' + z.mesto]], prodejna: ['Vyzvednutí', [p.nazev, p.ulice, p.psc + ' ' + p.mesto, p.hodiny]] }[v.d.id] || ['Doručovací adresa', [z.jmeno, z.ulice, z.psc + ' ' + z.mesto]];
      $('#pok-kam-h').textContent = kam[0]; $('#pok-kam').innerHTML = kam[1].map(function (x) { return esc(x).replace(/(\d{3}) (\d\d)/, '$1\u00a0$2'); }).join('<br>');
    }
    /* rekapitulace */
    if (krok === 'souhrn') {
      $('#rek').innerHTML = s.radky.map(function (r) {
        var sl = r.v.cena > r.cena;
        return '<li><span class="rad-foto"><img src="assets/img/' + r.v.img + '-400.webp" width="72" height="72" alt=""></span><div><h3>' + esc(K.nazev(r.p)) + '</h3><p>' + esc(K.varianta(r.p, r.v)) + '</p><p>' + r.ks + '\u00a0ks po ' + kc(r.cena) + '</p>' + (r.p.kat === 'zanovni' ? '<p class="rek-pouzite">Použité zboží. Vadu můžete vytknout do 12\u00a0měsíců od převzetí.</p>' : '') + '</div><p class="rad-cena' + (sl ? ' je-sleva' : '') + '"><strong>' + kc(r.celkem) + '</strong>' + (sl ? '<s><span class="vh">běžná cena </span>' + kc(r.v.cena * r.ks) + '</s>' : '') + '</p></li>';
      }).join('') + (s.vykup ? '<li class="rek-vykup"><div><h3>Výkup: ' + esc(s.vykup.nazev) + '</h3>' + (s.vykup.popis ? '<p>' + esc(s.vykup.popis) + '</p>' : '') + '</div><p class="rad-cena"><strong>' + K.minus(s.vykup.cena) + '</strong></p></li>' : '');
      $('#rek-doprava').innerHTML = esc(v.d.nazev) + '<br>' + (s.doprava ? kc(s.doprava) : 'zdarma');
      $('#rek-platba').innerHTML = esc(v.p.nazev) + '<br>' + (v.n ? popisSplatek(s.celkem, v.n) : s.platba ? kc(s.platba) : 'bez příplatku');
    }
    /* panel */
    $('#pok-mini').hidden = krok === 'souhrn';
    $('#pok-mini').innerHTML = s.radky.map(function (r) { return '<li><span>' + (r.ks > 1 ? r.ks + '\u00a0× ' : '') + esc(K.nazev(r.p)) + '<small>' + esc(K.varianta(r.p, r.v)) + '</small></span><span>' + kc(r.celkem) + '</span></li>'; }).join('');
    $('#pok-rozpis').innerHTML = K.rozpis(s, v.d, v.p);
    $('#pok-celkem-t').textContent = v.d ? 'Celkem' : 'Celkem bez dopravy';
    $('#pok-celkem').textContent = kc(s.celkem); $('#pok-pozn').innerHTML = (v.n ? '<strong>' + popisSplatek(s.celkem, v.n) + '</strong> ' : '') + K.pozn(s);
    $('#pok-souhlas').hidden = $('#pok-demo').hidden = krok !== 'souhrn';
    dal.textContent = TL[krok];
  }

  function popisSplatek(c, n) { return n + '\u00a0×\u00a0' + kc(K.splatky(c, n).mesic) + ' na splátky'; }
  function chyba(id, t) { $('#ch-' + id).textContent = t; }

  $('#f-doprava').addEventListener('change', function (e) {
    var v = O.cti('pokladna', null) || {}, d = najdi(DOP, e.target.value), p = najdi(PLA, v.platba), ztrata = p && proc(p, d, kPlatbe(d));
    chyba('doprava', ''); uloz({ doprava: d.id, platba: ztrata || !p ? null : p.id });
    chyba('platba', ztrata ? 'K téhle dopravě nejde platit způsobem „' + p.nazev + '“. Vyberte prosím jinou platbu.' : '');
    vykresli(); ohlas();
  });
  $('#f-platba').addEventListener('change', function (e) {
    if (e.target.name === 'splatky') uloz({ splatky: Number(e.target.value) }); else { chyba('platba', ''); uloz({ platba: e.target.value }); }
    vykresli(); ohlas();
  });
  $('#na-firmu').addEventListener('change', function (e) { uloz({ firma: e.target.checked }); vykresli(); });
  souhlas.addEventListener('change', function () { if (souhlas.checked) { chyba('souhlas', ''); souhlas.removeAttribute('aria-invalid'); } });
  $('#kroky').addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.getAttribute('aria-disabled')) { e.preventDefault(); over(); } });
  function ohlas() { var v = vyber(), s = K.spocitej(v.d, v.p); hlas.textContent = 'Celkem ' + kc(s.celkem) + '.'; }

  /* první nevybraná skupina dostane hlášku i focus */
  function over() {
    var v = vyber(), prvni = null;
    if (!v.d) { chyba('doprava', 'Vyberte dopravu.'); prvni = '#f-doprava'; }
    if (!v.p) { chyba('platba', 'Vyberte platbu.'); prvni = prvni || '#f-platba'; }
    if (!prvni) return true;
    $(prvni + ' input:not([disabled])').focus({ preventScroll: true }); $(prvni).scrollIntoView({ block: 'start' }); return false;
  }

  dal.addEventListener('click', function () {
    if (krok === 'doprava') { if (over()) jdi('udaje'); return; }
    if (krok === 'udaje') { jdi('souhrn'); return; }
    if (!souhlas.checked) { chyba('souhlas', 'Bez souhlasu s podmínkami to nejde ani v ukázce.'); souhlas.setAttribute('aria-invalid', 'true'); souhlas.focus(); return; }
    /* Tady demo končí: žádný požadavek, žádné číslo objednávky, jen závěrečná obrazovka. */
    hotovo = true; jdi('konec');
  });

  /* ---------- závěr ---------- */
  var podle = {
    doprava: { box: 'Do dvou pracovních dnů by balík doručil do výdejního místa.', kuryr: 'Příští pracovní den by k vám poslal kurýra.', prodejna: 'Do dvou hodin by zboží připravil na prodejně v Brně.' }
  };
  function vykresliKonec() {
    var r = O.kosik.radky(); if (!r.length) return; /* po vyprázdnění zůstává, co tu bylo */
    var u = O.cti('ucet', null), jeU = !!(u && u.prihlasen === true); $('#konec-ucet').hidden = jeU;
    var v = vyber(), t = ['Poslal by vám e-mail se shrnutím objednávky.', v.p && v.p.potom, podle.doprava[v.d && v.d.id], K.spocitej().vykup ? 'Domluvil by se s vámi, jak mu předáte telefon k\u00a0výkupu.' : '', jeU ? 'Stav zásilky byste sledovali v\u00a0účtu.' : ''].filter(Boolean);
    $('#konec-dal').innerHTML = t.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var tel = r.find(function (x) { return x.p.kat !== 'prislusenstvi'; }) || r[0], f = $('#konec-foto');
    f.src = 'assets/img/' + tel.v.img + '-800.webp'; f.classList.toggle('je-prisl', tel.p.kat === 'prislusenstvi');
    $('#konec-vyprazdnit').hidden = false; $('#konec-stav').textContent = '';
  }
  $('#konec-vyprazdnit').addEventListener('click', function () {
    O.kosik.vyprazdni(); O.pis('vykup', null); O.pis('kod', null); O.pis('pokladna', null); souhlas.checked = false;
    this.hidden = true; $('#konec-stav').textContent = 'Košík je prázdný a můžete začít znovu.'; $('.tl-lim', konec).focus();
  });

  window.addEventListener('hashchange', function () { if (zHashe()) prepni(true); });
  K.naZmenu(function (co) {
    if (krok === 'konec') { if (O.kosik.pocet() && co !== 'akce') vykresliKonec(); return; }
    prepni(false); if (co === 'akce' && krok) ohlas();
  });
  prepni(false);
})();
