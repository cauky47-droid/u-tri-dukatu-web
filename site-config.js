(function () {
  var D = { FIRMA: 'Galerie Filip s.r.o.', ICO: '07195800', ADRESA: 'Jiráskovo náměstí 121/8, 702 00 Ostrava – Moravská Ostrava', DIC_TEXT: '', ZAPIS: '',
    EMAIL: '[e-mail doplňte v administraci]', TELEFON: '[telefon doplňte v administraci]', LHUTA_PLATBY: '5', LHUTA_ODESLANI: '2' };
  var S = window.UTD_S || {};
  var re = /\{\{(\w+)\}\}/g;
  function val(k) { var v = S[k]; if (v === undefined || v === null || v === '') v = D[k]; return v === undefined ? '' : v; }
  function fix(n) {
    if (n.nodeType === 3) { if (n.nodeValue.indexOf('{{') > -1) n.nodeValue = n.nodeValue.replace(re, function (m, k) { return val(k); }); }
    else if (n.nodeType === 1 && n.nodeName !== 'SCRIPT' && n.nodeName !== 'STYLE') { for (var c = n.firstChild; c; c = c.nextSibling) fix(c); }
  }
  fix(document.body);
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.type === 'characterData') fix(m.target);
      else for (var j = 0; j < m.addedNodes.length; j++) fix(m.addedNodes[j]);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
