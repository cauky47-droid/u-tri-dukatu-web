/* Ostrý obchod: pokladna na jedné stránce. Pošle zboží a adresu na objednat.php, ceny platí ty ze serveru. */
(function () {
  'use strict';
  var O = window.Ohryzek, K = window.OhryzekKosik, $ = function (s) { return document.querySelector(s); }, kc = O.kc, esc = O.esc;
  var box = $('#om'), nic = $('#om-nic'), hotovo = $('#om-hotovo'), form = $('#om-form'), poslat = $('#om-poslat'), hlaska = $('#om-chyba'), bezi = false, konec = false, ulozeno = cti(), klic = ulozeno.klic || novyKlic(), chtelFirmu = !!ulozeno.naFirmu;
  var POLE = ['jmeno', 'email', 'telefon', 'misto', 'ulice', 'mesto', 'psc', 'firma', 'ico', 'dic', 'poznamka'];
  /* rozepsaná objednávka přežije načtení stránky i cestu do košíku, prohlížeč ji zahodí se zavřením panelu */
  function cti() { try { return JSON.parse(sessionStorage.getItem('ohryzek.rozepsana')) || {}; } catch (e) { return {}; } }
  function uloz(zprava) {
    var u = { klic: klic, doprava: vybrane('doprava'), platba: vybrane('platba'), naFirmu: chtelFirmu, zprava: zprava || '' };
    POLE.forEach(function (k) { u[k] = form.elements[k].value; });
    try { sessionStorage.setItem('ohryzek.rozepsana', JSON.stringify(u)); } catch (e) { /* bez úložiště se jen nepamatuje */ }
  }
  function novyKlic() { var a = new Uint8Array(16); crypto.getRandomValues(a); return [].map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function podle(a, id) { return a.find(function (x) { return x.id === id; }); }
  function vybrane(jmeno) { var x = form.querySelector('input[name="' + jmeno + '"]:checked'); return x ? x.value : ''; }
  function proc(p, d, c) {
    if (d && p.jen && p.jen.indexOf(d.id) < 0) return 'K téhle dopravě nejde.';
    if (p.od && c < p.od) return 'Až od ' + kc(p.od) + '.';
    return p.do && c > p.do ? 'Jen do ' + kc(p.do) + '.' : '';
  }
  function chyba(id, t) {
    var e = $('#ch-' + id); if (!e) return; e.textContent = t || '';
    var i = $('#om-' + id); if (i) { if (t) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); }
  }
  function vykresli() {
    if (konec) return;
    var d = podle(O.obchod.doprava, vybrane('doprava')), bez = K.spocitej(d, null), je = bez.radky.length > 0;
    box.hidden = !je; nic.hidden = je; if (!je) return;
    [].forEach.call(form.querySelectorAll('input[name=doprava]'), function (r) { var o = podle(O.obchod.doprava, r.value); r.closest('label').querySelector('[data-cena]').textContent = o.cena && !bez.zdarma ? kc(o.cena) : 'zdarma'; r.disabled = !!o.stoji; });
    [].forEach.call(form.querySelectorAll('input[name=platba]'), function (r) {
      var o = podle(O.obchod.platba, r.value), t = o.stoji ? '' : proc(o, d, bez.celkem), em = r.closest('label').querySelector('[data-proc]');
      if (t && r.checked) { r.checked = false; chyba('platba', 'Vybraná platba k téhle dopravě nejde. Vyberte prosím jinou.'); }
      r.disabled = !!(t || o.stoji); em.hidden = !t; em.textContent = t; r.closest('label').querySelector('[data-cena]').textContent = o.cena ? '+\u00a0' + kc(o.cena) : '';
    });
    var p = podle(O.obchod.platba, vybrane('platba')), s = K.spocitej(d, p), nutne = !!(p && p.firma), fi = $('#om-naFirmu');
    /* kdo už firmu vyplnil, ten o ni přepnutím platby nepřijde */
    if (nutne) chtelFirmu = true;
    fi.checked = nutne || chtelFirmu; fi.disabled = nutne; $('#om-naFirmu-p').textContent = nutne ? 'Platba na fakturu je jen pro firmy, proto to nejde vypnout.' : 'Doklad vystavíme na IČO.';
    $('#om-firma-p').hidden = !fi.checked; $('#om-misto-p').hidden = !(d && d.id === 'box');
    $('#om-adresa-h').textContent = d && d.id === 'kuryr' ? 'Kam to pošleme' : d ? 'Adresa na doklad' : 'Adresa';
    $('#om-zbozi').innerHTML = s.radky.map(function (r) { return '<li><span>' + (r.ks > 1 ? r.ks + '\u00a0×\u00a0' : '') + esc(K.nazev(r.p)) + '<small>' + esc(K.varianta(r.p, r.v)) + '</small></span><span>' + kc(r.celkem) + '</span></li>'; }).join('');
    $('#om-rozpis').innerHTML = K.rozpis(s, d, p); $('#om-celkem').textContent = kc(s.celkem); $('#om-pozn').innerHTML = K.pozn(s);
  }
  function ukazChyby(o) {
    var ch = o.chyby || {}, prvni = null;
    [].forEach.call(form.querySelectorAll('.chyba'), function (e) {
      var id = e.id.slice(3); chyba(id, ch[id]);
      if (ch[id] && !prvni) prvni = $('#om-' + id) || form.querySelector('input[name="' + id + '"]:not(:disabled)');
    });
    hlaska.textContent = o.chyba || 'Objednávku se nepodařilo odeslat.';
    if (prvni) { prvni.focus({ preventScroll: true }); prvni.scrollIntoView({ block: 'center' }); }
  }
  function hotova(o) {
    konec = true; try { sessionStorage.removeItem('ohryzek.rozepsana'); } catch (e) { /* nic uloženého */ } box.hidden = true; hotovo.hidden = false;
    $('#om-cislo').textContent = o.cislo; $('#om-kolik').textContent = kc(o.celkem);
    $('#om-mail').textContent = o.poslano ? 'Shrnutí s platebními údaji jsme poslali na ' + o.email + '. Když ho za pár minut neuvidíte, podívejte se do spamu.' : 'E-mail se shrnutím se teď nepodařilo odeslat. Objednávku ale máme, číslo si prosím poznamenejte.';
    $('#om-platit').innerHTML = o.platba.split(/\n{2,}/).map(function (x) { return '<p>' + esc(x).replace(/\n/g, '<br>').replace(/(\d{1,6}-)?\d{2,10}\/\d{4}/g, '<span class="nezalom">$&</span>') + '</p>'; }).join('');
    document.title = 'Objednávka dorazila | Ohryzek'; O.kosik.vyprazdni(); document.dispatchEvent(new CustomEvent('ohryzek:odeslano'));
    window.scrollTo(0, 0); $('#om-hotovo h1').focus({ preventScroll: true });
  }
  form.addEventListener('change', function (e) { chyba(e.target.name, ''); if (e.target.name === 'doprava') chyba('platba', ''); if (e.target.name === 'naFirmu') chtelFirmu = e.target.checked; vykresli(); uloz(); });
  form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid')) chyba(e.target.name, ''); uloz(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (bezi) return;
    var videl = $('#om-celkem').textContent; vykresli();
    if ($('#om-celkem').textContent !== videl) { hlaska.textContent = 'Souhrn se změnil. Zkontrolujte ho prosím a odešlete objednávku znovu.'; return; }
    uloz();
    var d = { klic: klic, polozky: O.kosik.radky().map(function (r) { return { id: r.id, ks: r.ks }; }), doprava: vybrane('doprava'), platba: vybrane('platba'), naFirmu: $('#om-naFirmu').checked };
    POLE.concat('web').forEach(function (k) { d[k] = form.elements[k].value; });
    d.celkem = K.spocitej(podle(O.obchod.doprava, d.doprava), podle(O.obchod.platba, d.platba)).celkem;
    bezi = true; poslat.setAttribute('aria-disabled', 'true'); poslat.textContent = 'Odesílám…'; hlaska.textContent = '';
    fetch('objednat.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
      .then(function (r) { return r.json(); })
      .then(function (o) { if (o.cislo) { hotova(o); return; }
        if (o.novyKlic) { klic = novyKlic(); uloz(); }
        if (o.znovu) { uloz(o.chyba); location.reload(); return; }   /* nové ceny přijdou s katalogem */
        ukazChyby(o); }, function () { ukazChyby({ chyba: 'Spojení vypadlo. Zkuste to znovu, objednávka se nezdvojí.' }); })
      .then(function () { bezi = false; poslat.removeAttribute('aria-disabled'); poslat.textContent = 'Objednat s\u00a0povinností platby'; });
  });
  POLE.forEach(function (k) { if (ulozeno[k]) form.elements[k].value = ulozeno[k]; });
  ['doprava', 'platba'].forEach(function (k) { var r = ulozeno[k] && form.querySelector('input[name="' + k + '"][value="' + ulozeno[k] + '"]'); if (r) r.checked = true; });
  K.naZmenu(vykresli); vykresli();
  /* po návratu tlačítkem zpět doplní prohlížeč pole až po skriptu */
  window.addEventListener('pageshow', function () { setTimeout(vykresli, 0); });
  if (ulozeno.zprava && !box.hidden) { uloz(); hlaska.textContent = ulozeno.zprava; hlaska.scrollIntoView({ block: 'center' }); }
})();
