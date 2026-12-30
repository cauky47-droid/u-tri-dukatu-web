/* Společné chování: košík, oblíbené, porovnání, akce, hledání. Vše zůstává jen v prohlížeči. */
(function () {
  'use strict';
  var pamet = {}, neuklada = false;
  try { localStorage.setItem('zkouska', '1'); localStorage.removeItem('zkouska'); } catch (e) { neuklada = true; }
  function cti(k, d) { try { var x = localStorage.getItem('bilezbozi.' + k); return x ? JSON.parse(x) : (k in pamet ? pamet[k] : d); } catch (e) { return k in pamet ? pamet[k] : d; } }
  function pis(k, v) { pamet[k] = v; try { localStorage.setItem('bilezbozi.' + k, JSON.stringify(v)); } catch (e) { neuklada = true; } document.dispatchEvent(new CustomEvent('bilezbozi:' + k)); obnovPocty(); }
  var K = window.KATALOG || [], O = window.OBCHOD || {}, html = document.documentElement;
  var varianty = Object.create(null); K.forEach(function (p) { p.varianty.forEach(function (v) { varianty[v.id] = { p: p, v: v }; }); });
  function kc(n) { return Number(n).toLocaleString('cs-CZ').replace(/\s/g, '\u00a0') + '\u00a0Kč'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function akceBezi() { return html.dataset.akce === 'on'; }
  function cenaV(v) { return akceBezi() ? v.akce : v.cena; }
  function bezDia(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  var kosik = {
    /* uložená data mohla vzniknout ve starší verzi nebo je někdo přepsal: celé kusy, nejvýš sklad, každá varianta jednou */
    vse: function () {
      var k = cti('kosik', []), je = Object.create(null);
      return (Array.isArray(k) ? k : []).map(function (r) { var x = r && typeof r.id === 'string' && varianty[r.id]; return x ? { id: r.id, ks: Math.min(Math.floor(Number(r.ks)) || 0, x.v.sklad) } : null; })
        .filter(function (r) { if (!r || r.ks < 1 || je[r.id]) return false; return (je[r.id] = true); });
    },
    radky: function () { return kosik.vse().map(function (r) { var x = varianty[r.id]; return { id: r.id, ks: r.ks, p: x.p, v: x.v, cena: cenaV(x.v), celkem: cenaV(x.v) * r.ks }; }); },
    pocet: function () { return kosik.vse().reduce(function (a, r) { return a + r.ks; }, 0); },
    soucet: function () { return kosik.radky().reduce(function (a, r) { return a + r.celkem; }, 0); },
    /* vrací skutečně nastavený počet (omezený skladem) */
    nastav: function (id, ks) { var x = varianty[id]; if (!x) return 0; ks = Math.max(0, Math.min(Math.floor(ks) || 0, x.v.sklad)); var k = kosik.vse(), r = k.find(function (a) { return a.id === id; }); if (r) r.ks = ks; else if (ks) k.push({ id: id, ks: ks }); pis('kosik', k.filter(function (a) { return a.ks > 0; })); return ks; },
    pridej: function (id, ks) { var r = kosik.vse().find(function (a) { return a.id === id; }), m = r ? r.ks : 0, x = kosik.nastav(id, m + (ks || 1)) - m; if (x > 0) document.dispatchEvent(new CustomEvent('bilezbozi:pridano')); return x; },
    odeber: function (id) { kosik.nastav(id, 0); }, vyprazdni: function () { pis('kosik', []); }
  };
  function seznam(k, max) {
    return { vse: function () { var s = cti(k, []); s = (Array.isArray(s) ? s : []).filter(function (x, i, a) { return a.indexOf(x) === i && K.some(function (p) { return p.slug === x; }); }); return max ? s.slice(0, max) : s; }, ma: function (s) { return this.vse().indexOf(s) > -1; },
      prepni: function (s) { var a = this.vse(), i = a.indexOf(s); if (i > -1) a.splice(i, 1); else { if (max && a.length >= max) return null; a.push(s); } pis(k, a); return i < 0; } };
  }
  var oblibene = seznam('oblibene'), srovnani = seznam('srovnani', 4);

  /* viditelná hláška; čtečkám ji hlásí trvale přítomný odstavec, protože schovaný prvek se neoznámí */
  var hl = document.getElementById('hlaska'), hlHlas = document.getElementById('hlaska-hlas'), hlT;
  var NEUKLADA = 'Prohlížeč nedovolí ukládat data, košík proto po přechodu na jinou stránku zmizí.';
  function hlaska(text, odkaz) {
    if (neuklada && odkaz && odkaz[1] === 'kosik.html') { text += ' ' + NEUKLADA; odkaz = null; }
    hl.innerHTML = '<p>' + esc(text) + '</p>' + (odkaz ? '<a href="' + esc(odkaz[1]) + '">' + esc(odkaz[0]) + '</a>' : '');
    hlHlas.textContent = ''; setTimeout(function () { hlHlas.textContent = text; }, 60);
    hl.classList.add('je'); schovej();
  }
  function schovej() { clearTimeout(hlT); hlT = setTimeout(function () { if (hl.matches(':hover') || hl.contains(document.activeElement)) schovej(); else hl.classList.remove('je'); }, neuklada ? 9000 : 5000); }
  var POPISY = { kosik: ['Košík', '\u00a0ks'], oblibene: ['Oblíbené', ''], srovnani: ['Porovnání', ''] };
  function obnovPocty() {
    var u = cti('ucet', null), jeU = !!(u && u.prihlasen === true); html.classList.toggle('prihlasen', jeU);
    var ibU = document.querySelector('.ib-ucet'); if (ibU) ibU.setAttribute('aria-label', jeU ? 'Můj účet, přihlášeno' : 'Můj účet, přihlášení a registrace');
    var n = { kosik: kosik.pocet(), oblibene: oblibene.vse().length, srovnani: srovnani.vse().length };
    document.querySelectorAll('[data-pocet]').forEach(function (b) { var x = n[b.dataset.pocet]; b.textContent = x; b.hidden = !x; var o = b.closest('a'), t = POPISY[b.dataset.pocet]; o.setAttribute('aria-label', x ? t[0] + ', ' + x + t[1] : t[0]); });
    document.querySelectorAll('[data-oblibit]').forEach(function (b) { b.setAttribute('aria-pressed', oblibene.ma(b.dataset.oblibit)); });
    document.querySelectorAll('[data-srovnat]').forEach(function (b) { b.setAttribute('aria-pressed', srovnani.ma(b.dataset.srovnat)); });
  }
  function nazev(s) { var p = K.find(function (x) { return x.slug === s; }); return p ? p.nazev : ''; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-oblibit]'); if (b) { hlaska(nazev(b.dataset.oblibit) + (oblibene.prepni(b.dataset.oblibit) ? ' máte v oblíbených.' : ' už v oblíbených není.'), ['Zobrazit oblíbené', 'oblibene.html']); return; }
    b = e.target.closest('[data-srovnat]'); if (b) { var r = srovnani.prepni(b.dataset.srovnat); hlaska(r === null ? 'Porovnat jde nejvýš čtyři spotřebiče najednou.' : nazev(b.dataset.srovnat) + (r ? ' přidán do porovnání.' : ' odebrán z porovnání.'), ['Otevřít porovnání', 'porovnani.html']); return; }
    b = e.target.closest('[data-do-kosiku]'); if (b) { var id = b.dataset.doKosiku, x = varianty[id], n = kosik.pridej(id, Number(b.dataset.ks) || 1); hlaska(n ? x.p.nazev + ' je v košíku.' : 'Víc kusů už skladem nemáme.', ['Přejít do košíku', 'kosik.html']); }
  });

  /* akce */
  var sel = document.getElementById('nahled-cen') || { value: 'auto', addEventListener: function () {} };
  function stavAkce() { var r = 'auto'; try { r = sessionStorage.getItem('bilezbozi.akce') || 'auto'; } catch (e) {} return r; }
  function pouzijAkci(r) {
    var t = Date.now(), ma = O.ostry || O.bezAkce ? 'off' : r === 'auto' ? (t >= Date.parse(O.akce.od) && t <= Date.parse(O.akce.do) ? 'on' : 'off') : r;
    if (html.dataset.akce === ma) return;
    html.dataset.akce = ma; document.dispatchEvent(new CustomEvent('bilezbozi:akce'));
  }
  function srovnejAkci() { sel.value = stavAkce(); pouzijAkci(sel.value); }
  sel.value = stavAkce(); sel.addEventListener('change', function () { try { sessionStorage.setItem('bilezbozi.akce', sel.value); } catch (e) {} pouzijAkci(sel.value); });
  /* návrat tlačítkem zpět a stránka otevřená přes půlnoc */
  document.addEventListener('visibilitychange', function () { if (!document.hidden && sel.value === 'auto') pouzijAkci('auto'); });
  window.addEventListener('pageshow', function (e) {
    srovnejAkci(); if (!e.persisted) return;
    obnovPocty(); ['oblibene', 'srovnani'].forEach(function (k) { document.dispatchEvent(new CustomEvent('bilezbozi:' + k)); });
  });

  /* menu */
  var mb = document.querySelector('[data-menu]');
  function jeMenu() { return mb.getAttribute('aria-expanded') === 'true'; }
  function menu(o) { document.body.classList.toggle('menu-je', o); mb.setAttribute('aria-expanded', o); if (o) document.querySelector('#nav a').focus({ preventScroll: true }); }
  mb.addEventListener('click', function () { menu(!jeMenu()); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && jeMenu()) { menu(false); mb.focus(); } });
  ['focusin', 'click'].forEach(function (u) { document.addEventListener(u, function (e) { if (jeMenu() && !e.target.closest('.hlavicka')) menu(false); }); });

  /* „Přeskočit na obsah“ nesmí přepsat #hash, stránky v něm mají filtr nebo variantu */
  document.querySelector('.preskocit').addEventListener('click', function (e) { var m = document.getElementById('obsah'); e.preventDefault(); m.tabIndex = -1; m.focus({ preventScroll: true }); m.scrollIntoView(); });

  /* hledání */
  /* „1 tb“ a „1TB“ je totéž, stejně jako „modrý“ a „modrá“ */
  function hledana(t) { return bezDia(t).replace(/(\d)\s+(?=(?:gb|tb|w|mah)(?![a-z]))/g, '$1'); }
  var kmeny;
  function barva(w) {
    if (!kmeny) { kmeny = {}; K.forEach(function (p) { p.varianty.forEach(function (v) { bezDia(v.o2).split(/[^a-z]+/).forEach(function (x) { if (x.length > 3) kmeny[x.replace(/[aeiy]$/, '')] = 1; }); }); }); }
    var k = w.replace(/(eho|emu|ych|ymi|ou|ym|[aeiy])$/, ''); return kmeny[k] ? k : '';
  }
  /* sedí slovo na text? barva jen od začátku slova, aby „bílý“ nenašlo mobil */
  function jeV(t, w) { var b = barva(w); return b ? (' ' + t).indexOf(' ' + b) > -1 : t.indexOf(w) > -1; }
  function variantyK(p, t) { var s = slova(t), b = p.varianty.map(function (v) { var x = hledana(v.o1 + ' ' + v.o2); return s.filter(function (w) { return jeV(x, w); }).length; }), m = Math.max.apply(0, b); return p.varianty.filter(function (v, i) { return b[i] === m; }); }
  function hledej(q) { var s = hledana(q).split(/\s+/).filter(Boolean); if (!s.length) return []; return K.map(function (p) { var n = hledana(p.nazev + ' ' + p.znacka), t = n + ' ' + hledana(p.claim + ' ' + (p.hledat || '') + ' ' + p.varianty.map(function (v) { return v.o1 + ' ' + v.o2; }).join(' ')); return { p: p, b: s.every(function (w) { return jeV(t, w); }) ? s.reduce(function (a, w) { return a + (n.indexOf(w) > -1 ? 3 : 1); }, 0) + (p.kat === 'rozbalene' ? 0 : 1) + (bezDia(p.nazev).replace(/\s+/g, ' ') === s.join(' ') ? 10 : 0) : 0 }; }).filter(function (x) { return x.b; }).sort(function (a, b) { return b.b - a.b; }).map(function (x) { return x.p; }); }
  /* když přesný dotaz nic nenajde, zkusí ho bez vaty a bez koncovek: kryty → kryt, nabíječku → nabíječ */
  var VATA = ['na', 'pro', 'k', 'ke', 's', 'se', 'z', 'do', 'a', 'od', 'v', 've', 'i'];
  function slova(t) { return hledana(t).split(/[^a-z0-9]+/).filter(Boolean); }
  function bezVaty(t) { return slova(t).filter(function (w) { return VATA.indexOf(w) < 0; }); }
  function podleKoncovek(s) { var r = hledej(s.join(' ')), n = 0; while (!r.length && n++ < 2) r = hledej(s.map(function (w) { return w.length > 3 + n ? w.slice(0, -n) : w; }).join(' ')); return r; }
  function najdi(t) { var r = hledej(t), c; if (!r.length) r = podleKoncovek(slova(t)); if (!r.length && (c = bezVaty(t)).length) r = podleKoncovek(c); return r; }
  /* počet překlepů: chybějící, přebytečné nebo jiné písmeno, a prohozená sousední (iphnoe) jako jeden */
  function vzdal(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; for (j = 1; j <= b.length; j++) {
      if (!i) { d[i][j] = j; continue; }
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    } }
    return d[a.length][b.length];
  }
  var slovnik;
  function preklep(t) {
    if (!slovnik) { slovnik = {}; K.forEach(function (p) { (p.nazev + ' ' + p.znacka + ' ' + p.varianty.map(function (v) { return v.o2; }).join(' ') + ' ' + (p.hledat || '')).split(/[^\p{L}\p{N}]+/u).forEach(function (w) { var k = bezDia(w); if (w.length > 2 && !slovnik[k]) slovnik[k] = w; }); }); }
    var zmena = false, o = slova(t).map(function (w) { if (slovnik[w]) return slovnik[w]; if (w.length < 4 || hledej(w).length) return w; var n = null, m = w.length > 6 ? 3 : 2; Object.keys(slovnik).forEach(function (k) { var x = Math.abs(k.length - w.length) < m ? vzdal(w, k) : 9; if (x < m) { m = x; n = k; } }); if (n) { zmena = true; return slovnik[n]; } return w; }).join(' ');
    return zmena && hledej(o).length ? o : '';
  }
  /* stránky obchodu, které mají na dotaz odpověď */
  var INFO = [['ucet.html', 'Můj účet', 'ucet prihlaseni prihlasit registrace registrovat objednavky heslo login'], ['doprava-a-platba.html', 'Doprava a platba', 'doprava platba dobirka dovoz postovne doruceni termin karta prevod splatky faktura firma apple google pay qr'], ['vraceni.html', 'Vrácení zboží', 'vraceni vratit odstoupeni vymena'], ['reklamace.html', 'Reklamace a záruka', 'reklamace zaruka oprava servis vada'], ['odvoz.html', 'Doprava, montáž a odvoz', 'odvoz odvezeni stary stareho spotrebic montaz zapojeni instalace vynos vyneseni patro likvidace elektroodpad'], ['kontakt.html', 'Prodejna a kontakt', 'kontakt prodejna adresa oteviraci otevreno brno'], ['caste-dotazy.html', 'Časté dotazy', 'dotazy otazky faq pomoc'], ['poradna.html', 'Poradna', 'poradna clanky navod rada'], ['obchodni-podminky.html', 'Obchodní podmínky', 'obchodni podminky smlouva'], ['osobni-udaje.html', 'Osobní údaje a cookies', 'osobni udaje cookies soukromi gdpr'], ['vyprodej.html', 'Výprodej', 'vyprodej sleva akce']];
  function stranky(t) { var s = bezVaty(t); return s.length ? INFO.filter(function (i) { if (O.ostry && i[0] === 'ucet.html') return false; if (i[0] === 'vyprodej.html' && !akceBezi()) return false; var k = i[2].split(' '); if (O.ostry) k = k.filter(function (w) { return !/^(splatky|apple|google|pay|qr|brno)$/.test(w); }); return s.every(function (w) { var z = w.slice(0, Math.max(4, w.length - 2)); return k.some(function (x) { return w.length > 3 ? x.indexOf(z) === 0 : x === w; }); }); }) : []; }

  var dlg = document.getElementById('hledani'), q = document.getElementById('hledani-q'), hv = document.getElementById('hledani-v');
  var hs = document.getElementById('hledani-stav'), hsT;
  function vykresli() {
    var t = q.value.trim(), r = t ? najdi(t) : ['pracky', 'chlazeni', 'mycky', 'vareni', 'male'].map(function (k) { return K.filter(function (p) { return p.kat === k; })[0]; }).filter(Boolean), s = t ? stranky(t) : [], cely = 'hledani.html#' + encodeURIComponent(t), m = t && !r.length && !s.length ? preklep(t) : '';
    hv.innerHTML = (t ? '' : '<p class="hledani-n">Z každé kategorie jeden</p>') +
      (s.length ? '<p class="hledani-str">' + s.map(function (x) { return '<a class="odkaz" href="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</p>' : '') +
      (r.length ? '<ul>' + r.slice(0, 7).map(function (p) {
        var vs = t ? variantyK(p, t) : p.varianty, m = vs.reduce(function (a, b) { return cenaV(b) < cenaV(a) ? b : a; }), od = vs.some(function (v) { return cenaV(v) !== cenaV(m); }), cast = vs.length < p.varianty.length;
        return '<li><a href="' + p.url + (cast ? '#' + m.id : '') + '"><img src="assets/img/' + (cast ? m.img || p.foto : p.foto) + '-400.webp" width="56" height="56" alt=""><span>' + esc(p.nazev) + '</span><strong>' + (od ? 'od ' : '') + kc(cenaV(m)) + '</strong></a></li>';
      }).join('') + '</ul>' + (t && r.length > 7 ? '<a class="odkaz" href="' + cely + '">Všech ' + r.length + ' výsledků</a>' : '') :
      s.length ? '' : '<p class="hledani-n">Na „' + esc(t) + '“ jsme tu nic nenašli. ' + (m ? 'Nemysleli jste <button type="button" class="hledani-navrh" data-navrh="' + esc(m) + '">' + esc(m) + '</button>?' : 'Zkuste třeba „pračka Bosch“ nebo „lednice“.') + '</p><a class="odkaz" href="' + cely + '">Prohledat celý obchod</a>');
    var n = r.length + s.length; clearTimeout(hsT);
    hsT = setTimeout(function () { hs.textContent = !t ? '' : !n ? 'Nic jsme nenašli' : n + (n === 1 ? ' výsledek' : n < 5 ? ' výsledky' : ' výsledků'); }, 500);
  }
  document.querySelector('[data-hledat]').addEventListener('click', function () { dlg.showModal(); q.focus(); q.select(); vykresli(); });
  q.addEventListener('input', vykresli);
  hv.addEventListener('click', function (e) { var b = e.target.closest('[data-navrh]'); if (b) { q.value = b.dataset.navrh; q.focus(); vykresli(); } });
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (!q.value.trim()) return; dlg.close(); location.href = 'hledani.html#' + encodeURIComponent(q.value.trim()); } if (e.key === 'ArrowDown') { var a = hv.querySelector('a'); if (a) { e.preventDefault(); a.focus(); } } });
  hv.addEventListener('keydown', function (e) { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; var a = [].slice.call(hv.querySelectorAll('a')), i = a.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1); e.preventDefault(); (a[i] || q).focus(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('.hledani-v a')) dlg.close(); });

  window.addEventListener('storage', function (e) { if (e.key && e.key.indexOf('bilezbozi.') === 0) { obnovPocty(); document.dispatchEvent(new CustomEvent(e.key.replace('.', ':'))); } });
  window.BileZbozi = { katalog: K, obchod: O, varianty: varianty, kosik: kosik, oblibene: oblibene, srovnani: srovnani, kc: kc, esc: esc, bezDia: bezDia, hledana: hledana, variantyK: variantyK, hledej: hledej, najdi: najdi, podleKoncovek: podleKoncovek, bezVaty: bezVaty, slova: slova, preklep: preklep, stranky: stranky, hlaska: hlaska, NEUKLADA: NEUKLADA, neuklada: function () { return neuklada; }, akceBezi: akceBezi, cenaV: cenaV, cti: cti, pis: pis, obnov: obnovPocty };
  /* výkup se od ceny neodečítá, starší odhad z košíku proto zahodit */
  try { localStorage.removeItem('bilezbozi.vykup'); } catch (e) {}
  /* po spuštění naostro nemá smysl držet, co si prohlížeč pamatuje z ukázky */
  if (O.ostry) try { ['kod', 'pokladna', 'ucet'].forEach(function (k) { localStorage.removeItem('bilezbozi.' + k); }); } catch (e) {}
  obnovPocty();

  /* počítadlo návštěv: jen na serveru, bez cookies, respektuje Do Not Track */
  if (/^http/.test(location.protocol) && navigator.sendBeacon && navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl) {
    var stranka = location.pathname.split('/').pop() || 'index.html', odkud = '';
    try { var r = new URL(document.referrer); if (r.host !== location.host) odkud = r.hostname; } catch (e) {}
    /* označený odkaz, třeba z letáku nebo inzerátu: ?utm_source=letak */
    var kampan = new URLSearchParams(location.search).get('utm_source'); if (kampan) odkud = 'kampan.' + bezDia(kampan).replace(/[^a-z0-9.-]+/g, '-').slice(0, 60);
    var zapis = function (u) { navigator.sendBeacon('pocitadlo.php', JSON.stringify({ s: stranka, u: u, o: u === 'zobrazeni' ? odkud : '' })); };
    zapis('zobrazeni');
    document.addEventListener('bilezbozi:pridano', function () { zapis('do-kosiku'); });
    document.addEventListener('bilezbozi:odeslano', function () { zapis('pokladna-konec'); });
    if (stranka === 'pokladna.html') window.addEventListener('hashchange', function () { var k = { '#udaje': 'udaje', '#souhrn': 'shrnuti', '#konec': 'konec' }[location.hash]; if (k) zapis('pokladna-' + k); });
  }
})();
