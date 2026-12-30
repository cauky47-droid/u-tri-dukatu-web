/* Kalkulačka výkupu. Jen počítá, z nákupu se nic neodečítá a nikam se to neukládá. */
(function () {
  'use strict';
  var O = window.Ohryzek, D = JSON.parse(document.getElementById('vy-data').textContent);
  var $ = function (id) { return document.getElementById(id); };
  var form = $('vy-form'), model = $('vy-model'), ulozi = $('vy-ulozi'), chybi = $('vy-chybi');
  var minus = function (n) { return '\u2212' + O.kc(n); };
  var pevne = function (s) { return O.esc(s).replace(/(\d) /g, '$1\u00a0').replace(/ (\d)/g, '\u00a0$1'); };
  var dolu = function (n) { return Math.floor(n / 100) * 100; };

  function kapacity() { var m = D.cenik.find(function (x) { return x[0] === model.value; }); return m ? m[1] : null; }

  function naplnUloziste() {
    var u = kapacity(), driv = ulozi.value;
    ulozi.disabled = !u;
    ulozi.innerHTML = u ? '<option value="">Vyberte úložiště</option>' + Object.keys(u).map(function (k) { return '<option value="' + O.esc(k) + '">' + pevne(k) + '</option>'; }).join('') : '<option value="">Nejdřív model</option>';
    if (u && u[driv]) ulozi.value = driv;
  }

  function stav() {
    var u = kapacity(), plna = u && u[ulozi.value], s = { plna: plna || 0, srazky: [], chybi: [], min: 0, max: 0 }, pct = 0, nejhur = 0;
    if (!model.value) s.chybi.push('model'); else if (!plna) s.chybi.push('úložiště');
    D.otazky.forEach(function (o) {
      var r = form.querySelector('input[name="' + o.id + '"]:checked');
      var h = r && o.h.find(function (x) { return x[0] === r.value; });
      if (!h) { s.chybi.push({ displej: 'stav displeje', telo: 'stav těla', baterie: 'kondice baterie' }[o.id]); nejhur += Math.max.apply(null, o.h.map(function (x) { return x[3]; })); return; }
      pct += h[3]; s.srazky.push({ text: h[4], pct: h[3], kc: Math.round(s.plna * h[3] / 100) });
    });
    if (plna) {
      var dno = dolu(plna * D.minimum / 100);
      s.max = Math.max(dno, dolu(plna * (100 - pct) / 100));
      s.min = Math.max(dno, dolu(plna * (100 - pct - nejhur) / 100));
      s.naDne = s.max === dno && plna * (100 - pct) / 100 < dno;
    }
    s.hotovo = !s.chybi.length;
    return s;
  }
  function vyjmenuj(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' a ' + a[a.length - 1]; }

  function vykresli() {
    var s = stav(), r = $('vy-radky');
    if (!s.plna) r.innerHTML = '<p class="vy-prazdno">' + (model.value ? 'Ještě úložiště a rozpis se rozjede.' : 'Začněte modelem telefonu. Rozpis se bude plnit podle toho, co vyberete.') + '</p>';
    else {
      var soucet = s.srazky.reduce(function (a, x) { return a + x.kc; }, 0), rozdil = s.max - (s.plna - soucet);
      r.innerHTML = '<dl class="vy-rozpis"><div><dt>' + pevne(model.value + ', ' + ulozi.value) + '<small>plná cena za kus bez vad</small></dt><dd>' + O.kc(s.plna) + '</dd></div>' +
        s.srazky.map(function (x) { return '<div><dt>' + O.esc(x.text.charAt(0).toUpperCase() + x.text.slice(1)).replace(/(\d) /g, '$1\u00a0') + (x.pct ? '<small>srážka ' + x.pct + '\u00a0% z\u00a0plné ceny</small>' : '') + '</dt><dd>' + (x.kc ? minus(x.kc) : 'beze srážky') + '</dd></div>'; }).join('') +
        (s.hotovo && rozdil ? '<div><dt>' + (s.naDne ? 'Dorovnání na nejnižší cenu<small>pod ' + D.minimum + '\u00a0% plné ceny nejdeme</small>' : 'Zaokrouhlení dolů na stovky') + '</dt><dd>' + (rozdil < 0 ? minus(-rozdil) : '+' + O.kc(rozdil)) + '</dd></div>' : '') + '</dl>';
    }
    $('vy-celkem-t').textContent = s.hotovo || !s.plna ? 'Orientační cena' : 'Zatím mezi';
    $('vy-celkem').innerHTML = !s.plna ? '–' : s.hotovo ? O.kc(s.max) : '<span>' + O.kc(s.min) + '</span> a\u00a0<span>' + O.kc(s.max) + '</span>';
    $('vy-celkem').classList.toggle('je', s.hotovo);
    chybi.textContent = s.plna && !s.hotovo ? 'Pro přesnější číslo chybí ' + vyjmenuj(s.chybi) + '.' : '';
  }

  model.addEventListener('change', function () { naplnUloziste(); vykresli(); });
  form.addEventListener('change', function (e) { if (e.target !== model) vykresli(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  /* po návratu zpět si prohlížeč pamatuje výběr, ale ne doplněná úložiště */
  naplnUloziste(); vykresli();
  window.addEventListener('pageshow', function (e) { if (e.persisted) vykresli(); });
})();
