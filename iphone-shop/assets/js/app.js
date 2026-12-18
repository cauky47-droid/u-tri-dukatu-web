(function () {
  document.documentElement.classList.add('js');
  'use strict';

  var fmt = function (n) {
    return Math.round(n).toLocaleString('cs-CZ').replace(/\s/g, '\u00a0') + '\u00a0Kč';
  };

  // (a) mobilní menu
  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    toggle.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); toggle.focus(); }
    });
  }

  // (b) výběr varianty na detailu produktu
  var vform = document.querySelector('[data-variant-form]');
  var vjson = document.getElementById('variants-json');
  if (vform && vjson) {
    var variants = [];
    try { variants = JSON.parse(vjson.textContent || '[]'); } catch (err) { variants = []; }
    var priceEl = vform.querySelector('[data-price]');
    var stockEl = vform.querySelector('[data-stock]');
    var addBtn = vform.querySelector('[data-add]');
    var qtySel = vform.querySelector('select[name=qty]');
    var colorName = vform.querySelector('[data-color-name]');
    var stageArt = document.querySelector('.stage .art');
    var storageInputs = vform.querySelectorAll('input[name=storage]');
    var colorInputs = vform.querySelectorAll('input[name=color]');

    var checked = function (name) {
      var el = vform.querySelector('input[name=' + name + ']:checked');
      return el ? el.value : '';
    };
    var find = function (s, c) {
      for (var i = 0; i < variants.length; i++) {
        if (variants[i].s === s && variants[i].c === c) return variants[i];
      }
      return null;
    };

    var update = function () {
      var s = checked('storage');
      // zakázat barvy, které pro dané úložiště nevedeme
      var firstOk = null;
      Array.prototype.forEach.call(colorInputs, function (inp) {
        var v = find(s, inp.value);
        inp.disabled = !v;
        if (v && !firstOk) firstOk = inp;
      });
      var cur = vform.querySelector('input[name=color]:checked');
      if ((!cur || cur.disabled) && firstOk) { firstOk.checked = true; }

      var v = find(s, checked('color'));
      if (colorName) colorName.textContent = checked('color');
      if (!v) {
        if (priceEl) priceEl.textContent = '–';
        if (stockEl) { stockEl.className = 'stock out'; stockEl.textContent = 'Nedostupné'; }
        if (addBtn) addBtn.disabled = true;
        return;
      }
      if (priceEl) priceEl.textContent = fmt(v.price);
      var origEl = vform.querySelector('[data-price-orig]'), saveEl = vform.querySelector('[data-save]');
      if (origEl && v.orig) origEl.textContent = fmt(v.orig);
      if (saveEl && v.orig) saveEl.textContent = fmt(v.orig - v.price);
      if (stockEl) {
        var cls = v.stock <= 0 ? 'out' : (v.stock <= 2 ? 'low' : 'ok');
        stockEl.className = 'stock ' + cls;
        stockEl.textContent = v.stock <= 0 ? 'Vyprodáno' : (v.stock <= 2 ? 'Poslední ' + v.stock + ' ks skladem' : 'Skladem');
      }
      if (addBtn) addBtn.disabled = v.stock <= 0;
      if (qtySel) {
        var max = Math.max(1, Math.min(5, v.stock));
        var keep = Math.min(parseInt(qtySel.value, 10) || 1, max);
        qtySel.innerHTML = '';
        for (var i = 1; i <= max; i++) {
          var o = document.createElement('option');
          o.textContent = String(i);
          if (i === keep) o.selected = true;
          qtySel.appendChild(o);
        }
        qtySel.disabled = v.stock <= 0;
      }
      var stage = document.querySelector('.stage');
      if (stage) stage.style.setProperty('--tint', v.hex);
      Array.prototype.forEach.call(document.querySelectorAll('[data-thumb-color]'), function (t) {
        t.classList.toggle('is-active', t.getAttribute('data-thumb-color') === v.c);
      });
      if (stageArt) {
        var phone = stageArt.querySelector('.phone');
        if (phone) {
          phone.style.setProperty('--p', v.hex);
          phone.style.setProperty('--pd', v.pd);
          phone.style.setProperty('--pl', v.pl);
          phone.setAttribute('aria-label', stageArt.getAttribute('data-name') + ' – ' + v.c);
        }
        // fotka konkrétní barvy, pokud ji varianta má
        var img = stageArt.querySelector('img.art-img');
        if (img && v.img && img.getAttribute('src') !== v.img) {
          img.src = v.img;
          img.alt = (stageArt.getAttribute('data-name') || '') + ' – ' + v.c;
        }
      }
    };

    // náhledy barev: vybere barvu (a případně úložiště, kde ta barva je)
    Array.prototype.forEach.call(document.querySelectorAll('[data-thumb-color]'), function (t) {
      t.addEventListener('click', function () {
        var c = t.getAttribute('data-thumb-color');
        var s = checked('storage');
        if (!find(s, c)) {
          for (var i = 0; i < variants.length; i++) { if (variants[i].c === c) { s = variants[i].s; break; } }
          Array.prototype.forEach.call(storageInputs, function (inp) { inp.checked = inp.value === s; });
          update();
        }
        Array.prototype.forEach.call(colorInputs, function (inp) { inp.checked = inp.value === c; });
        update();
      });
    });
    Array.prototype.forEach.call(storageInputs, function (i) { i.addEventListener('change', update); });
    Array.prototype.forEach.call(colorInputs, function (i) { i.addEventListener('change', update); });
    update();
  }

  // (c) přepočet dopravy a platby v pokladně
  var co = document.querySelector('[data-checkout]');
  if (co) {
    var subtotal = parseInt(co.getAttribute('data-subtotal'), 10) || 0;
    var free = parseInt(co.getAttribute('data-free'), 10) || 0;
    var shipT = co.querySelector('[data-ship-total]');
    var payT = co.querySelector('[data-pay-total]');
    var grandT = co.querySelector('[data-grand]');
    var address = co.querySelector('[data-address]');
    var ships = co.querySelectorAll('input[name=shipping]');
    var pays = co.querySelectorAll('input[name=payment]');

    var recalc = function () {
      var sh = co.querySelector('input[name=shipping]:checked');
      var pickup = sh && sh.value === 'osobne';

      Array.prototype.forEach.call(pays, function (p) {
        p.disabled = pickup ? p.value !== 'osobne' : p.value === 'osobne';
      });
      var pay = co.querySelector('input[name=payment]:checked');
      if (!pay || pay.disabled) {
        for (var i = 0; i < pays.length; i++) { if (!pays[i].disabled) { pays[i].checked = true; pay = pays[i]; break; } }
      }

      var shipPrice = 0;
      if (sh) {
        shipPrice = parseInt(sh.getAttribute('data-price'), 10) || 0;
        if (!pickup && free > 0 && subtotal >= free) shipPrice = 0;
      }
      var payPrice = pay ? (parseInt(pay.getAttribute('data-price'), 10) || 0) : 0;

      if (shipT) shipT.textContent = sh ? (shipPrice ? fmt(shipPrice) : 'zdarma') : '–';
      if (payT) payT.textContent = pay ? (payPrice ? fmt(payPrice) : 'zdarma') : '–';
      if (grandT) grandT.textContent = fmt(subtotal + shipPrice + payPrice);

      if (address) {
        address.hidden = !!pickup;
        Array.prototype.forEach.call(address.querySelectorAll('input'), function (i) { i.disabled = !!pickup; });
      }
    };
    Array.prototype.forEach.call(ships, function (i) { i.addEventListener('change', recalc); });
    Array.prototype.forEach.call(pays, function (i) { i.addEventListener('change', recalc); });
    recalc();
  }

  // stín hlavičky po odscrollování
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  // (d) automatické odeslání filtrů
  Array.prototype.forEach.call(document.querySelectorAll('select[data-autosubmit]'), function (s) {
    s.addEventListener('change', function () { if (s.form) s.form.submit(); });
  });
  // galerie fotek kusu (použité telefony)
  Array.prototype.forEach.call(document.querySelectorAll('[data-thumb-src]'), function (t) {
    t.addEventListener('click', function () {
      var img = document.querySelector('.stage .art-big .art-img');
      if (img) { img.src = t.getAttribute('data-thumb-src'); img.removeAttribute('srcset'); }
      Array.prototype.forEach.call(document.querySelectorAll('[data-thumb-src]'), function (x) { x.classList.toggle('is-active', x === t); });
    });
  });

  // (e) detail: spodní nákupní lišta (mobil), navigace sekcí, skupiny parametrů
  var bar = document.querySelector('[data-buybar]');
  var row = document.querySelector('[data-buy-row]');
  if (bar && row && 'IntersectionObserver' in window) {
    var bPrice = bar.querySelector('[data-buybar-price]');
    var bBtn = bar.querySelector('[data-buybar-btn]');
    var mPrice = document.querySelector('[data-price]');
    var mBtn = document.querySelector('[data-add]');
    var sync = function () {
      if (mPrice && bPrice) bPrice.textContent = mPrice.textContent;
      if (mBtn && bBtn) { bBtn.disabled = mBtn.disabled; bBtn.textContent = mBtn.disabled ? 'Vyprodáno' : 'Do košíku'; }
    };
    if (vform) vform.addEventListener('change', function () { setTimeout(sync, 0); });
    sync();
    new IntersectionObserver(function (en) {
      var past = !en[0].isIntersecting && en[0].boundingClientRect.top < 0;
      bar.classList.toggle('is-on', past);
      bar.setAttribute('aria-hidden', past ? 'false' : 'true');
      bBtn.tabIndex = past ? 0 : -1;
    }).observe(row);
  }
  var secLinks = document.querySelectorAll('.pdp-nav a');
  if (secLinks.length && 'IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        Array.prototype.forEach.call(secLinks, function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + x.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Array.prototype.forEach.call(secLinks, function (a) { var t = document.querySelector(a.getAttribute('href')); if (t) secObs.observe(t); });
  }
  var groups = document.querySelectorAll('[data-spec-group]');
  if (groups.length && window.matchMedia) {
    var mq = window.matchMedia('(min-width: 761px)');
    var setGroups = function () { if (mq.matches) Array.prototype.forEach.call(groups, function (g) { g.open = true; }); };
    setGroups();
    if (mq.addEventListener) mq.addEventListener('change', setGroups);
  }
})();
