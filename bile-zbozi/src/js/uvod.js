/* Výprodej: filtr a řazení, stav v #hash. */
(function () {
  'use strict';
  function zbozi(n) { return n === 1 ? 'položka' : n > 1 && n < 5 ? 'položky' : 'položek'; }

  var ovl = document.getElementById('vyp-ovl');
  if (ovl) {
    var raz = document.getElementById('vyp-raz'), skupiny = document.getElementById('vyp-skupiny'), vse = document.getElementById('vyp-vse'), cil = vse.querySelector('ul');
    var tl = [].slice.call(ovl.querySelectorAll('button[data-druh]')), polozky = [].slice.call(skupiny.querySelectorAll('li[data-druh]'));
    polozky.forEach(function (li) { li.domov = li.parentNode; });
    /* počty podle toho, co je po úpravách ve správě opravdu zlevněné */
    tl.forEach(function (b) { var n = polozky.filter(function (li) { return !b.dataset.druh || li.dataset.druh === b.dataset.druh; }).length; b.querySelector('span').textContent = n; b.hidden = !n; });
    var c = function (li, k) { return Number(li.dataset[k]); };
    var RAZENI = { sleva: function (a, b) { return c(b, 'sleva') - c(a, 'sleva') || c(b, 'koruny') - c(a, 'koruny'); }, koruny: function (a, b) { return c(b, 'koruny') - c(a, 'koruny'); }, levne: function (a, b) { return c(a, 'cena') - c(b, 'cena'); }, drahe: function (a, b) { return c(b, 'cena') - c(a, 'cena'); } };
    var stav = { druh: '', razeni: '' };
    var zHashe = function () {
      var h = {}; location.hash.slice(1).split('&').forEach(function (x) { var y = x.split('='); h[y[0]] = y[1] || ''; });
      stav.druh = tl.some(function (b) { return b.dataset.druh === h.druh; }) ? h.druh : ''; stav.razeni = RAZENI[h.razeni] ? h.razeni : '';
    };
    var vykresli = function () {
      var f = RAZENI[stav.razeni], n = 0;
      tl.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.druh === stav.druh); }); raz.value = stav.razeni;
      polozky.forEach(function (li) { li.hidden = !!stav.druh && li.dataset.druh !== stav.druh; if (!li.hidden) n++; });
      if (f) polozky.slice().sort(f).forEach(function (li) { cil.appendChild(li); }); else polozky.forEach(function (li) { li.domov.appendChild(li); });
      skupiny.hidden = !!f; vse.hidden = !f;
      skupiny.querySelectorAll('.vyp-sk').forEach(function (s) { s.hidden = !!stav.druh && s.dataset.druh !== stav.druh; });
      document.getElementById('vyp-stav').textContent = 'Zobrazeno ' + n + ' ' + zbozi(n) + '.';
    };
    var uloz = function () {
      var h = ['druh', 'razeni'].filter(function (k) { return stav[k]; }).map(function (k) { return k + '=' + stav[k]; }).join('&');
      try { history.replaceState(null, '', '#' + h); } catch (e) { /* file:// v některých prohlížečích */ } vykresli();
    };
    tl.forEach(function (b) { b.addEventListener('click', function () { stav.druh = b.dataset.druh; uloz(); }); });
    raz.addEventListener('change', function () { stav.razeni = raz.value; uloz(); });
    window.addEventListener('hashchange', function () { zHashe(); vykresli(); });
    ovl.hidden = false; zHashe(); vykresli();
  }
})();
