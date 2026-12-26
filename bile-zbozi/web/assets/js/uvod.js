/* Úvod: příslušenství podle modelu. Výprodej: filtr a řazení, stav v #hash. */
(function () {
  'use strict';
  var O = window.BileZbozi, ramec = document.getElementById('prisl-stav');
  function zbozi(n) { return n === 1 ? 'položka' : n > 1 && n < 5 ? 'položky' : 'položek'; }

  if (ramec && document.querySelector('.prisl input[name=model]')) {
    var sekce = ramec.closest('.prisl'), volby = [].slice.call(sekce.querySelectorAll('input[name=model]')), foto = document.getElementById('prisl-foto');
    var ukaz = function (i) {
      var n = 0, kryt = false;
      sekce.querySelectorAll('[data-skupina]').forEach(function (s) {
        var k = 0;
        s.querySelectorAll('li').forEach(function (li) { li.hidden = li.dataset.sedi.split(' ').indexOf(i.value) < 0; if (!li.hidden) k++; li.classList.toggle('navic', k > 2); });
        s.hidden = !k; n += k; if (s.dataset.skupina === 'kryty' && k) kryt = true;
      });
      foto.src = 'assets/img/' + i.dataset.foto + '-800.webp';
      ramec.innerHTML = '<strong>' + O.esc(i.dataset.nazev) + '</strong>: ' + n + ' ' + zbozi(n);
      var v = document.getElementById('prisl-vse'); v.href = 'prislusenstvi.html#sedi=' + i.value; v.textContent = (n < 5 ? 'Všechny ' + n + '\u00a0věci' : 'Všech ' + n + '\u00a0věcí') + ' pro ' + i.dataset.nazev.replace(/ (?=\d|Air)/, '\u00a0');
      document.getElementById('prisl-bez').hidden = kryt;
    };
    volby.forEach(function (i) { i.addEventListener('change', function () { O.pis('model', i.value); ukaz(i); }); });
    /* naposledy zvolený model, jinak telefon, který už je v košíku */
    var vKosiku = O.kosik.radky().filter(function (r) { return r.p.kat === 'iphony'; }).pop();
    var chci = O.cti('model', null) || (vKosiku && vKosiku.p.slug), start = volby.find(function (i) { return i.value === chci; }) || volby.find(function (i) { return i.checked; }) || volby[0];
    if (start) { start.checked = true; ukaz(start); } else sekce.hidden = true;
  }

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
