/* Detail produktu: volba varianty, množství, doplňky, zvětšení fotky, spodní lišta. */
(function () {
  'use strict';
  var O = window.BileZbozi, el = document.getElementById('produkt-data');
  if (!O || !el) return;
  var D = JSON.parse(el.textContent), P = O.katalog.find(function (p) { return p.slug === D.slug; });
  if (!P) return;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var N = '\u00a0', V = P.varianty, form = $('#nakup'), ks = $('#ks');
  var o1 = $$('input[name=o1]', form), o2 = $$('input[name=o2]', form), doplnky = $$('[data-doplnek]');
  var akt = (O.varianty[D.v0] || {}).v || V[0];
  if (!akt.sklad) akt = V.filter(function (v) { return v.sklad > 0; }).reduce(function (a, v) { var c = a && O.cenaV(v) - O.cenaV(a); return !a || c < 0 || (!c && v.img === P.foto) ? v : a; }, null) || akt;

  function klic(v) { return O.bezDia(v.o1 + ' ' + v.o2).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function mezery(s) { return O.esc(s).replace(/(\d) (GB|TB|m|W|ks|mAh|%)(?![a-zá-ž])/gi, '$1' + N + '$2'); }
  function dvoji(c, a) { return c === a ? O.kc(c) : '<span class="v-akci">' + O.kc(a) + '</span><span class="bez-akce">' + O.kc(c) + '</span>'; }
  function cena(v, velka) { return '<span class="cena' + (velka ? ' cena-velka' : '') + '"><span class="v-akci"><strong>' + O.kc(v.akce) + '</strong>' + (v.akce < v.cena ? ' <s><span class="vh">běžná cena </span>' + O.kc(v.cena) + '</s>' : '') + '</span><span class="bez-akce"><strong>' + O.kc(v.cena) + '</strong></span></span>'; }
  function najdi(a, b) { return V.find(function (v) { return v.o1 === a && v.o2 === b; }); }
  /* nejdřív stejná barva, jinak první barva, která je skladem */
  function proO1(a, b) { return najdi(a, b) || V.find(function (v) { return v.o1 === a && v.sklad > 0; }) || V.find(function (v) { return v.o1 === a; }); }
  function kusu() { return Math.max(1, Math.min(Math.floor(Number(ks.value)) || 1, Math.max(1, akt.sklad))); }
  function vybrane() { return doplnky.filter(function (c) { return c.checked; }).map(function (c) { return O.varianty[c.dataset.doplnek]; }).filter(Boolean); }
  function sklon(n) { return n === 1 ? 'doplněk' : n < 5 ? 'doplňky' : 'doplňků'; }

  function vyber(v, zapis) {
    akt = v;
    var i = V.indexOf(v), popis = P.nazev + ', ' + v.o2.toLowerCase();
    o1.forEach(function (r) {
      r.checked = r.value === v.o1;
      var c = $('[data-cena-o1]', r.parentNode), x = proO1(r.value, v.o2); if (c && x) c.innerHTML = dvoji(x.cena, x.akce);
    });
    /* ceny u voleb jen tehdy, když se liší */
    var co1 = $$('[data-cena-o1]', form), liseni = co1.some(function (c) { return c.innerHTML !== co1[0].innerHTML; });
    co1.forEach(function (c) { c.hidden = !liseni; c.closest('.v-radky').classList.toggle('v-ceny', liseni); });
    o2.forEach(function (r) {
      var x = najdi(v.o1, r.value), l = r.parentNode;
      l.hidden = !x; r.disabled = !x; r.checked = r.value === v.o2;
      if (x) { var im = $('img', l), src = 'assets/img/' + x.img + '-400.webp'; if (im.getAttribute('src') !== src) im.src = src; if (D.tel) $('.v-dl', l).style.setProperty('--pl', D.plochy[V.indexOf(x)]); l.classList.toggle('neni', !x.sklad); }
    });
    var nb = $('[data-nazev-o2]'); if (nb) nb.textContent = v.o2;
    $$('[data-foto]').forEach(function (im) { var s = 'assets/img/' + v.img + '-800.webp'; if (im.getAttribute('src') !== s) im.src = s; if (im.alt) im.alt = popis; });
    $$('[data-pl]').forEach(function (x) { x.style.setProperty('--pl', D.plochy[i]); });
    var st = v.o1.split(' · ')[0], sv = $('[data-stav-veta]');
    if (sv && D.stavy && D.stavy[st]) sv.innerHTML = mezery(D.stavy[st]);
    $$('[data-stupen]').forEach(function (x) { x.classList.toggle('vybrany', x.dataset.stupen === st); });
    $('[data-cena]').innerHTML = cena(v, true);
    var pct = 'sleva' in v ? v.sleva : P.sleva, st30 = $('[data-n30]'), sl = $('[data-sleva]');
    if (sl) { sl.hidden = !pct; sl.textContent = '−' + pct + N + '%'; } if (st30) st30.hidden = v.akce >= v.cena;
    var c30 = $('[data-cena30]'); if (c30) c30.textContent = O.kc(v.cena); /* v ostrém obchodě bez výprodeje není */
    var sp = $('[data-splatky]'); if (sp) { var n = Number(sp.dataset.splatky); $('b', sp).innerHTML = dvoji(Math.ceil(v.cena / n), Math.ceil(v.akce / n)); }
    ks.max = Math.max(1, v.sklad); ks.value = kusu();
    prepocti();
    if (zapis) { try { history.replaceState(null, '', '#' + klic(v)); } catch (e) { location.replace('#' + klic(v)); } }
  }
  function prepocti() {
    var n = kusu(), d = vybrane(), ma = akt.sklad > 0, s = { cena: akt.cena * n, akce: akt.akce * n };
    d.forEach(function (x) { s.cena += x.v.cena; s.akce += x.v.akce; });
    $('[data-ks-min]').disabled = !ma || n <= 1; $('[data-ks-plus]').disabled = !ma || n >= akt.sklad; ks.disabled = !ma;
    var sk = $('[data-sklad]'), st = !ma ? 'Tahle varianta teď skladem není. Zkuste jinou.' : n >= akt.sklad && n > 1 ? 'Skladem. Víc než ' + akt.sklad + ' ks najednou neprodáme.' : 'Skladem';
    if (sk.textContent !== st) sk.textContent = st; sk.classList.toggle('neni', !ma);
    $$('[data-koupit]').forEach(function (b) { b.disabled = !ma; });
    $$('[data-koupit-text]').forEach(function (t) { t.textContent = !ma ? 'Není skladem' : d.length ? 'Do košíku i s' + N + d.length + N + (d.length === 1 ? 'doplňkem' : 'doplňky') : 'Do košíku'; });
    var popis = [akt.o1, akt.o2].filter(function (x) { return !/^standard$/i.test(x); });
    $('[data-lista-text]').innerHTML = (n > 1 ? n + '×' + N : '') + mezery(popis.join(', ')) + (d.length ? ' + ' + d.length + N + sklon(d.length) : '');
    $('[data-lista-cena]').innerHTML = dvoji(s.cena, s.akce);
    var tx = $('[data-sada-text]');
    if (tx) { tx.innerHTML = (n > 1 ? n + '×' + N : '') + mezery(P.nazev.replace(/iPhone /, 'iPhone' + N) + ', ' + popis.join(', ')) + (d.length ? ' a' + N + d.length + N + sklon(d.length) : ', zatím bez doplňků'); $('[data-sada-cena]').innerHTML = dvoji(s.cena, s.akce); }
    (O.obchod.doprava || []).forEach(function (x) {
      var b = $('[data-doprava="' + x.id + '"]'); if (!b) return;
      var f = function (c) { return !x.cena || c >= O.obchod.dopravaZdarmaOd ? 'zdarma' : O.kc(x.cena); }, a = f(s.akce), c = f(s.cena);
      b.innerHTML = a === c ? a : '<span class="v-akci">' + a + '</span><span class="bez-akce">' + c + '</span>';
    });
  }

  form.addEventListener('change', function (e) {
    if (e.target.name === 'o1') vyber(proO1(e.target.value, akt.o2), true);
    else if (e.target.name === 'o2') vyber(najdi(akt.o1, e.target.value) || akt, true);
    else if (e.target === ks) { ks.value = kusu(); prepocti(); }
  });
  ks.addEventListener('input', function () { if (ks.value !== '') prepocti(); });
  ks.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); ks.value = kusu(); prepocti(); } });
  $('[data-ks-min]').addEventListener('click', function () { ks.value = Math.max(1, kusu() - 1); prepocti(); });
  $('[data-ks-plus]').addEventListener('click', function () { ks.value = Math.min(akt.sklad, kusu() + 1); prepocti(); });

  /* doplňky */
  doplnky.forEach(function (c) {
    var li = c.closest('li'), sel = $('select', li);
    c.addEventListener('change', function () { prepocti(); });
    if (!sel) return;
    var zVyberu = function () {
      var x = O.varianty[sel.value]; if (!x) return;
      c.dataset.doplnek = sel.value;
      $('img', li).src = 'assets/img/' + x.v.img + '-400.webp'; $('[data-dop-cena]', li).innerHTML = cena(x.v);
      $('.dop-pod a', li).href = x.p.url + '#' + klic(x.v); prepocti();
    };
    sel.addEventListener('change', function () { c.checked = true; zVyberu(); });
    window.addEventListener('pageshow', zVyberu); /* po návratu zpět prohlížeč obnoví select i zaškrtnutí */
  });
  window.addEventListener('pageshow', function () { ks.value = kusu(); prepocti(); });

  function koupit() {
    if (!akt.sklad) return;
    var n = kusu(), d = vybrane(), pridano = O.kosik.pridej(akt.id, n), nejde = [], text;
    d.forEach(function (x) { if (!O.kosik.pridej(x.v.id, 1)) nejde.push(x.p.nazev); });
    var dalsi = d.length - nejde.length;
    if (!pridano) text = 'Všechny kusy téhle varianty, které máme, už v košíku jsou.' + (dalsi ? ' Doplňky jsme přidali.' : '');
    else if (pridano < n) text = 'Přidali jsme ' + pridano + ' ks, víc jich skladem nemáme.' + (dalsi ? ' Doplňky jsou v košíku taky.' : '');
    else text = P.nazev + (n > 1 ? ' (' + n + ' ks)' : '') + (dalsi ? ' a' + N + dalsi + N + sklon(dalsi) + ' jsou v košíku.' : ' je v košíku.');
    if (nejde.length) text += ' Nepřidáno, protože víc kusů nemáme: ' + nejde.join(', ') + '.';
    O.hlaska(text, ['Přejít do košíku', 'kosik.html']);
    doplnky.forEach(function (c) { c.checked = false; }); ks.value = 1; prepocti();
  }
  $$('[data-koupit]').forEach(function (b) { b.addEventListener('click', koupit); });

  /* zvětšení fotky */
  var lupa = $('#lupa'), pl = $('.lupa-pl', lupa), lf = $('[data-lupa-foto]', lupa), zb = $('[data-lupa-zoom]', lupa);
  function barvy() { return V.filter(function (v) { return v.o1 === akt.o1; }); }
  function zoom(je, x, y) {
    lupa.classList.toggle('blizko', je); zb.setAttribute('aria-pressed', je); $('span', zb).textContent = je ? 'Oddálit' : 'Přiblížit';
    pl.scrollLeft = je ? x * pl.scrollWidth - pl.clientWidth / 2 : 0; pl.scrollTop = je ? y * pl.scrollHeight - pl.clientHeight / 2 : 0;
  }
  function lupaFoto() { lf.src = 'assets/img/' + akt.img + '-800.webp'; lf.alt = P.nazev + ', ' + akt.o2.toLowerCase(); $('[data-lupa-text]', lupa).textContent = P.nazev + ', ' + akt.o2.toLowerCase(); pl.style.setProperty('--pl', D.tel ? D.plochy[V.indexOf(akt)] : '#fff'); }
  $$('[data-lupa-krok]', lupa).forEach(function (b) { b.addEventListener('click', function () { var a = barvy(), i = (a.indexOf(akt) + Number(b.dataset.lupaKrok) + a.length) % a.length; vyber(a[i], true); lupaFoto(); }); });
  $('[data-zvetsit]').addEventListener('click', function () { lupaFoto(); $$('[data-lupa-krok]', lupa).forEach(function (b) { b.hidden = barvy().length < 2; }); lupa.showModal(); zoom(false); });
  zb.addEventListener('click', function () { zoom(!lupa.classList.contains('blizko'), .5, .3); });
  lf.addEventListener('click', function (e) { var r = lf.getBoundingClientRect(); zoom(!lupa.classList.contains('blizko'), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
  $('[data-lupa-zavrit]', lupa).addEventListener('click', function () { lupa.close(); });
  lupa.addEventListener('click', function (e) { if (e.target === lupa || (e.target === pl && !lupa.classList.contains('blizko'))) lupa.close(); });

  /* spodní lišta je vidět, když není vidět žádné jiné nákupní tlačítko */
  var lista = $('#lista'), jine = $$('[data-koupit]').filter(function (b) { return !lista.contains(b); }), vidim = new Set();
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (z) { z.forEach(function (x) { vidim[x.isIntersecting ? 'add' : 'delete'](x.target); }); lista.classList.toggle('je', !vidim.size); });
    jine.forEach(function (b) { io.observe(b); });
  } else lista.classList.add('je');

  /* adresa: #256-gb-cerna, bere i id varianty (#iphone-17~3) */
  function zAdresy() {
    var h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    var q = new URLSearchParams(location.search).get('v');   // odkaz ze srovnávače: ?v=3
    return h ? V.find(function (v) { return v.id === h || klic(v) === h; }) : q && V.find(function (v) { return v.id.split('~')[1] === q; });
  }
  window.addEventListener('hashchange', function () { var v = zAdresy(); if (v && v !== akt) vyber(v); });
  vyber(zAdresy() || akt);
})();
