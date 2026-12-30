/* Výpočet košíku (sdílí ho i pokladna) a stránka kosik.html. */
(function () {
  'use strict';
  var O = window.BileZbozi, KOD = (O.obchod.kod || {}).kod || '', KOD_PCT = (O.obchod.kod || {}).pct || 0, NB = '\u00a0';
  var $ = function (s, e) { return (e || document).querySelector(s); };
  var esc = O.esc, kc = O.kc;
  function minus(n) { return '−' + NB + kc(n); }

  function maKod() { return !!KOD && O.cti('kod', null) === KOD; }

  /* Jediný výpočet ceny v obchodě. doprava a platba jsou položky z configu, nebo null. */
  function spocitej(doprava, platba) {
    var r = O.kosik.radky(), s = { radky: r, ks: 0, bezne: 0, zbozi: 0 };
    r.forEach(function (x) { s.ks += x.ks; s.bezne += x.v.cena * x.ks; s.zbozi += x.celkem; });
    s.vyprodej = s.bezne - s.zbozi;
    s.kod = maKod(); s.kodSleva = s.kod ? Math.round(s.zbozi * KOD_PCT / 100) : 0;
    s.poSleve = s.zbozi - s.kodSleva;
    s.nadLimit = s.poSleve >= O.obchod.dopravaZdarmaOd; s.chybi = Math.max(0, O.obchod.dopravaZdarmaOd - s.poSleve);
    s.zdarma = s.nadLimit || O.obchod.doprava.every(function (x) { return !x.cena; });
    s.doprava = doprava ? (s.zdarma ? 0 : doprava.cena) : 0; s.platba = platba ? platba.cena : 0;
    s.celkem = s.poSleve + s.doprava + s.platba;
    return s;
  }
  /* splátky bez navýšení: poslední dorovná zaokrouhlení */
  function splatky(c, n) { var m = Math.ceil(c / n); return { mesic: m, posledni: c - m * (n - 1) }; }
  function kusu(n) { return n + NB + (n === 1 ? 'kus' : n < 5 ? 'kusy' : 'kusů'); }
  function dl(t, h, tr) { return '<div' + (tr ? ' class="' + tr + '"' : '') + '><dt>' + t + '</dt><dd>' + h + '</dd></div>'; }
  function rozpis(s, doprava, platba) {
    /* zboží rovnou po slevě, aby šlo sečíst se sloupcem položek */
    return dl('Zboží, ' + kusu(s.ks), kc(s.zbozi)) +
      (s.kodSleva ? dl('Kód ' + KOD, minus(s.kodSleva)) : '') +
      (doprava ? dl(esc(doprava.nazev), s.doprava ? kc(s.doprava) : 'zdarma') : '') +
      (platba && s.platba ? dl(esc(platba.nazev), kc(s.platba)) : '');
  }
  /* HTML: čísla a pevné texty, nic z uložených dat */
  function pozn(s) { return (s.vyprodej ? '<strong>Ve výprodeji ušetříte ' + kc(s.vyprodej) + '.</strong> ' : '') + poznText(s); }
  function poznText(s) {
    return (O.obchod.dph === false ? 'Cena je konečná.' : 'Včetně DPH.') + (s.radky.some(function (r) { return r.p.kat === 'rozbalene'; }) ? ' U rozbaleného spotřebiče můžete vadu vytknout do 12' + NB + 'měsíců od převzetí.' : '');
  }
  function nazev(p) { return p.nazev.replace(/(\d) (?=ks|mAh|\d)/g, '$1' + NB); }
  function varianta(p, v) { return [v.o1 === 'Standard' ? '' : (p.l1 === 'Pro model' ? 'pro ' : '') + v.o1, v.o2 ? String(v.o2).toLowerCase() : ''].filter(Boolean).join(', '); }
  function naZmenu(fn) {
    ['kosik', 'akce', 'kod'].forEach(function (u) { document.addEventListener('bilezbozi:' + u, function () { fn(u); }); });
    /* návrat tlačítkem zpět může ukázat stránku z paměti prohlížeče */
    window.addEventListener('pageshow', function (e) { if (e.persisted) { O.obnov(); fn('kosik'); } });
  }
  window.BileZboziKosik = { spocitej: spocitej, rozpis: rozpis, pozn: pozn, varianta: varianta, nazev: nazev, kusu: kusu, minus: minus, splatky: splatky, naZmenu: naZmenu };

  var box = $('#kos'); if (!box) return;

  /* ---------- kosik.html ---------- */
  var prazdny = $('#kos-prazdny'), ul = $('#kos-radky'), vraceni = $('#kos-vraceni'), hlas = $('#kos-hlas'), h1 = $('h1', box), h1Doma = h1.parentNode;
  var poradi = [], pryc = {}, plno = {};
  var ik = {
    minus: '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
    plus: '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
  };
  function jmeno(p, v) { var x = varianta(p, v); return p.nazev + (x ? ', ' + x : ''); }

  function radek(r) {
    var j = esc(jmeno(r.p, r.v)), id = esc(r.id), max = r.ks >= r.v.sklad, sl = r.v.cena > r.cena, url = r.p.url + '#' + encodeURIComponent(r.id);
    return '<li class="rad" data-id="' + id + '"><a class="rad-foto" href="' + url + '" tabindex="-1" aria-hidden="true"><img src="assets/img/' + r.v.img + '-400.webp" width="120" height="120" alt=""></a>' +
      '<div class="rad-text"><h2><a href="' + url + '">' + esc(nazev(r.p)) + '</a></h2><p>' + esc(varianta(r.p, r.v)) + '</p></div>' +
      '<div class="rad-ks"><div class="ks" role="group" aria-label="Počet kusů, ' + j + '"><button type="button" data-krok-ks="-1" aria-label="Ubrat kus"' + (r.ks < 2 ? ' disabled' : '') + '>' + ik.minus + '</button>' +
      '<input type="text" inputmode="numeric" autocomplete="off" maxlength="3" value="' + r.ks + '" aria-label="Počet kusů">' +
      '<button type="button" data-krok-ks="1" aria-label="Přidat kus"' + (max ? ' disabled' : '') + '>' + ik.plus + '</button></div>' +
      '<button type="button" class="rad-pryc" data-odebrat aria-label="Odebrat ' + j + '">Odebrat</button></div>' +
      '<p class="rad-cena' + (sl ? ' je-sleva' : '') + '"><strong>' + kc(r.celkem) + '</strong>' + (sl ? '<s><span class="vh">běžná cena </span>' + kc(r.v.cena * r.ks) + '</s>' : '') + (r.ks > 1 ? '<span>' + kc(r.cena) + ' za kus</span>' : '') + '</p>' +
      (plno[r.id] ? '<p class="rad-plno">Skladem máme ' + kusu(r.v.sklad) + ', víc jich přidat nejde.</p>' : '') + '</li>';
  }
  function pruh(id) { var x = O.varianty[id]; return '<li class="rad-zpet" data-id="' + esc(id) + '"><p>' + esc(jmeno(x.p, x.v)) + ' už v' + NB + 'košíku není.</p><button type="button" data-vratit>Vrátit zpět</button></li>'; }

  function kde() { /* zapamatuje, na čem je focus, aby ho překreslení neztratilo */
    var a = document.activeElement, li = a && a.closest && a.closest('[data-id]'); if (!li || !(ul.contains(li) || vraceni.contains(li))) return null;
    return { id: li.dataset.id, s: a.dataset.krokKs ? '[data-krok-ks="' + a.dataset.krokKs + '"]' : a.tagName === 'INPUT' ? 'input' : 'button:not([data-krok-ks])' };
  }
  function vratFocus(f) {
    if (!f) return; var li = [].find.call(document.querySelectorAll('.kos-radky>[data-id],.kos-vraceni>[data-id]'), function (x) { return x.dataset.id === f.id; }); if (!li) return;
    var c = $(f.s, li); if (!c || c.disabled) c = $('input', li) || $('button', li); if (c) c.focus({ preventScroll: true });
  }

  function vykresli() {
    var f = kde(), s = spocitej(), mam = {};
    s.radky.forEach(function (r) { mam[r.id] = r; delete pryc[r.id]; if (poradi.indexOf(r.id) < 0) poradi.push(r.id); });
    poradi = poradi.filter(function (id) { return mam[id] || pryc[id]; });
    var html = poradi.map(function (id) { return mam[id] ? radek(mam[id]) : pruh(id); }).join('');
    var je = s.radky.length > 0;
    box.hidden = !je; prazdny.hidden = je;
    if (je) { h1.textContent = 'Košík'; h1Doma.insertBefore(h1, h1Doma.firstChild); ul.innerHTML = html; vraceni.innerHTML = ''; panel(s); }
    else { var nu = $('#kos-neuklada'); nu.hidden = !O.neuklada(); nu.textContent = nu.hidden ? '' : O.NEUKLADA; h1.textContent = 'Košík je prázdný'; $('[data-misto-h1]', prazdny).appendChild(h1); ul.innerHTML = ''; vraceni.innerHTML = html; }
    vratFocus(f);
  }

  function panel(s) {
    $('#kos-doprava').innerHTML = s.zdarma ? '<p>Dopravu máte zdarma.</p>' : '<p>Do dopravy zdarma chybí <strong>' + kc(s.chybi) + '</strong>.</p><div class="kos-pruh" aria-hidden="true"><i style="width:' + Math.round(s.poSleve / O.obchod.dopravaZdarmaOd * 100) + '%"></i></div>';
    $('#kos-rozpis').innerHTML = rozpis(s); $('#kos-celkem').textContent = kc(s.celkem); $('#kos-pozn').innerHTML = pozn(s);
    if (!kf) return;
    kf.classList.toggle('je', s.kod);
    if (s.kod) kodStav('Kód ' + KOD + ' platí, ušetří vám ' + kc(s.kodSleva) + '.', 'ok');
    else if ($('#kod-stav').dataset.druh === 'ok') kodStav('', '');
  }

  /* ---------- slevový kód ---------- */
  var kf = $('#kod'), ki = $('#kod-pole');
  function kodStav(t, druh) {
    var e = $('#kod-stav'); e.dataset.druh = druh; ki.setAttribute('aria-invalid', druh === 'chyba');
    var cil = t ? esc(t) + (druh === 'ok' ? ' <button type="button" data-kod-pryc>Zrušit kód</button>' : '') : '';
    if (e.dataset.obsah !== cil) { e.innerHTML = cil; e.dataset.obsah = cil; }
  }
  if (kf) kf.addEventListener('submit', function (e) {
    e.preventDefault(); var k = ki.value.trim().toUpperCase().replace(/\s/g, '');
    if (!k) { kodStav('Nejdřív kód napište do políčka.', 'chyba'); ki.focus(); return; }
    if (k !== KOD) { kodStav('Kód ' + k + ' neznáme.' + ' Tady funguje jen ' + KOD + '.', 'chyba'); ki.focus(); return; }
    ki.value = ''; O.pis('kod', KOD); $('[data-kod-pryc]').focus();
  });
  if (kf) kf.addEventListener('click', function (e) {
    var b = e.target.closest('[data-kod]'); if (b) { ki.value = b.dataset.kod; ki.focus(); return; }
    if (e.target.closest('[data-kod-pryc]')) { O.pis('kod', null); hlas.textContent = 'Kód je zrušený.'; ki.focus(); }
  });

  /* ---------- změny řádků ---------- */
  function ohlas() { var s = spocitej(); hlas.textContent = s.radky.length ? 'V košíku ' + kusu(s.ks) + ', celkem ' + kc(s.celkem) + '.' : 'Košík je prázdný.'; }
  function nastav(id, ks) { var sklad = O.varianty[id].v.sklad; plno = {}; if (ks > sklad) plno[id] = 1; O.kosik.nastav(id, ks); ohlas(); }
  function odeber(id) {
    var r = O.kosik.vse().find(function (x) { return x.id === id; }); if (!r) return;
    pryc[id] = r.ks; O.kosik.odeber(id); ohlas();
  }
  function vrat(id) {
    var ks = pryc[id], k = O.kosik.vse(); k.push({ id: id, ks: Math.min(ks, O.varianty[id].v.sklad) });
    k.sort(function (a, b) { return poradi.indexOf(a.id) - poradi.indexOf(b.id); }); O.pis('kosik', k); ohlas();
  }
  document.addEventListener('click', function (e) {
    var li = e.target.closest('.rad,.rad-zpet'); if (!li) return; var id = li.dataset.id, b = e.target.closest('button'); if (!b) return;
    if (b.dataset.krokKs) {
      /* rozepsaný a nepotvrzený počet v poli platí: 3 a klik na + dá 4 */
      var pole = $('input', li), t = pole.value.trim(), ks = /^\d+$/.test(t) && Number(t) > 0 ? Number(t) : O.kosik.vse().find(function (x) { return x.id === id; }).ks;
      pole.dataset.hotovo = '1'; nastav(id, Math.max(1, ks + Number(b.dataset.krokKs)));
    }
    else if ('odebrat' in b.dataset) { var p0 = $('input', li); if (p0) p0.dataset.hotovo = '1'; odeber(id); } else if ('vratit' in b.dataset) vrat(id);
  });
  /* stisk tlačítka nesmí sebrat focus poli, jinak se řádek překreslí dřív, než klik dopadne */
  ul.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
  ul.addEventListener('focusin', function (e) { if (e.target.tagName === 'INPUT') e.target.select(); });
  ul.addEventListener('keydown', function (e) { if (e.target.tagName === 'INPUT' && e.key === 'Enter') { e.preventDefault(); zPole(e.target); } });
  ul.addEventListener('change', function (e) { if (e.target.tagName === 'INPUT') zPole(e.target); });
  function zPole(i) {
    if (i.dataset.hotovo) return;
    var id = i.closest('[data-id]').dataset.id, t = i.value.trim(), r = O.kosik.vse().find(function (x) { return x.id === id; });
    if (!r || String(r.ks) === t) return;
    if (!/^\d+$/.test(t)) { i.value = r.ks; hlas.textContent = 'Počet musí být celé číslo. Nechali jsme ' + kusu(r.ks) + '.'; return; }
    i.dataset.hotovo = '1'; /* překreslení vyvolá na starém poli další blur a change */
    if (Number(t) === 0) odeber(id); else nastav(id, Number(t));
  }

  naZmenu(vykresli); vykresli(); O.obnov();
})();
