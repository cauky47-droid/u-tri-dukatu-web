/* Katalog: filtry, hledání a oblíbené. Stav filtrů a dotaz žijí v #hash. */
(function () {
  'use strict';
  var O = window.BileZbozi, K = O.katalog, esc = O.esc, kc = O.kc, $ = function (i) { return document.getElementById(i); };
  var IK = {
    srdce: '<path d="M12 20.3 4.6 13a4.7 4.7 0 0 1 6.6-6.7l.8.8.8-.8a4.7 4.7 0 0 1 6.6 6.7L12 20.3Z"/>',
    krizek: '<path d="m5 5 14 14M19 5 5 19"/>', fajfka: '<path d="m4 12.5 5 5L20 6.5"/>'
  };
  function ikona(n) { return '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true">' + IK[n] + '</svg>'; }
  function podle(s) { return K.find(function (p) { return p.slug === s; }); }
  function obr(i, v) { return 'assets/img/' + i + '-' + (v || 400) + '.webp'; }
  var JED = { produkt: ['produkt', 'produkty', 'produktů'], vysledek: ['výsledek', 'výsledky', 'výsledků'], vec: ['věc', 'věci', 'věcí'] };
  function pocet(n, j) { return n + '\u00a0' + JED[j][n === 1 ? 0 : n > 1 && n < 5 ? 1 : 2]; }
  function min(vs, co) { return vs.reduce(function (a, b) { return (co ? b[co] < a[co] : O.cenaV(b) < O.cenaV(a)) ? b : a; }); }
  function prvky(s, k) { return [].slice.call((k || document).querySelectorAll(s)); }

  /* ---- karta: stejný markup jako karta() v src/lib/html.mjs ---- */
  /* obě ceny najednou, přepíná je CSS podle výprodeje; nejlevnější varianta může být v každém režimu jiná */
  function cena(vs) {
    var v = min(vs, 'akce'), c = min(vs, 'cena'), od = function (co) { return vs.some(function (x) { return x[co] !== vs[0][co]; }) ? '<small>od</small> ' : ''; };
    return '<span class="cena"><span class="v-akci"><strong>' + od('akce') + kc(v.akce) + '</strong>' + (v.akce < v.cena ? ' <s><span class="vh">běžná cena </span>' + kc(v.cena) + '</s>' : '') + '</span><span class="bez-akce"><strong>' + od('cena') + kc(c.cena) + '</strong></span></span>';
  }
  /* fotka: výchozí, pokud mezi vybranými variantami je; jinak první vybraná */
  function fotka(p, vs) { return vs.length === p.varianty.length || vs.some(function (v) { return v.img === p.foto; }) ? p.foto : vs[0].img; }
  /* zúžený výběr otevře detail rovnou na nejlevnější odpovídající variantě s touhle fotkou */
  function odkaz(p, vs) { if (vs.length === p.varianty.length) return p.url; var f = fotka(p, vs), s = vs.filter(function (v) { return v.img === f; }); return p.url + '#' + min(s.length ? s : vs).id; }
  function karta(p, h, vs) {
    vs = vs && vs.length ? vs : p.varianty; h = h || 'h2';
    var barvy = {}; p.varianty.forEach(function (x) { barvy[x.o2] = x.hex; }); var nb = Object.keys(barvy);
    return '<article class="karta" data-slug="' + p.slug + '">' +
      '<a class="karta-foto" href="' + odkaz(p, vs) + '" tabindex="-1" aria-hidden="true"><img src="' + obr(fotka(p, vs)) + '" width="400" height="400" alt="" loading="lazy" decoding="async"></a>' +
      (p.sleva ? '<span class="stitek stitek-akce v-akci">−' + p.sleva + '\u00a0%</span>' : '') +
      '<button class="karta-srdce" type="button" data-oblibit="' + p.slug + '" aria-pressed="false" aria-label="Uložit ' + esc(p.nazev) + ' do oblíbených">' + ikona('srdce') + '</button>' +
      '<div class="karta-text"><' + h + ' class="karta-nazev"><a href="' + odkaz(p, vs) + '">' + esc(p.nazev) + '</a></' + h + '>' +
      '<p class="karta-claim">' + esc(p.claim) + '</p>' +
      (nb.length > 1 ? '<p class="tecky" role="img" aria-label="Barvy: ' + esc(nb.join(', ')) + '">' + nb.slice(0, 6).map(function (b) { return '<i style="--b:' + barvy[b] + '"></i>'; }).join('') + '</p>' : '') +
      '<p class="karta-cena">' + cena(vs) + '</p></div></article>';
  }

  /* ---- hash ---- */
  function hash() { return location.href.split('#').slice(1).join('#'); }
  function piseHash(h) { var u = location.href.split('#')[0] + (h ? '#' + h : ''); if (u === location.href) return; try { history.replaceState(history.state, '', u); } catch (e) { location.hash = h; } }
  function dekoduj(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }

  if ($('katalog')) seznam();
  if ($('hl-form')) hledani();
  if ($('ob-obsah')) oblibene();

  /* ================= seznam s filtrem ================= */
  function seznam() {
    var kat = $('katalog'), jed = kat.dataset.jednotka, data = JSON.parse($('kat-data').textContent);
    var form = $('filtr'), aside = $('kat-filtr'), dlg = $('filtr-dialog'), mrizka = $('kat-mrizka'), nic = $('kat-nic'), cipy = $('kat-cipy'), razeni = $('kat-razeni'), sedi = $('kat-sedi');
    var dlazdice = $('kat-dlazdice'), otevrit = document.querySelector('[data-filtr-otevrit]'), hotovo = document.querySelector('[data-filtr-hotovo]');
    var li = prvky('li[data-slug]', mrizka), polozky = li.map(function (l, i) { return { li: l, p: podle(l.dataset.slug), i: i }; }).filter(function (x) { return x.p; });
    var boxy = prvky('input[type=checkbox]', form), stav = prazdny();
    /* volby, které po skrytí zboží ve správě nemají v nabídce nic */
    boxy.forEach(function (b) { if (!polozky.some(function (x) { return x.p.varianty.some(function (v) { return ((data[v.id] || {})[b.name] || []).indexOf(b.value) > -1; }); })) b.closest('label').hidden = true; });
    function prazdny() { return { f: {}, od: null, do: null, razeni: '' }; }
    function kopie(s) { return { f: Object.keys(s.f).reduce(function (a, k) { a[k] = s.f[k].slice(); return a; }, {}), od: s.od, do: s.do, razeni: s.razeni }; }

    function sediV(v, s, krome) {
      var c = O.cenaV(v), d = data[v.id] || {};
      if (s.od !== null && c < s.od || s.do !== null && c > s.do) return false;
      return Object.keys(s.f).every(function (k) { return k === krome || !s.f[k].length || (d[k] || []).some(function (h) { return s.f[k].indexOf(h) > -1; }); });
    }
    function vyber(s) { return polozky.map(function (x) { return { x: x, vs: x.p.varianty.filter(function (v) { return sediV(v, s); }) }; }).filter(function (r) { return r.vs.length; }); }
    function text(k, h) { if (k === 'sedi') { var o = [].find.call(sedi.options, function (o) { return o.value === h; }); return 'Sedí na ' + (o ? o.text : h); } var b = boxy.find(function (b) { return b.name === k && b.value === h; }); return b ? b.dataset.text : h; }
    /* zapnuté filtry jako seznam „co – a jak bude vypadat stav bez toho“ */
    function aktivni() {
      var a = [];
      Object.keys(stav.f).forEach(function (k) { stav.f[k].forEach(function (h) { var b = kopie(stav); b.f[k].splice(b.f[k].indexOf(h), 1); a.push({ t: text(k, h), bez: b }); }); });
      if (stav.od !== null || stav.do !== null) { var c = kopie(stav); c.od = c.do = null; a.push({ t: stav.od === null ? 'Do ' + kc(stav.do) : stav.do === null ? 'Od ' + kc(stav.od) : kc(stav.od).replace(/\u00a0Kč$/, '') + '–' + kc(stav.do), bez: c }); }
      return a;
    }

    function zHashe() {
      var s = prazdny();
      hash().split('&').forEach(function (c) {
        var i = c.indexOf('='); if (i < 1) return; var k = c.slice(0, i), h = dekoduj(c.slice(i + 1));
        if (k === 'od' || k === 'do') s[k] = cislo(h);
        else if (k === 'razeni') { if ([].some.call(razeni.options, function (o) { return o.value === h; })) s.razeni = h; }
        else { var ok = h.split(',').filter(function (x, i, a) { return a.indexOf(x) === i && (k === 'sedi' ? sedi && [].some.call(sedi.options, function (o) { return x && o.value === x; }) : boxy.some(function (b) { return b.name === k && b.value === x; })); }); if (ok.length) s.f[k] = k === 'sedi' ? ok.slice(0, 1) : ok; }
      });
      srovnejCenu(s); return s;
    }
    function doHashe() {
      var c = Object.keys(stav.f).filter(function (k) { return stav.f[k].length; }).map(function (k) { return k + '=' + stav.f[k].join(','); });
      ['od', 'do'].forEach(function (k) { if (stav[k] !== null) c.push(k + '=' + stav[k]); }); if (stav.razeni) c.push('razeni=' + stav.razeni);
      piseHash(c.join('&'));
    }
    function cislo(t) { t = String(t).replace(/[^\d]/g, ''); return t ? Number(t) : null; }
    function srovnejCenu(s) { if (s.od !== null && s.do !== null && s.od > s.do) { var x = s.od; s.od = s.do; s.do = x; } }
    function format(n) { return n === null ? '' : kc(n).replace(/\u00a0Kč$/, ''); }

    function vykresli() {
      var r = vyber(stav), akt = aktivni(), ceny = [];
      /* ovládání podle stavu */
      boxy.forEach(function (b) {
        b.checked = (stav.f[b.name] || []).indexOf(b.value) > -1;
        var n = polozky.filter(function (x) { return x.p.varianty.some(function (v) { return ((data[v.id] || {})[b.name] || []).indexOf(b.value) > -1 && sediV(v, stav, b.name); }); }).length;
        b.closest('label').querySelector('[data-n]').textContent = n; b.disabled = !n && !b.checked;
      });
      polozky.forEach(function (x) { x.p.varianty.forEach(function (v) { ceny.push(O.cenaV(v)); }); });
      form.elements.od.value = format(stav.od); form.elements.do.value = format(stav.do);
      form.elements.od.placeholder = format(Math.min.apply(0, ceny)); form.elements.do.placeholder = format(Math.max.apply(0, ceny));
      razeni.value = stav.razeni; if (sedi) sedi.value = (stav.f.sedi || [''])[0] || '';
      /* pořadí */
      var c = function (q) { return Math.min.apply(0, q.vs.map(O.cenaV)); };
      r.sort({ nejlevnejsi: function (a, b) { return c(a) - c(b) || a.x.i - b.x.i; }, nejdrazsi: function (a, b) { return c(b) - c(a) || a.x.i - b.x.i; }, nazev: function (a, b) { return a.x.p.nazev.localeCompare(b.x.p.nazev, 'cs', { numeric: true }); } }[stav.razeni] || function (a, b) { return a.x.i - b.x.i; });
      li.forEach(function (l) { l.hidden = true; });
      r.forEach(function (q) {
        var l = q.x.li, im = l.querySelector('.karta-foto img'), s = obr(fotka(q.x.p, q.vs)), h = cena(q.vs), m = l.querySelector('.karta-cena');
        l.hidden = false; mrizka.appendChild(l); if (im.getAttribute('src') !== s) im.src = s; if (l._c !== h) { m.innerHTML = h; l._c = h; }
        prvky('.karta-foto,.karta-nazev a', l).forEach(function (a) { a.setAttribute('href', odkaz(q.x.p, q.vs)); });
      });
      mrizka.appendChild(dlazdice); dlazdice.hidden = akt.length > 0 || !!stav.razeni; mrizka.hidden = !r.length;
      /* počty, čipy, prázdno */
      $('kat-pocet').textContent = akt.length ? pocet(r.length, jed) + ' z\u00a0' + polozky.length : pocet(r.length, jed);
      hotovo.textContent = r.length ? 'Zobrazit ' + pocet(r.length, jed) : 'Nic neodpovídá'; hotovo.disabled = !r.length;
      prvky('[data-zrusit]', form).forEach(function (b) { b.disabled = !akt.length; });
      var na = document.querySelector('[data-aktivnich]'); na.hidden = !akt.length; na.innerHTML = '<span class="vh">, zapnuto </span>' + akt.length;
      cipy.hidden = !akt.length;
      cipy.innerHTML = akt.map(function (a, i) { return '<li><button type="button" data-cip="' + i + '"><span class="vh">Zrušit filtr </span>' + esc(a.t) + ikona('krizek') + '</button></li>'; }).join('') + (akt.length > 1 ? '<li><button type="button" class="cip-vse" data-zrusit>Zrušit všechny</button></li>' : '');
      nic.hidden = !!r.length;
      if (!r.length) {
        var jde = akt.map(function (a, i) { return { i: i, t: a.t, n: vyber(a.bez).length }; }).filter(function (a) { return a.n; });
        nic.innerHTML = '<h2>Takhle to nemáme</h2><p>' + (jde.length ? 'Kombinace filtrů nevyšla na nic. Stačí ubrat jeden z\u00a0nich:' : 'Kombinace filtrů nevyšla na nic a ubrat jeden nestačí.') + '</p>' + (jde.length ? '<ul>' + jde.map(function (a) { return '<li><button type="button" data-cip="' + a.i + '">Bez „' + esc(a.t) + '“ ' + (a.n > 1 && a.n < 5 ? 'zbývají ' : 'zbývá ') + pocet(a.n, jed) + '</button></li>'; }).join('') + '</ul>' : '') + '<button type="button" class="tl" data-zrusit>Zrušit všechny filtry</button>';
      }
    }
    function nastav(s) { stav = s; doHashe(); vykresli(); }
    function cenaZPole() { var s = kopie(stav); s.od = cislo(form.elements.od.value); s.do = cislo(form.elements.do.value); srovnejCenu(s); nastav(s); }

    form.addEventListener('change', function (e) {
      var b = e.target; if (b.type !== 'checkbox') return cenaZPole();
      var s = kopie(stav), a = s.f[b.name] || (s.f[b.name] = []), i = a.indexOf(b.value); if (b.checked && i < 0) a.push(b.value); if (!b.checked && i > -1) a.splice(i, 1); nastav(s);
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); cenaZPole(); if (dlg.open && !hotovo.disabled) dlg.close(); });
    razeni.addEventListener('change', function () { var s = kopie(stav); s.razeni = razeni.value; nastav(s); });
    if (sedi) { sedi.closest('.pole').hidden = false; sedi.addEventListener('change', function () { var s = kopie(stav); s.f.sedi = sedi.value ? [sedi.value] : []; nastav(s); }); }
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cip]'), z = e.target.closest('[data-zrusit]');
      if (b) { var i = +b.dataset.cip, a = aktivni()[i]; if (!a) return; nastav(a.bez); var d = prvky('[data-cip]', cipy); (d[Math.min(i, d.length - 1)] || $('kat-pocet')).focus({ preventScroll: true }); }
      else if (z) { var s = prazdny(); s.razeni = stav.razeni; nastav(s); (dlg.open ? hotovo : $('kat-pocet')).focus({ preventScroll: true }); }
    });
    /* tentýž formulář je na širokém displeji vedle seznamu, na úzkém v dialogu */
    var uzky = matchMedia('(max-width:900px)');
    function umisti() { if (dlg.open) dlg.close(); (uzky.matches ? dlg : aside).appendChild(form); aside.hidden = uzky.matches; otevrit.hidden = !uzky.matches; }
    uzky.addEventListener('change', umisti);
    otevrit.addEventListener('click', function () { dlg.showModal(); document.documentElement.classList.add('filtr-je'); form.querySelector('.filtr-telo').scrollTop = 0; });
    dlg.addEventListener('close', function () { document.documentElement.classList.remove('filtr-je'); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-filtr-zavrit]')) dlg.close(); });
    window.addEventListener('hashchange', function () { stav = zHashe(); vykresli(); });
    document.addEventListener('bilezbozi:akce', vykresli);
    kat.classList.add('ma-filtr'); razeni.closest('label').hidden = false; umisti(); stav = zHashe(); vykresli();
  }

  /* ================= hledání ================= */
  function hledani() {
    var q = $('hl-q'), box = $('hl-obsah'), poc = $('hl-pocet'), druhy = $('hl-druhy'), druh = '', cas;
    var KAT = [['pracky', 'Pračky a sušičky'], ['chlazeni', 'Chlazení'], ['mycky', 'Myčky'], ['vareni', 'Vaření a pečení'], ['male', 'Mikrovlnky'], ['rozbalene', 'Rozbalené']];
    var NAVRHY = ['pračka Bosch', 'sušička', 'lednice', 'myčka', 'sporák', 'mikrovlnka'];
    var slova = O.slova, podleKoncovek = O.podleKoncovek, volne = false;
    function najdi(t) {
      volne = false; var r = O.najdi(t), c = O.bezVaty(t);
      if (r.length || c.length < 2) return r;
      /* nic nesedí celé: vezmi zboží, které trefí nejvíc slov; vzácnější slovo váží víc než „pračka“ */
      var b = {}, m = 0; c.forEach(function (w) { if (w.length > 2) podleKoncovek([w]).forEach(function (p, i, a) { b[p.slug] = (b[p.slug] || 0) + 1 / a.length; m = Math.max(m, b[p.slug]); }); });
      volne = m > 0; return K.filter(function (p) { return m && b[p.slug] === m; });
    }
    function mysleli(t) { var m = O.preklep(t); return m ? '<p class="hl-mysleli">Nemysleli jste <a href="#' + encodeURIComponent(m) + '">' + esc(m) + '</a>?</p>' : ''; }
    function odkazy(a) { return '<ul class="hl-navrhy">' + a.map(function (n) { return '<li><a href="#' + encodeURIComponent(n) + '">' + esc(n) + '</a></li>'; }).join('') + '</ul>'; }
    function regaly() { return '<ul class="hl-regaly">' + KAT.map(function (k) { var p = K.filter(function (x) { return x.kat === k[0]; }); return p.length ? '<li><a href="' + k[0] + '.html"><img src="' + obr(p[0].foto) + '" width="400" height="400" alt=""><strong>' + k[1] + '</strong><span>' + pocet(p.length, 'produkt') + '</span></a></li>' : ''; }).join('') + '</ul>'; }
    function vykresli() {
      var t = q.value.trim(), r = t ? najdi(t) : [], i = t ? O.stranky(t) : [], navrhy = NAVRHY.filter(function (n) { return O.hledej(n).length; });
      document.title = (t ? t + ' – hledání' : 'Hledání') + ' | Elektrodům';
      var maji = KAT.map(function (k) { return [k[0], k[1], r.filter(function (p) { return p.kat === k[0]; }).length]; }).filter(function (k) { return k[2]; });
      if (!maji.some(function (k) { return k[0] === druh; })) druh = '';
      druhy.hidden = maji.length < 2;
      var f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.druh : null;
      druhy.innerHTML = maji.length < 2 ? '' : [['', 'Všechno', r.length]].concat(maji).map(function (k) { return '<button type="button" data-druh="' + k[0] + '" aria-pressed="' + (k[0] === druh) + '">' + k[1] + ' ' + k[2] + '</button>'; }).join('');
      if (f != null) { var b = druhy.querySelector('[data-druh="' + f + '"]'); if (b) b.focus(); }
      var vid = druh ? r.filter(function (p) { return p.kat === druh; }) : r;
      poc.textContent = !t ? '' : r.length ? (volne ? 'Přesně „' + t + '“ nemáme. Nejblíž: ' + pocet(vid.length, 'vysledek') : '„' + t + '“: ' + pocet(vid.length, 'vysledek')) : i.length ? 'Ve zboží nic, ale máme k\u00a0tomu stránku.' : '„' + t + '“ nemáme.';
      var h = i.length ? '<ul class="hl-info">' + i.map(function (x) { return '<li><a class="odkaz" href="' + x[0] + '">' + x[1] + '</a></li>'; }).join('') + '</ul>' : '';
      if (vid.length) h += (volne ? mysleli(t) : '') + '<ul class="mrizka">' + vid.map(function (p) { return '<li>' + karta(p, 'h2', O.variantyK(p, t)) + '</li>'; }).join('') + '</ul>';
      else if (t) { h += '<div class="hl-nic">' + mysleli(t) + (i.length ? '' : '<h2>Zkuste to jinak</h2><p>Stačí značka nebo druh spotřebiče, třeba:</p>' + odkazy(navrhy)) + '</div>' + (i.length ? '' : regaly()); }
      else h += '<div class="hl-nic"><h2>Pište, jak vás napadne</h2><p>„Pračka LG“ nebo „vestavná trouba“ úplně stačí. Háčky a\u00a0čárky klidně vynechte.</p>' + odkazy(navrhy) + '</div>' + regaly();
      box.innerHTML = h; O.obnov();
    }
    function zHashe() { var h = dekoduj(hash()).trim().slice(0, 80); if (h === 'obsah') h = ''; if (q.value.trim() !== h) q.value = h; druh = ''; vykresli(); }
    q.addEventListener('input', function () { clearTimeout(cas); cas = setTimeout(function () { piseHash(encodeURIComponent(q.value.trim())); druh = ''; vykresli(); }, 160); });
    $('hl-form').addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(cas); piseHash(encodeURIComponent(q.value.trim())); vykresli(); if (q.value.trim()) poc.focus({ preventScroll: true }); });
    druhy.addEventListener('click', function (e) { var b = e.target.closest('[data-druh]'); if (b) { druh = b.dataset.druh; vykresli(); } });
    window.addEventListener('hashchange', function () { var d = $('hledani'); if (d && d.open) d.close(); zHashe(); scrollTo(0, 0); });
    document.addEventListener('bilezbozi:akce', vykresli);
    zHashe(); if (!q.value && matchMedia('(pointer:fine)').matches) q.focus();
  }

  /* ================= oblíbené ================= */
  function oblibene() {
    var box = $('ob-obsah'), uvod = $('ob-uvod');
    function vykresli() {
      var a = O.oblibene.vse().map(podle), akt = document.activeElement, i = akt && akt.closest ? prvky('.ob-mrizka>li', box).indexOf(akt.closest('.ob-mrizka>li')) : -1;
      uvod.textContent = a.length ? pocet(a.length, 'vec') + ' na později. Seznam si pamatuje jen tenhle prohlížeč.' : '';
      box.innerHTML = a.length ? '<ul class="mrizka ob-mrizka">' + a.map(function (p) {
        var v = p.varianty.length === 1 && p.varianty[0];
        return '<li>' + karta(p) + (v ? '<button type="button" class="tl ob-akce" data-do-kosiku="' + esc(v.id) + '">Do košíku<span class="vh">: ' + esc(p.nazev) + '</span></button>' : '<a class="tl tl-obrys ob-akce" href="' + p.url + '">Vybrat variantu<span class="vh">: ' + esc(p.nazev) + '</span></a>') + '</li>';
      }).join('') + '</ul>' : '<div class="ob-nic plocha-sv"><div><h2>Zatím tu nic neleží</h2><p>Klepněte na srdíčko u\u00a0spotřebiče a\u00a0najdete ho tady. Bez přihlašování, bez e-mailu.</p><p class="ob-nic-tl"><a class="tl" href="pracky.html">Pračky a sušičky</a><a class="tl tl-obrys" href="chlazeni.html">Chlazení</a></p></div>' + ikona('srdce') + '</div>';
      O.obnov();
      if (i > -1) { var d = prvky('.karta-srdce', box); (d[Math.min(i, d.length - 1)] || $('ob-h')).focus({ preventScroll: true }); }
    }
    document.addEventListener('bilezbozi:oblibene', vykresli); vykresli();
  }
})();
