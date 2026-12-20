(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const czk = n => new Intl.NumberFormat('cs-CZ').format(n) + '\u00a0Kč';

  // Menu
  const tg = $('.nav-toggle');
  tg && tg.addEventListener('click', () => { const o = $('#mainnav').classList.toggle('open'); tg.setAttribute('aria-expanded', o); });

  // Kopírování sdílecího odkazu
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const u = b.dataset.copy, done = () => { const t = b.textContent; b.textContent = 'Zkopírováno ✓'; setTimeout(() => { b.textContent = t; }, 2000); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(u).then(done, () => prompt('Zkopírujte odkaz:', u));
    else prompt('Zkopírujte odkaz:', u);
  });

  // Toast
  let tt;
  function toast(html) { const t = $('#toast'); t.innerHTML = html; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 5000); }

  // Přidání do košíku bez reloadu
  $$('.add-form').forEach(f => f.addEventListener('submit', async ev => {
    ev.preventDefault();
    const b = $('button:not([data-step])', f); b.disabled = true;
    try {
      const r = await fetch(f.action, { method: 'POST', body: new FormData(f) });
      const d = await r.json();
      if (!d.ok) { toast('<p>' + d.message + '</p>'); return; }
      const c = $('[data-cart-count]'); c.textContent = d.count; c.hidden = false;
      toast(`<img src="${d.image}" alt=""><div><p><b>${d.message}</b><br>${d.name}</p><a class="btn btn-sm btn-gold" href="${$('.cart-link').href}">Přejít do košíku</a></div>`);
    } catch (e) { f.submit(); } finally { b.disabled = false; }
  }));

  // +/- množství
  $$('.qty').forEach(q => {
    const i = $('input', q);
    $$('[data-step]', q).forEach(b => b.addEventListener('click', () => {
      const v = Math.max(+i.min || 0, Math.min(+i.max || 99, (+i.value || 0) + +b.dataset.step));
      if (v !== +i.value) { i.value = v; i.dispatchEvent(new Event('change')); }
    }));
  });
  $$('[data-autosubmit]').forEach(i => i.addEventListener('change', () => {
    const h = document.createElement('input'); h.type = 'hidden'; h.name = 'update'; h.value = 1; i.form.append(h); i.form.submit();
  }));

  // Galerie + lightbox: miniatury, šipky na obrazovce, klávesy ← →, swipe na mobilu
  const chev = d => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
  const navBtn = (cls, d) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls + (d < 0 ? ' prev' : ' next'); b.setAttribute('aria-label', d < 0 ? 'Předchozí fotografie' : 'Další fotografie'); b.innerHTML = chev(d); return b; };
  const swipe = (el, fn) => {
    let x0 = null, y0 = 0;
    el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', e => {
      if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) fn(dx < 0 ? 1 : -1);
    }, { passive: true });
  };
  $$('[data-gallery]').forEach(g => {
    const box = $('.g-main', g), main = $('.g-main img', g), a = $('[data-zoom]', g), thumbs = $$('.g-thumbs button', g), n = thumbs.length;
    if (!main) return;
    let idx = Math.max(0, thumbs.findIndex(b => b.hasAttribute('aria-current'))), lbImg = null;
    const cnt = document.createElement('span'); cnt.className = 'g-count'; cnt.setAttribute('aria-live', 'polite');
    const show = i => {
      idx = (i + n) % n; const src = thumbs[idx].dataset.src;
      main.src = src; if (a) a.href = src; if (lbImg) lbImg.src = src;
      thumbs.forEach(x => x.removeAttribute('aria-current')); thumbs[idx].setAttribute('aria-current', 'true');
      cnt.textContent = `${idx + 1} / ${n}`;
      new Image().src = thumbs[(idx + 1) % n].dataset.src; // přednačíst další
    };
    thumbs.forEach((b, i) => b.addEventListener('click', () => show(i)));
    if (n > 1) {
      const p = navBtn('g-nav', -1), nx = navBtn('g-nav', 1);
      p.addEventListener('click', () => show(idx - 1)); nx.addEventListener('click', () => show(idx + 1));
      box.append(p, nx, cnt); cnt.textContent = `${idx + 1} / ${n}`;
      swipe(box, d => show(idx + d));
      document.addEventListener('keydown', e => {
        if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey) return;
        const t = document.activeElement;
        if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
        const r = box.getBoundingClientRect(); if (!lbImg && (r.bottom < 0 || r.top > innerHeight)) return; // galerie mimo obrazovku
        e.preventDefault(); show(idx + (e.key === 'ArrowLeft' ? -1 : 1));
      });
    }
    a && a.addEventListener('click', ev => {
      ev.preventDefault();
      const lb = document.createElement('div'); lb.className = 'lightbox'; lb.tabIndex = -1;
      lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', main.alt);
      lbImg = document.createElement('img'); lbImg.src = a.href; lbImg.alt = main.alt; lb.append(lbImg);
      const close = () => { if (!lb.parentNode) return; lb.remove(); lbImg = null; a.focus(); };
      if (n > 1) {
        const p = navBtn('lb-nav', -1), nx = navBtn('lb-nav', 1), c = cnt.cloneNode(); c.className = 'lb-count';
        const upd = () => { c.textContent = `${idx + 1} / ${n}`; };
        p.addEventListener('click', e => { e.stopPropagation(); show(idx - 1); upd(); });
        nx.addEventListener('click', e => { e.stopPropagation(); show(idx + 1); upd(); });
        lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); show(idx + (e.key === 'ArrowLeft' ? -1 : 1)); upd(); } });
        swipe(lb, d => { show(idx + d); upd(); });
        lb.append(p, nx, c); upd();
      }
      const x = document.createElement('button'); x.type = 'button'; x.className = 'lb-close'; x.setAttribute('aria-label', 'Zavřít'); x.textContent = '×';
      lb.append(x);
      lb.addEventListener('click', close);
      lb.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
      document.body.append(lb); lb.focus();
    });
  });

  // Odpočty
  let skew = 0;
  function fmt(s) {
    if (s <= 0) return 'Ukončeno';
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    if (d > 0) return `${d} d ${h} h ${m} min`;
    return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0');
  }
  function tick() {
    const now = Date.now() / 1000 + skew;
    $$('.countdown[data-end]').forEach(c => { const left = Math.round(c.dataset.end - now); c.textContent = fmt(left); c.classList.toggle('urgent', left > 0 && left < 600); });
  }
  if ($('.countdown[data-end]')) { tick(); setInterval(tick, 1000); }

  // Živá aktualizace aukční položky
  const bb = $('[data-poll]');
  if (bb) {
    let lastCount = null;
    const set = (k, v) => { const el = $(`[data-k="${k}"]`); if (el) el.textContent = v; };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    async function poll() {
      try {
        const d = await (await fetch(bb.dataset.poll, { cache: 'no-store' })).json();
        skew = d.serverTs - Date.now() / 1000;
        set('price', czk(d.price)); set('count', d.count); set('min', czk(d.min));
        set('label', d.closed ? (d.hasBids ? 'Konečná cena' : 'Neprodáno') : (d.hasBids ? 'Aktuální cena' : 'Vyvolávací cena'));
        set('ends', new Date(d.endsTs * 1000).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        const cd = $('[data-k="countdown"]'); if (cd && !d.notStarted) cd.dataset.end = d.endsTs;
        if (d.leader) set('leader', d.you === 'leading' ? 'Vy' : d.leader);
        const y = $('[data-k="you"]');
        if (y) {
          y.textContent = d.you === 'leading' ? 'Vedete. Vaše maximum: ' + czk(d.yourMax) : d.you === 'outbid' ? 'Byli jste přehozeni. Vaše maximum ' + czk(d.yourMax) + ' nestačí.' : d.you === 'won' ? 'Gratulujeme, položku jste vydražili.' : '';
          y.classList.toggle('outbid', d.you === 'outbid');
        }
        const amt = $('#amount');
        if (amt) { amt.dataset.min = d.min; if ((parseInt(amt.value.replace(/\D/g, ''), 10) || 0) < d.min && document.activeElement !== amt) amt.value = d.min; }
        if (lastCount !== null && d.count !== lastCount) {
          $('[data-k="history"]').innerHTML = d.history.map((h, i) => `<li${i === 0 ? ' class="fresh"' : ''}><span>${esc(h.who)}${h.auto ? ' <small>(auto)</small>' : ''}</span><b>${czk(h.amount)}</b><time>${h.at}</time></li>`).join('');
        }
        lastCount = d.count;
        if (d.closed && $('[data-bidform]')) { location.reload(); return; }
      } catch (e) { /* síť – zkusíme znovu */ }
      setTimeout(poll, document.hidden ? 15000 : 4000);
    }
    poll();
  }
  $$('[data-amount]').forEach(b => b.addEventListener('click', () => { const a = $('#amount'); a.value = b.dataset.amount; a.focus(); }));
  const bf = $('[data-bidform]');
  bf && bf.addEventListener('submit', ev => {
    const a = $('#amount'), v = parseInt(a.value.replace(/\D/g, ''), 10) || 0;
    if (v < +a.dataset.min) { ev.preventDefault(); toast('<p>Minimální příhoz je ' + czk(+a.dataset.min) + '.</p>'); return; }
    if (!confirm('Závazně přihodit s maximem ' + czk(v) + '?')) ev.preventDefault();
  });

  // Doprava a platba – dostupnost plateb a přepočet souhrnu
  const sf = $('#shipform');
  if (sf) {
    const total = +sf.dataset.total;
    const row = (k, r) => {
      const l = $(`[data-sum="${k}-l"]`, sf), v = $(`[data-sum="${k}"]`, sf);
      l.hidden = v.hidden = !r;
      if (r) { l.textContent = r.dataset.label; v.textContent = +r.dataset.price ? czk(+r.dataset.price) : 'zdarma'; }
    };
    const upd = () => {
      const s = $('input[name=shipping]:checked', sf);
      $$('input[name=payment]', sf).forEach(r => {
        const only = r.dataset.only ? r.dataset.only.split(',') : null;
        const ok = r.dataset.okmax === '1' && (!s || !only || only.includes(s.value));
        r.disabled = !ok; r.closest('.opt').classList.toggle('disabled', !ok);
        if (!ok && r.checked) r.checked = false;
      });
      const p = $('input[name=payment]:checked', sf);
      row('ship', s); row('pay', p);
      $('[data-grand]', sf).textContent = czk(total + (s ? +s.dataset.price : 0) + (p ? +p.dataset.price : 0));
      $$('.pickup input', sf).forEach(i => { i.required = !!(s && i.closest('[data-pickup-for]').dataset.pickupFor === s.value); });
    };
    sf.addEventListener('change', upd); upd();
    $$('[data-packeta]', sf).forEach(b => b.addEventListener('click', () => {
      if (!window.Packeta) return;
      Packeta.Widget.pick(b.dataset.packeta, p => { if (p) $('input[name=pickup]', sf).value = `${p.name}, ${p.street}, ${p.city} (ID ${p.id})`; }, { country: 'cz', language: 'cs' });
    }));
  }
  $$('[data-toggle]').forEach(c => { const t = $(c.dataset.toggle); c.addEventListener('change', () => { t.hidden = !c.checked; }); });
  $$('form').forEach(f => f.addEventListener('submit', () => { const b = $('[data-once]', f); if (b) setTimeout(() => { b.disabled = true; b.textContent = 'Odesílám…'; }, 0); }));

  // QR platba
  window.addEventListener('load', () => $$('canvas[data-qr]').forEach(c => {
    if (!window.qrcode) return;
    const q = qrcode(0, 'M'); q.addData(c.dataset.qr); q.make();
    const n = q.getModuleCount(), s = Math.floor(c.width / (n + 2)), off = Math.floor((c.width - s * n) / 2), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(off + k * s, off + r * s, s, s);
  }));
})();

// Rozbalovací menu „Obchod“: zavřít kliknutím mimo nebo klávesou Esc
document.addEventListener('click', e => { document.querySelectorAll('.nav-dd details[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.nav-dd details[open]').forEach(d => { d.open = false; d.querySelector('summary').focus(); }); });
