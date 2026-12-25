/* Ostrý obchod: z košíku složí text objednávky a otevře ho v e-mailu zákazníka. Nic se neodesílá na server. */
(function () {
  'use strict';
  var O = window.Ohryzek, K = window.OhryzekKosik, $ = function (s) { return document.querySelector(s); }, kc = O.kc, esc = O.esc;
  var box = $('#om'), nic = $('#om-nic'), dop = $('#om-doprava'), pla = $('#om-platba'), poslat = $('#om-poslat'), text = '';
  function najdi(a, id) { return a.find(function (x) { return x.id === id; }); }
  function proc(p, d, c) {
    if (p.jen && p.jen.indexOf(d.id) < 0) return 'k téhle dopravě nejde';
    if (p.od && c < p.od) return 'až od ' + kc(p.od);
    return p.do && c > p.do ? 'jen do ' + kc(p.do) : '';
  }
  function vykresli() {
    var d = najdi(O.obchod.doprava, dop.value), bez = K.spocitej(d, null), je = bez.radky.length > 0;
    box.hidden = !je; nic.hidden = je; if (!je) return;
    var puvodni = pla.value, jde = [];
    [].forEach.call(pla.options, function (o) { var p = najdi(O.obchod.platba, o.value), t = proc(p, d, bez.celkem); o.disabled = !!t; o.textContent = p.nazev + (p.firma ? ' (jen s IČO)' : '') + (t ? ' (' + t + ')' : p.cena ? ' (+ ' + kc(p.cena) + ')' : ''); if (!t) jde.push(o.value); });
    if (jde.indexOf(puvodni) < 0) { pla.value = jde[0]; $('#om-duvod').textContent = 'K vybrané dopravě tahle platba nejde, změnili jsme ji.'; } else $('#om-duvod').textContent = najdi(O.obchod.platba, pla.value).firma ? 'Na fakturu platí jen firmy a podnikatelé. Do e-mailu doplňte IČO.' : '';
    var p = najdi(O.obchod.platba, pla.value), s = K.spocitej(d, p);
    $('#om-zbozi').innerHTML = s.radky.map(function (r) { return '<li><span>' + (r.ks > 1 ? r.ks + '\u00a0×\u00a0' : '') + esc(K.nazev(r.p)) + '<small>' + esc(K.varianta(r.p, r.v)) + '</small></span><b>' + kc(r.celkem) + '</b></li>'; }).join('');
    $('#om-rozpis').innerHTML = K.rozpis(s, d, p); $('#om-celkem').textContent = kc(s.celkem); $('#om-pozn').innerHTML = K.pozn(s);
    text = ['Dobrý den, objednávám s povinností platby:', ''].concat(s.radky.map(function (r) { return '- ' + r.ks + ' ks ' + r.p.nazev + ', ' + K.varianta(r.p, r.v) + ': ' + kc(r.celkem); }),
      s.vykup ? ['- výkup ' + s.vykup.nazev + ' (odhad): −' + kc(s.vykup.cena) + (s.vykup.popis ? ', stav: ' + s.vykup.popis : '')] : [], ['', 'Doprava: ' + d.nazev + ', ' + (s.doprava ? kc(s.doprava) : 'zdarma'), 'Platba: ' + p.nazev + (s.platba ? ', ' + kc(s.platba) : ''), 'Celkem: ' + kc(s.celkem)].concat(s.preplatek ? ['K vyplacení zákazníkovi (odhad): ' + kc(s.preplatek)] : [], s.radky.some(function (r) { return r.p.kat === 'zanovni'; }) ? ['U zánovního telefonu lze vadu vytknout do 12 měsíců od převzetí.'] : [], ['', 'Jméno:', 'Telefon:', 'Adresa nebo výdejní místo:', p.firma ? 'IČO (povinné, platba na fakturu):' : 'IČO (jen při nákupu na firmu):'])).join('\n').replace(/\u00a0/g, ' ');
    poslat.href = 'mailto:' + poslat.dataset.email + '?subject=' + encodeURIComponent('Objednávka z webu') + '&body=' + encodeURIComponent(text.replace(/\n/g, '\r\n'));
  }
  [dop, pla].forEach(function (x) { x.addEventListener('change', vykresli); });
  poslat.addEventListener('click', function () { document.dispatchEvent(new CustomEvent('ohryzek:odeslano')); });
  $('#om-kopie').addEventListener('click', function () {
    var hotovo = function () { O.hlaska('Text objednávky je zkopírovaný.'); }, ne = function () { O.hlaska('Zkopírovat se nepovedlo. Zavolejte nám prosím.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(hotovo, ne); else ne();
  });
  K.naZmenu(vykresli); vykresli();
})();
