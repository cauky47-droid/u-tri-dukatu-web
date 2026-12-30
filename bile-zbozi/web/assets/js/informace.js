/* Informační stránky: tisk formuláře, dnešek v otevírací době, výpis a smazání uložených dat. */
(function () {
  'use strict';
  var O = window.BileZbozi, html = document.documentElement;

  /* tisk samotného formuláře */
  var t = document.querySelector('[data-tisk]');
  if (t) {
    t.addEventListener('click', function () { html.classList.add('tisk-form'); window.print(); });
    window.addEventListener('afterprint', function () { html.classList.remove('tisk-form'); });
  }

  /* dnešní řádek v otevírací době */
  var d = document.querySelector('.inf-zavreno') ? null : document.querySelector('[data-hodiny] [data-den="' + new Date().getDay() + '"]');
  if (d) { d.className = 'dnes'; d.querySelector('th').insertAdjacentHTML('beforeend', ' <small>(dnes)</small>'); }

  /* obsah na mobilu se po výběru zavře */
  var m = document.querySelector('.inf-obsah-mob');
  if (m) m.addEventListener('click', function (e) { if (e.target.closest('a')) m.open = false; });

  /* co je teď uloženo + smazání */
  var stav = document.querySelector('[data-ulozeno-stav]'), sm = document.querySelector('[data-smazat]');
  if (stav && O) {
    var pocet = function (n, a, b, c) { return n + '\u00a0' + (n === 1 ? a : n > 1 && n < 5 ? b : c); };
    var DALSI = { kod: 'slevový kód', pokladna: 'zvolená doprava a platba', model: 'vybraný telefon', ucet: 'přihlášení do účtu' };
    if (O.obchod.ostry) ['kod', 'pokladna', 'ucet'].forEach(function (x) { delete DALSI[x]; });
    var vypis = function () {
      var k = O.kosik.pocet(), o = O.oblibene.vse().length, s = O.srovnani.vse().length, co = [];
      if (k) co.push('v košíku ' + pocet(k, 'kus', 'kusy', 'kusů'));
      if (o) co.push('v oblíbených ' + pocet(o, 'výrobek', 'výrobky', 'výrobků'));
      if (s) co.push('v porovnání ' + pocet(s, 'telefon', 'telefony', 'telefonů'));
      Object.keys(DALSI).forEach(function (x) { if (O.cti(x, null)) co.push(DALSI[x]); });
      try { if (sessionStorage.getItem('bilezbozi.rozepsana')) co.push('rozepsaná objednávka'); } catch (e) { /* úložiště vypnuté */ }
      stav.textContent = co.length ? 'Teď je tu uloženo: ' + co.join(', ') + '.' : 'Teď tu není uložené nic.';
      if (!co.length && document.activeElement === sm) { stav.tabIndex = -1; stav.focus(); }
      sm.hidden = !co.length;
    };
    sm.addEventListener('click', function () {
      O.kosik.vyprazdni(); O.pis('oblibene', []); O.pis('srovnani', []);
      Object.keys(DALSI).forEach(function (x) { O.pis(x, null); });
      try { Object.keys(localStorage).forEach(function (x) { if (x.indexOf('bilezbozi.') === 0) localStorage.removeItem(x); }); sessionStorage.removeItem('bilezbozi.rozepsana'); } catch (e) {}
      vypis(); O.hlaska('Uložená data jsou smazaná.');
    });
    ['kosik', 'oblibene', 'srovnani'].concat(Object.keys(DALSI)).forEach(function (x) { document.addEventListener('bilezbozi:' + x, vypis); });
    vypis();
  }
})();
