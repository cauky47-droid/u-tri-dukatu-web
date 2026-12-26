// Výběr cest, rezervace ve třech krocích a stránka Moje cesty. Nic se neodesílá.
(() => {
  const { $, $$, N, cti, uloz, esc, kc, pocet, noci, datum, rozmezi, den, cena, radky, vyber, cesta, zkontroluj, vse, rekni } = OB;
  const osob = v => `${pocet(v.dosp, 'dospělý', 'dospělí', 'dospělých')}${v.deti ? ` a ${pocet(v.deti, 'dítě', 'děti', 'dětí')}` : ''}`;
  const platne = () => vyber().map(v => ({ v, r: cena(v) })), soucty = p => p.reduce((a, { r }) => r ? { celkem: a.celkem + r.celkem, zaloha: a.zaloha + r.zaloha, lidi: Math.max(a.lidi, r.lidi) } : a, { celkem: 0, zaloha: 0, lidi: 0 });
  const prazdno = (h, t, tl) => `<div class="prazdno"><h2>${h}</h2><p>${t}</p><p class="tlacitka">${tl}</p></div>`;
  const naUpravu = id => { try { sessionStorage.setItem('obratnik.uprava', id); } catch { /* nic */ } };

  // ———— výběr ————
  const box = $('#vyber');
  function kresliVyber() {
    const p = platne(); if (!p.length) { box.innerHTML = prazdno('Zatím jste nic nevybrali', 'U cesty zvolte termín, pokoj a počet lidí a přidejte ji sem. Můžete jich mít víc a porovnat si ceny.', '<a class="tl" href="cesty.html">Všechny cesty</a><a class="tl tl-obrys" href="kdy-kam.html">Kdy kam jet</a>'); return; }
    const s = soucty(p), ok = p.filter(x => x.r).length;
    box.innerHTML = `<div class="polozky">${p.map(({ v, r }) => { const c = cesta(v.slug); return `<article class="polozka"><img src="assets/img/${c.slug}-1-720.webp" alt="" width="200" height="150"><div><h2><a href="${c.url}">${esc(c.nazev)}</a></h2><ul><li>${rozmezi(v.termin, c.dny)}, ${noci(c.noci)}</li><li>${osob(v)}</li><li>${esc(c.pokoje[v.pokoj]?.[0])}</li><li>Odlet ${{ prg: 'z Prahy', vie: 'z Vídně', muc: 'z Mnichova' }[v.letiste]}</li></ul>${r ? '' : '<p class="varovani">Tenhle termín už není v prodeji. Vyberte jiný.</p>'}<div class="polozka-tl"><a class="odkaz" href="${c.url}" data-uprav="${v.id}">Upravit</a><button type="button" class="odkaz" data-odeber="${v.id}">Odebrat</button></div></div>${r ? `<dl class="radky">${radky(r.r)}<div class="celkem"><dt>Celkem</dt><dd>${kc(r.celkem)}</dd></div></dl>` : ''}</article>`; }).join('')}</div>
<div class="vyber-pata"><div><p>${ok > 1 ? `Za ${pocet(ok, 'cestu', 'cesty', 'cest')} dohromady` : 'Celkem'}<strong>${kc(s.celkem)}</strong></p><p class="drobne">Teď byste platili ${kc(s.zaloha)}. ${ok > 1 ? 'Pokud si vybíráte jen jednu, ostatní odeberte. ' : ''}Než podepíšete smlouvu, můžete všechno změnit.</p></div>${ok === p.length ? '<a class="tl" href="rezervace.html">Pokračovat k rezervaci</a>' : '<button class="tl" disabled>Nejdřív opravte termín</button>'}</div>`;
  }
  if (box) {
    kresliVyber();
    box.addEventListener('click', e => {
      const u = e.target.closest('[data-uprav]'), o = e.target.closest('[data-odeber]');
      if (u) naUpravu(u.dataset.uprav);
      if (o) { const pred = vyber(); uloz('vyber', pred.filter(v => v.id !== o.dataset.odeber)); kresliVyber(); rekni('Odebráno. <a href="#" data-vratit>Vrátit zpět</a>'); $('[data-vratit]').addEventListener('click', x => { x.preventDefault(); uloz('vyber', pred); kresliVyber(); $('#hlaska').classList.remove('je'); }); ($('a,button', box) || document.body).focus(); }
    });
    addEventListener('pageshow', e => { if (e.persisted) kresliVyber(); });
  }

  // ———— rezervace ————
  const f = $('#rez-form');
  if (f) {
    const p = platne(), kroky = ['kontakt', 'cestujici', 'platba'], s = soucty(p);
    if (!p.length || p.some(x => !x.r)) { $('#rez').innerHTML = `<h1>Rezervace</h1><div id="vyber">${prazdno(p.length ? 'Jeden z termínů už neplatí' : 'Není co rezervovat', p.length ? 'Vraťte se do výběru a zvolte jiný termín.' : 'Nejdřív si vyberte cestu a termín.', p.length ? '<a class="tl" href="vyber.html">Zpět na výběr</a>' : '<a class="tl" href="cesty.html">Všechny cesty</a>')}</div>`; return; }
    $('#souhrn').innerHTML = `<details${matchMedia('(min-width:1001px)').matches ? ' open' : ''}><summary>Vaše ${p.length > 1 ? 'cesty' : 'cesta'}<small>${kc(s.celkem)}, podrobnosti</small></summary>${p.map(({ v, r }) => `<article><h3>${esc(r.c.nazev)}</h3><p>${rozmezi(v.termin, r.c.dny)}<br>${osob(v)}, ${esc(r.c.pokoje[v.pokoj][0]).toLowerCase()}<br>${kc(r.celkem)}</p></article>`).join('')}<dl class="radky"><div class="celkem"><dt>Celkem</dt><dd>${kc(s.celkem)}</dd></div><div><dt>Teď</dt><dd>${kc(s.zaloha)}</dd></div>${s.celkem > s.zaloha ? `<div><dt>Doplatek před odletem</dt><dd>${kc(s.celkem - s.zaloha)}</dd></div>` : ''}</dl><p><a class="odkaz" href="vyber.html">Upravit výběr</a></p></details>`;
    const nejdrive = Math.min(...p.map(x => x.r.dnu)), dospelych = Math.max(...p.map(x => x.v.dosp));
    $('#osoby').innerHTML = Array.from({ length: s.lidi }, (_, i) => { const dite = i >= dospelych; return `<fieldset class="osoba"><legend>${dite ? 'Dítě' : i ? `${i + 1}. cestující` : '1. cestující'}</legend><div class="mrizka">${[['j', 'Jméno', 'text', 'given-name'], ['p', 'Příjmení', 'text', 'family-name'], ['n', 'Datum narození', 'date', 'bday']].map(([k, n, t, ac]) => `<div class="pole"><label for="o${i}${k}">${n}</label><input id="o${i}${k}" name="o${i}${k}" type="${t}" required autocomplete="${i ? 'off' : ac}"${t === 'date' ? ` min="1920-01-01" max="${new Date().getFullYear()}-12-31"` : ''}${dite ? ' data-dite' : ''}><p class="chyba" id="o${i}${k}-ch" hidden></p></div>`).join('')}</div></fieldset>`; }).join('');
    // platby, které pro tuhle částku nebo datum nejdou
    N.platby.forEach(x => { const r = $('#platba-' + x.id), proc = x.minDnu && nejdrive < x.minDnu ? `Letíte za ${nejdrive} dnů, opci už nejde držet.` : x.max && s.zaloha > x.max ? `Teď se platí ${kc(s.zaloha)}, to je na kartu moc.` : ''; if (proc) { r.disabled = true; $('small', r.closest('label')).textContent = proc; } });

    // rozepsaný formulář
    const pole = () => $$('input,select,textarea', f), rozep = cti('rozepsano', {});
    pole().forEach(x => { const h = rozep[x.id]; if (h === undefined || x.disabled) return; if (x.type === 'checkbox' || x.type === 'radio') { if (x.id !== 'souhlas') x.checked = h; } else x.value = h; });
    let hotovo = false;
    f.addEventListener('input', () => { if (!hotovo) uloz('rozepsano', Object.fromEntries(pole().map(x => [x.id, x.type === 'checkbox' || x.type === 'radio' ? x.checked : x.value]))); firma(); });
    const zvolena = () => N.platby.find(x => x.id === $('[name=platba]:checked', f)?.value), firma = () => { $('#firma').hidden = !zvolena()?.firma; }; firma();

    const sekce = k => $(`[data-krok-id=${k}]`, f), neskryte = k => { const s0 = sekce(k), byl = s0.hidden; s0.hidden = false; const ok = $$('input,select,textarea', s0).every(x => !x.offsetParent || !x.required || x.value.trim()); s0.hidden = byl; return ok; };
    let ted = '';
    function ukaz(k, focus) {
      if (!kroky.includes(k)) k = 'kontakt'; const i = kroky.indexOf(k), chybi = kroky.slice(0, i).find(x => !neskryte(x)); if (chybi) k = chybi;
      ted = k; const n = kroky.indexOf(k);
      kroky.forEach(x => { sekce(x).hidden = x !== k; });
      $$('#kroky li').forEach((li, j) => { li.className = j < n ? 'hotov' : j === n ? 'zde' : ''; const a = $('a', li); j === n ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); j > n ? a.setAttribute('aria-disabled', 'true') : a.removeAttribute('aria-disabled'); });
      if (k === 'cestujici' && !$('#o0j').value) { $('#o0j').value = $('#jmeno').value; $('#o0p').value = $('#prijmeni').value; }
      if (focus) { $('h2', sekce(k)).focus({ preventScroll: true }); $('#rez').scrollIntoView({ block: 'start' }); }
      if (location.hash.slice(1) !== k && chybi !== undefined) history.replaceState(null, '', '#' + k);
    }
    const vek = () => $$('input[type=date]', sekce('cestujici')).every(x => {
      if (!x.value) return true; const n = den(x.value), let0 = Math.min(...p.map(y => +den(y.v.termin))), o = new Date(let0), let_ = o.getFullYear() - n.getFullYear() - (o.getMonth() < n.getMonth() || (o.getMonth() === n.getMonth() && o.getDate() < n.getDate()) ? 1 : 0), m = $('#' + x.id + '-ch'), min = Math.max(...p.map(y => y.r.c.minVek));
      const ch = let_ < 0 ? 'Datum je v budoucnosti.' : 'dite' in x.dataset && let_ > 11 ? 'V den odletu už bude mít víc než 11 let, zadejte ho ve výběru jako dospělého.' : !('dite' in x.dataset) && let_ < 12 ? 'Děti do 11 let zadejte ve výběru jako děti, ušetříte.' : let_ < min ? `Na tuhle cestu bereme cestující od ${min} let.` : '';
      m.hidden = !ch; m.textContent = ch; ch ? x.setAttribute('aria-invalid', 'true') : x.removeAttribute('aria-invalid'); if (ch) x.focus(); return !ch;
    });
    f.addEventListener('click', e => { const b = e.target.closest('[data-dal]'); if (!b) return; const kam = b.dataset.dal, vpred = kroky.indexOf(kam) > kroky.indexOf(ted); if (vpred && (!vse(sekce(ted)) || (ted === 'cestujici' && !vek()))) return; location.hash === '#' + kam ? ukaz(kam, true) : (location.hash = kam); });
    $('#kroky').addEventListener('click', e => { const a = e.target.closest('a'); if (a?.hasAttribute('aria-disabled')) e.preventDefault(); });
    addEventListener('hashchange', () => { if (!hotovo && kroky.includes(location.hash.slice(1))) ukaz(location.hash.slice(1), true); });
    f.addEventListener('submit', e => {
      e.preventDefault(); if (ted !== 'platba') { $('[data-dal]:not(.odkaz)', sekce(ted)).click(); return; } if (!vse(sekce('platba'))) return;
      const pl = zvolena(), cislo = `U${String(Date.now()).slice(-6)}`;
      uloz('objednavky', [{ cislo, kdy: new Date().toISOString(), platba: pl.id, polozky: p.map(({ v, r }) => ({ ...v, celkem: r.celkem, zaloha: r.zaloha, doplatek: r.doplatek, doplatekDo: r.doplatek ? r.doplatekDo.toISOString() : null })) }, ...cti('objednavky', [])]);
      hotovo = true; uloz('vyber', []); uloz('rozepsano', {}); $('#rez').hidden = true; const h = $('#hotovo'); h.hidden = false;
      h.innerHTML = `<div class="hotovo-box"><div><h1 tabindex="-1">Tady ukázka končí</h1><p>Žádná cesta se nerezervovala, nic se neodeslalo ani nezaplatilo. Firma, ceny i termíny jsou smyšlené.</p><p>U skutečné kanceláře byste teď ${pl.nula ? 'měli místa držená na 48 hodin a zálohu platili až po potvrzení' : `dostali smlouvu a pokyny k platbě ${kc(s.zaloha)}`}. Zkušební rezervaci ${cislo} najdete na stránce Moje cesty, uloženou jen v tomhle prohlížeči.</p><p class="tlacitka"><a class="tl" href="ucet.html">Moje cesty</a><a class="tl tl-obrys" href="cesty.html">Další cesty</a></p></div><figure><img src="assets/img/${p[0].r.c.slug}-2-720.webp" alt=""></figure></div>`;
      $('h1', h).focus(); scrollTo(0, 0);
    });
    ukaz(location.hash.slice(1));
  }

  // ———— moje cesty ————
  const moje = $('#moje');
  if (moje) {
    const kresli = () => {
      const o = cti('objednavky', []);
      moje.innerHTML = o.length ? o.flatMap(b => b.polozky.filter(v => cesta(v.slug)).map(v => { const c = cesta(v.slug), do_ = v.doplatekDo && new Date(v.doplatekDo), dnu = OB.zaDnu(v.termin);
        return `<article class="moje"><div class="moje-hlava"><h2><a href="${c.url}">${esc(c.nazev)}</a></h2><p>${dnu > 0 ? `Odlet za ${pocet(dnu, 'den', 'dny', 'dnů')}` : 'Odlétáte dnes, nebo už jste zpátky'}</p></div><p>${rozmezi(v.termin, c.dny)}, ${osob(v)}. Zkušební rezervace ${esc(b.cislo)}.</p><div class="moje-telo"><div><h3>Než odletíte</h3><ul><li><b>Podepsat smlouvu</b>Přišla by e-mailem do druhého pracovního dne.</li><li><b>${c.zona === 'evropa' ? 'Zkontrolovat občanky' : 'Zkontrolovat pasy'}</b>${c.zona === 'evropa' ? 'Stačí platnost po dobu cesty.' : 'Platnost aspoň šest měsíců po návratu.'} <a href="doklady-a-viza.html">Doklady a víza</a></li><li><b>Letenky a program</b>Tři týdny před odletem, ${datum(new Date(+den(v.termin) - 21 * 864e5))}.</li></ul></div><div><h3>Platby</h3><ul class="platby-plan"><li><span>${v.doplatek ? 'Záloha' : 'Celá cena'}, do 7 dnů od smlouvy</span><span>${kc(v.zaloha)}</span></li>${v.doplatek ? `<li><span>Doplatek do ${datum(do_)}</span><span>${kc(v.doplatek)}</span></li>` : ''}<li><b>Celkem</b><b>${kc(v.celkem)}</b></li></ul><button type="button" class="odkaz" data-smaz="${esc(b.cislo)}">Smazat z ukázky</button></div></div></article>`; })).join('')
        : prazdno('Zatím tu žádná cesta není', 'Projděte rezervací až do konce a uvidíte, jak by vypadal přehled plateb a dokladů.', '<a class="tl" href="cesty.html">Vybrat cestu</a>');
    };
    kresli(); moje.addEventListener('click', e => { const b = e.target.closest('[data-smaz]'); if (b) { uloz('objednavky', cti('objednavky', []).filter(x => x.cislo !== b.dataset.smaz)); kresli(); rekni('Smazáno.'); } });
  }
})();
