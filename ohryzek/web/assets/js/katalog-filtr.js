/* Katalog: filtry, hledání, oblíbené a porovnání. Stav filtrů a dotaz žijí v #hash. */
(function () {
  'use strict';
  var O = window.Ohryzek, K = O.katalog, esc = O.esc, kc = O.kc, $ = function (i) { return document.getElementById(i); };
  var IK = {
    srdce: '<path d="M12 20.3 4.6 13a4.7 4.7 0 0 1 6.6-6.7l.8.8.8-.8a4.7 4.7 0 0 1 6.6 6.7L12 20.3Z"/>',
    krizek: '<path d="m5 5 14 14M19 5 5 19"/>', fajfka: '<path d="m4 12.5 5 5L20 6.5"/>', vahy: '<path d="M12 4v16M7 20h10M5 7h14M5 7l-2.5 6h5L5 7Zm14 0-2.5 6h5L19 7Z"/>'
  };
  function ikona(n) { return '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true">' + IK[n] + '</svg>'; }
  function podle(s) { return K.find(function (p) { return p.slug === s; }); }
  function obr(i, v) { return 'assets/img/' + i + '-' + (v || 400) + '.webp'; }
  var JED = { telefon: ['telefon', 'telefony', 'telefonů'], produkt: ['produkt', 'produkty', 'produktů'], vysledek: ['výsledek', 'výsledky', 'výsledků'], vec: ['věc', 'věci', 'věcí'] };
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
  if ($('po-obsah')) porovnani();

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
    document.addEventListener('ohryzek:akce', vykresli);
    kat.classList.add('ma-filtr'); razeni.closest('label').hidden = false; umisti(); stav = zHashe(); vykresli();
  }

  /* ================= hledání ================= */
  function hledani() {
    var q = $('hl-q'), box = $('hl-obsah'), poc = $('hl-pocet'), druhy = $('hl-druhy'), druh = '', cas;
    var KAT = [['iphony', 'iPhony'], ['zanovni', 'Zánovní'], ['prislusenstvi', 'Příslušenství']];
    var NAVRHY = ['iPhone 17 Pro', 'iPhone Air', 'kryt 17 Pro', 'nabíječka', 'AirTag', 'powerbanka', 'sklo'];
    var slova = O.slova, podleKoncovek = O.podleKoncovek, volne = false;
    function najdi(t) {
      volne = false; var r = O.najdi(t), c = O.bezVaty(t);
      if (r.length || c.length < 2) return r;
      /* nic nesedí celé: vezmi zboží, které trefí nejvíc slov; vzácnější slovo váží víc než „iphone“ */
      var b = {}, m = 0; c.forEach(function (w) { if (w.length > 2) podleKoncovek([w]).forEach(function (p, i, a) { b[p.slug] = (b[p.slug] || 0) + 1 / a.length; m = Math.max(m, b[p.slug]); }); });
      volne = m > 0; return K.filter(function (p) { return m && b[p.slug] === m; });
    }
    function mysleli(t) { var m = O.preklep(t); return m ? '<p class="hl-mysleli">Nemysleli jste <a href="#' + encodeURIComponent(m) + '">' + esc(m) + '</a>?</p>' : ''; }
    /* kryt nebo sklo na telefon, na který ho nemáme: napíše to rovnou, místo aby nabídlo kryt na jiný */
    function nesedi(t, r) {
      var m = O.hledana(t).match(/\b(1[1-9]|x[sr]?|se)( ?e| ?plus)?( pro max| pro)?\b/), druh = /kryt|obal|pouzdr|skl[oa]|foli/.exec(O.hledana(t)); if (!m || !druh || !volne) return '';
      var model = 'iphone ' + m[0].trim(); return r.some(function (p) { return p.kat === 'prislusenstvi' && O.hledana(p.nazev + ' ' + p.varianty.map(function (v) { return v.o1; }).join(' ')).indexOf(m[0].trim()) > -1; }) ? '' : (/skl|foli/.test(druh[0]) ? 'Sklo' : 'Kryt') + ' na iPhone\u00a0' + model.slice(7).replace(/pro/, 'Pro').replace(/max/, 'Max').replace(/plus/, 'Plus') + ' nemáme. Tyhle jsou na jiné modely, zkontrolujte si je před koupí.';
    }
    /* „17 Pro oranžová“ ukáže na kartě oranžovou variantu */
    function odkazy(a) { return '<ul class="hl-navrhy">' + a.map(function (n) { return '<li><a href="#' + encodeURIComponent(n) + '">' + esc(n) + '</a></li>'; }).join('') + '</ul>'; }
    function regaly() { return '<ul class="hl-regaly">' + KAT.map(function (k) { var p = K.filter(function (x) { return x.kat === k[0]; }); return p.length ? '<li><a href="' + k[0] + '.html"><img src="' + obr(k[0] === 'prislusenstvi' ? p[p.length > 4 ? 4 : 0].foto : p[0].foto) + '" width="400" height="400" alt=""><strong>' + k[1] + '</strong><span>' + pocet(p.length, k[0] === 'prislusenstvi' ? 'produkt' : 'telefon') + '</span></a></li>' : ''; }).join('') + '</ul>'; }
    function vykresli() {
      var t = q.value.trim(), r = t ? najdi(t) : [], i = t ? O.stranky(t) : [], navrhy = NAVRHY.filter(function (n) { return O.hledej(n).length; });
      document.title = (t ? t + ' – hledání' : 'Hledání') + ' | Ohryzek';
      var maji = KAT.map(function (k) { return [k[0], k[1], r.filter(function (p) { return p.kat === k[0]; }).length]; }).filter(function (k) { return k[2]; });
      if (!maji.some(function (k) { return k[0] === druh; })) druh = '';
      druhy.hidden = maji.length < 2;
      var f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.druh : null;
      druhy.innerHTML = maji.length < 2 ? '' : [['', 'Všechno', r.length]].concat(maji).map(function (k) { return '<button type="button" data-druh="' + k[0] + '" aria-pressed="' + (k[0] === druh) + '">' + k[1] + ' ' + k[2] + '</button>'; }).join('');
      if (f != null) { var b = druhy.querySelector('[data-druh="' + f + '"]'); if (b) b.focus(); }
      var vid = druh ? r.filter(function (p) { return p.kat === druh; }) : r;
      poc.textContent = !t ? '' : r.length ? (volne ? 'Přesně „' + t + '“ nemáme. Nejblíž: ' + pocet(vid.length, 'vysledek') : '„' + t + '“: ' + pocet(vid.length, 'vysledek')) : i.length ? 'Ve zboží nic, ale máme k\u00a0tomu stránku.' : '„' + t + '“ nemáme.';
      var h = i.length ? '<ul class="hl-info">' + i.map(function (x) { return '<li><a class="odkaz" href="' + x[0] + '">' + x[1] + '</a></li>'; }).join('') + '</ul>' : '';
      if (vid.length) h += (volne ? mysleli(t) : '') + (nesedi(t, vid) ? '<p class="hl-mysleli">' + nesedi(t, vid) + '</p>' : '') + '<ul class="mrizka">' + vid.map(function (p) { return '<li>' + karta(p, 'h2', O.variantyK(p, t)) + '</li>'; }).join('') + '</ul>';
      else if (t) { h += '<div class="hl-nic">' + mysleli(t) + (i.length ? '' : '<h2>Zkuste to jinak</h2><p>Stačí model nebo druh věci, třeba:</p>' + odkazy(navrhy)) + '</div>' + (i.length ? '' : regaly()); }
      else h += '<div class="hl-nic"><h2>Pište, jak vás napadne</h2><p>„Kryt 17 Pro“ nebo „kabel 2\u00a0m“ úplně stačí. Háčky a\u00a0čárky klidně vynechte.</p>' + odkazy(navrhy) + '</div>' + regaly();
      box.innerHTML = h; O.obnov();
    }
    function zHashe() { var h = dekoduj(hash()).trim().slice(0, 80); if (h === 'obsah') h = ''; if (q.value.trim() !== h) q.value = h; druh = ''; vykresli(); }
    q.addEventListener('input', function () { clearTimeout(cas); cas = setTimeout(function () { piseHash(encodeURIComponent(q.value.trim())); druh = ''; vykresli(); }, 160); });
    $('hl-form').addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(cas); piseHash(encodeURIComponent(q.value.trim())); vykresli(); if (q.value.trim()) poc.focus({ preventScroll: true }); });
    druhy.addEventListener('click', function (e) { var b = e.target.closest('[data-druh]'); if (b) { druh = b.dataset.druh; vykresli(); } });
    window.addEventListener('hashchange', function () { var d = $('hledani'); if (d && d.open) d.close(); zHashe(); scrollTo(0, 0); });
    document.addEventListener('ohryzek:akce', vykresli);
    zHashe(); if (!q.value && matchMedia('(pointer:fine)').matches) q.focus();
  }

  /* ================= oblíbené ================= */
  function oblibene() {
    var box = $('ob-obsah'), por = $('ob-porovnat'), uvod = $('ob-uvod');
    function telefony(a) { return a.filter(function (p) { return p.kat !== 'prislusenstvi'; }); }
    function vykresli() {
      var a = O.oblibene.vse().map(podle), akt = document.activeElement, i = akt && akt.closest ? prvky('.ob-mrizka>li', box).indexOf(akt.closest('.ob-mrizka>li')) : -1;
      por.hidden = telefony(a).length < 2; por.textContent = telefony(a).length > 4 ? 'Porovnat první čtyři telefony' : 'Porovnat telefony';
      uvod.textContent = a.length ? pocet(a.length, 'vec') + ' na později. Seznam si pamatuje jen tenhle prohlížeč.' : '';
      box.innerHTML = a.length ? '<ul class="mrizka ob-mrizka">' + a.map(function (p) {
        var v = p.varianty.length === 1 && p.varianty[0];
        return '<li>' + karta(p) + (v ? '<button type="button" class="tl ob-akce" data-do-kosiku="' + esc(v.id) + '">Do košíku<span class="vh">: ' + esc(p.nazev) + '</span></button>' : '<a class="tl tl-obrys ob-akce" href="' + p.url + '">Vybrat variantu<span class="vh">: ' + esc(p.nazev) + '</span></a>') + '</li>';
      }).join('') + '</ul>' : '<div class="ob-nic plocha-sv"><div><h2>Zatím tu nic neleží</h2><p>Klepněte na srdíčko u\u00a0telefonu nebo krytu a\u00a0najdete ho tady. Bez přihlašování, bez e-mailu.</p><p class="ob-nic-tl"><a class="tl" href="iphony.html">Prohlédnout iPhony</a><a class="tl tl-obrys" href="prislusenstvi.html">Příslušenství</a></p></div>' + ikona('srdce') + '</div>';
      O.obnov();
      if (i > -1) { var d = prvky('.karta-srdce', box); (d[Math.min(i, d.length - 1)] || $('ob-h')).focus({ preventScroll: true }); }
    }
    por.addEventListener('click', function () { O.pis('srovnani', telefony(O.oblibene.vse().map(podle)).slice(0, 4).map(function (p) { return p.slug; })); location.href = 'porovnani.html'; });
    document.addEventListener('ohryzek:oblibene', vykresli); vykresli();
  }

  /* ================= porovnání ================= */
  function porovnani() {
    var box = $('po-obsah'), form = $('po-pridat'), sel = $('po-vyber'), volby = $('po-volby'), uvod = $('po-uvod'), rozd = $('po-rozdily'), stej = $('po-stejne');
    var PARY = [['iphone-17', 'iphone-17-pro'], ['iphone-air', 'iphone-17'], ['iphone-17-pro-max', 'iphone-18-pro-max']];
    var RADKY = [['displej', 'Displej'], ['cip', 'Čip'], ['fotoaparat', 'Fotoaparát'], ['vydrz', 'Výdrž'], ['hmotnost', 'Hmotnost'], ['rozmery', 'Rozměry'], ['konektor', 'Konektor'], ['odolnost', 'Odolnost']];
    function barvy(p) { var h = {}; p.varianty.forEach(function (v) { h[v.o2] = v.hex; }); return '<ul class="po-barvy">' + Object.keys(h).map(function (b) { return '<li><i style="--b:' + h[b] + '"></i>' + esc(b) + '</li>'; }).join('') + '</ul>'; }
    /* zánovní mají v o1 stav i úložiště: „Běžné stopy · 256 GB“ */
    function bezOpak(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }).join(', '); }
    function uloziste(p) { return bezOpak(p.varianty.map(function (v) { var m = v.o1.match(/(\d+)\s*([GT]B)/); return m ? m[1] + '\u00a0' + m[2] : v.o1; })); }
    function stavy(p) { return p.kat === 'iphony' ? 'Nový' : bezOpak(p.varianty.map(function (v) { return v.o1.replace(/\d+\s*[GT]B/, '').replace(/^[\s·,–-]+|[\s·,–-]+$/g, ''); })) || 'Zánovní'; }
    function radky(a) {
      var r = [
        { t: 'Cena', k: a.map(function (p) { return O.cenaV(min(p.varianty)); }), h: a.map(function (p) { return cena(p.varianty) + '<a class="tl po-detail" href="' + p.url + '">Vybrat<span class="vh"> ' + esc(p.nazev) + '</span></a>'; }), vzdy: true },
        { t: 'Stav', k: a.map(stavy) },
        { t: 'Úložiště', k: a.map(uloziste) },
        { t: 'Barvy', k: a.map(function (p) { return bezOpak(p.varianty.map(function (v) { return v.o2; })); }), h: a.map(barvy) }
      ];
      if (a.every(function (p) { return p.kat === 'iphony'; })) r.splice(1, 1);
      r.forEach(function (x) { x.h = x.h || x.k.map(esc); });
      RADKY.forEach(function (x) { var k = a.map(function (p) { return (p.srovnani || {})[x[0]] || ''; }); if (k.some(Boolean)) r.push({ t: x[1], k: k, h: k.map(function (y) { return y ? esc(y).replace(/(\d) (?=(Mpx|Hz|mm|g|m|h|hodin|minut)\b)/g, '$1\u00a0') : '<span class="po-neni">neuvádíme</span>'; }) }); });
      r.forEach(function (x) { x.jine = x.k.some(function (y) { return String(y).trim() !== String(x.k[0]).trim(); }); });
      return r;
    }
    function vykresli() {
      var a = O.srovnani.vse().map(podle), n = a.length, posun = box.querySelector('.po-tab') ? box.querySelector('.po-tab').scrollLeft : 0;
      form.hidden = n >= 4; volby.hidden = !n;
      [].forEach.call(sel.options, function (o) { o.hidden = o.disabled = !!o.value && a.some(function (p) { return p.slug === o.value; }); }); sel.value = '';
      rozd.disabled = stej.disabled = n < 2; rozd.closest('label').hidden = stej.closest('label').hidden = n < 2;
      uvod.textContent = !n ? 'Vedle sebe se vejdou až čtyři.' : n === 1 ? 'Máte tu jeden. Přidejte k\u00a0němu aspoň druhý, ať je co srovnávat.' : n === 4 ? 'Čtyři telefony, víc se jich vedle sebe nevejde.' : pocet(n, 'telefon') + ' vedle sebe, ' + (n === 3 ? 'jeden se ještě vejde.' : 'dva se ještě vejdou.');
      if (!n) {
        if (!PARY.some(function (d) { return d.every(podle); })) { box.innerHTML = '<div class="po-nic plocha-sv"><h2>Vyberte si telefony</h2><p>Model přidáte nahoře v\u00a0seznamu.</p></div>'; return; }
        box.innerHTML = '<div class="po-nic plocha-sv"><h2>Začněte třeba touhle dvojicí</h2><p>Nebo si nahoře vyberte vlastní.</p><ul>' + PARY.filter(function (d) { return d.every(podle); }).map(function (d) { var x = d.map(podle); return '<li><button type="button" data-par="' + d.join() + '"><span class="po-par">' + x.map(function (p) { return '<img src="' + obr(p.foto) + '" width="400" height="485" alt="">'; }).join('') + '</span><strong>' + esc(x[0].nazev) + '<br>a\u00a0' + esc(x[1].nazev) + '</strong></button></li>'; }).join('') + '</ul></div>'; return;
      }
      var r = radky(a), skryt = n > 1 && stej.checked, vid = r.filter(function (x) { return !skryt || x.jine || x.vzdy; });
      box.innerHTML = '<div class="po-tab" tabindex="0" role="region" aria-label="Tabulka porovnání, posouvá se do stran"><table class="po-t' + (n > 1 && rozd.checked ? ' po-zvyraznit' : '') + '" style="--n:' + n + '"><caption class="vh">Porovnání: ' + esc(a.map(function (p) { return p.nazev; }).join(', ')) + '</caption><thead><tr><td class="po-roh"></td>' +
        a.map(function (p) { return '<th scope="col"><div class="po-foto"><img src="' + obr(p.foto) + '" width="400" height="485" alt=""></div><a href="' + p.url + '">' + esc(p.nazev) + '</a>' + '<button type="button" class="po-pryc" data-pryc="' + p.slug + '" aria-label="Odebrat ' + esc(p.nazev) + ' z porovnání">' + ikona('krizek') + '</button></th>'; }).join('') + '</tr></thead><tbody>' +
        vid.map(function (x) { return '<tr' + (x.jine ? ' class="po-jine"' : '') + '><th scope="row">' + esc(x.t) + (x.jine && n > 1 ? '<span class="vh"> (liší se)</span>' : '') + '</th>' + x.h.map(function (h) { return '<td>' + h + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
        (skryt && vid.length < r.length ? '<p class="poznamka">Skryto, protože to mají stejné: ' + r.filter(function (x) { return vid.indexOf(x) < 0; }).map(function (x) { return esc(x.t.toLowerCase()); }).join(', ') + '.</p>' : '');
      box.querySelector('.po-tab').scrollLeft = posun;
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pryc]'), d = e.target.closest('[data-par]');
      if (b) { var i = prvky('[data-pryc]', box).indexOf(b); O.srovnani.prepni(b.dataset.pryc); var z = prvky('[data-pryc]', box); (z[Math.min(i, z.length - 1)] || $('po-h')).focus({ preventScroll: true }); }
      if (d) { O.pis('srovnani', d.dataset.par.split(',')); $('po-h').focus({ preventScroll: true }); }
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); if (!sel.value) { sel.focus(); return; } O.srovnani.prepni(sel.value); var t = box.querySelector('.po-tab'); if (t) t.scrollLeft = t.scrollWidth; if (form.hidden) $('po-h').focus({ preventScroll: true }); else sel.focus(); });
    $('po-vymazat').addEventListener('click', function () { O.pis('srovnani', []); $('po-h').focus({ preventScroll: true }); });
    rozd.addEventListener('change', vykresli); stej.addEventListener('change', vykresli);
    document.addEventListener('ohryzek:srovnani', vykresli); document.addEventListener('ohryzek:akce', vykresli); vykresli();
  }
})();
