(function () {
  var D = { FIRMA: 'Galerie Filip s.r.o.', ICO: '07195800', ADRESA: 'Jiráskovo náměstí 121/8, 702 00 Ostrava – Moravská Ostrava', DIC_TEXT: '', ZAPIS: '',
    EMAIL: '[e-mail doplňte v administraci]', TELEFON: '[telefon doplňte v administraci]', LHUTA_PLATBY: '5', LHUTA_ODESLANI: '2' };
  var S = window.UTD_S || {};
  var re = /\{\{(\w+)\}\}/g;
  var SWAP = [
    [/Aureus Praha s\.r\.o\./g, 'Galerie Filip s.r.o., IČO 07195800'],
    [/Vodičkova 28, 110 00 Praha 1/g, 'Jiráskovo náměstí 121/8, 702 00 Ostrava']
  ];
  function val(k) { var v = S[k]; if (v === undefined || v === null || v === '') v = D[k]; return v === undefined ? '' : v; }
  function fix(n) {
    if (n.nodeType === 3) {
      var v = n.nodeValue, o = v;
      if (v.indexOf('{{') > -1) v = v.replace(re, function (m, k) { return val(k); });
      for (var i = 0; i < SWAP.length; i++) v = v.replace(SWAP[i][0], SWAP[i][1]);
      if (v !== o) n.nodeValue = v;
    }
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

(function () {
  var of = window.fetch;
  var timer;
  function toast(text) {
    var el = document.getElementById('utd-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'utd-toast';
      el.setAttribute('role', 'alert');
      el.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:99999;max-width:90%;padding:14px 18px;background:#8a1c1c;color:#fff;font:16px/1.4 Georgia,serif;box-shadow:0 4px 16px rgba(0,0,0,.3);border-radius:4px;cursor:pointer';
      el.addEventListener('click', function () { el.style.display = 'none'; });
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.style.display = 'block';
    clearTimeout(timer);
    timer = setTimeout(function () { el.style.display = 'none'; }, 8000);
  }
  function hasProfile(tok) {
    return of('api/profile.php?a=get', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({token: tok})})
      .then(function (x) { return x.json(); });
  }
  window.fetch = function (u) {
    var p = of.apply(this, arguments);
    var url = typeof u === 'string' ? u : (u && u.url) || '';
    if (/account(\/|%2F)(login|register)/.test(url)) {
      p.then(function (r) {
        if (!r.ok) {
          r.clone().json().then(function (d) { toast((d && d.message) || 'Akci se nepodařilo dokončit. Zkontrolujte zadané údaje.'); })
            .catch(function () { toast('Chyba serveru. Zkuste to prosím znovu.'); });
          return;
        }
        r.clone().json().then(function (d) {
          if (!d || !d.token) return;
          sessionStorage.setItem('utd_token', d.token);
          hasProfile(d.token).then(function (q) { if (!q.complete) location.href = 'moje-udaje.html'; });
        });
      }).catch(function () { toast('Nepodařilo se spojit se serverem. Zkontrolujte připojení.'); });
    }
    if (/account(\/|%2F)logout/.test(url)) sessionStorage.removeItem('utd_token');
    return p;
  };
})();
