/* Ukázkový účet: do prohlížeče se uloží jen to, že je přihlášeno. Údaje patří smyšlenému zákazníkovi. */
(function () {
  'use strict';
  var O = window.Ohryzek, $ = function (s) { return document.querySelector(s); };
  var vstup = $('#uc-vstup'), ucet = $('#uc-ucet'), hlas = $('#uc-hlas'), podm = $('#r-podminky');
  /* #pokladna = přišel z pokladny a má se tam vrátit; hash nastavuje jen odkaz v pokladně */
  var zPokladny = location.hash === '#pokladna' && O.kosik.pocet() > 0;
  function stav() { var u = O.cti('ucet', null); return u && u.prihlasen === true ? u : null; }
  function datum(dni) { var d = new Date(); d.setDate(d.getDate() - dni); return d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' }); }
  document.querySelectorAll('[data-pred]').forEach(function (t) { t.textContent = datum(Number(t.dataset.pred)); });
  if (zPokladny) { var bez = $('[data-bez]'); bez.href = 'pokladna.html#udaje'; bez.firstChild.nodeValue = 'Pokračovat bez účtu'; }

  function pocet(n, a, b, c) { return n ? n + '\u00a0' + (n === 1 ? a : n < 5 ? b : c) : 'nic'; }
  function cisla() {
    var v = O.cti('vykup', null), x = { kosik: pocet(O.kosik.pocet(), 'kus', 'kusy', 'kusů'), oblibene: pocet(O.oblibene.vse().length, 'věc', 'věci', 'věcí'), srovnani: pocet(O.srovnani.vse().length, 'telefon', 'telefony', 'telefonů'), vykup: v && Number(v.cena) > 0 ? O.kc(v.cena) : 'nic' };
    document.querySelectorAll('[data-uc]').forEach(function (b) { b.textContent = x[b.dataset.uc]; });
  }
  function vykresli() {
    var u = stav(); vstup.hidden = !!u; ucet.hidden = !u;
    document.title = (u ? 'Můj účet' : 'Přihlášení a registrace') + ' | Ohryzek';
    if (!u) return;
    $('#uc-uvitani').textContent = u.novy ? 'Účet je založený. Přihlášený je smyšlený zákazník Jan Ukázka.' : 'Přihlášený je smyšlený zákazník Jan Ukázka.';
    $('#uc-obj').hidden = $('#uc-obj-p').hidden = !!u.novy; $('#uc-prazdno').hidden = !u.novy; $('#uc-novinky').checked = u.novinky === true;
    cisla();
  }
  function prihlas(u) {
    O.pis('ucet', u);
    if (zPokladny) { location.href = 'pokladna.html#udaje'; return; }
    vykresli(); window.scrollTo(0, 0); $('#uc-ucet h1').focus({ preventScroll: true });
  }
  $('#f-prihlaseni').addEventListener('submit', function (e) { e.preventDefault(); prihlas({ prihlasen: true, novy: false, novinky: false }); });
  $('#f-registrace').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!podm.checked) { $('#ch-podminky').textContent = 'Bez souhlasu s podmínkami účet založit nejde.'; podm.setAttribute('aria-invalid', 'true'); podm.focus(); return; }
    prihlas({ prihlasen: true, novy: true, novinky: $('#r-novinky').checked });
  });
  podm.addEventListener('change', function () { if (podm.checked) { $('#ch-podminky').textContent = ''; podm.removeAttribute('aria-invalid'); } });
  $('#uc-novinky').addEventListener('change', function (e) { var u = stav(); if (u) { u.novinky = e.target.checked; O.pis('ucet', u); hlas.textContent = e.target.checked ? 'Novinky zapnuté.' : 'Novinky vypnuté.'; } });
  $('#uc-odhlasit').addEventListener('click', function () { O.pis('ucet', null); podm.checked = false; vykresli(); window.scrollTo(0, 0); hlas.textContent = 'Jste odhlášení.'; var h = $('#uc-vstup h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); });
  $('#uc-obj').addEventListener('click', function (e) {
    var b = e.target.closest('[data-znovu]'); if (!b) return;
    var n = JSON.parse(b.dataset.znovu).reduce(function (a, x) { return a + O.kosik.pridej(x[0], x[1]); }, 0);
    O.hlaska(n ? 'Zboží z objednávky je v košíku.' : 'Víc kusů už skladem nemáme.', ['Přejít do košíku', 'kosik.html']);
  });
  ['kosik', 'oblibene', 'srovnani', 'vykup'].forEach(function (x) { document.addEventListener('ohryzek:' + x, cisla); });
  document.addEventListener('ohryzek:ucet', function () { if (!!stav() === ucet.hidden) vykresli(); });
  vykresli();
})();
