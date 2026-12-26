// Společné: úložiště, výpočet ceny, hlavička, hledání, oblíbené. Ostatní skripty používají window.OB.
(() => {
  const cesty = window.CESTY, N = window.NASTAVENI, $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
  const mesice = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
  const mesiceV = ['v lednu', 'v únoru', 'v březnu', 'v dubnu', 'v květnu', 'v červnu', 'v červenci', 'v srpnu', 'v září', 'v říjnu', 'v listopadu', 'v prosinci'];

  // Prohlížeč může úložiště zakázat; pak web funguje jen v rámci jedné stránky.
  const pamet = {};
  const cti = (k, jinak) => { try { return JSON.parse(localStorage.getItem('obratnik.' + k)) ?? pamet[k] ?? jinak; } catch { return pamet[k] ?? jinak; } };
  const uloz = (k, v) => { pamet[k] = v; try { localStorage.setItem('obratnik.' + k, JSON.stringify(v)); } catch { /* zůstane v paměti */ } document.dispatchEvent(new CustomEvent('ob:zmena', { detail: k })); };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`);
  const kc = n => `${n < 0 ? '−' : ''}${String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}\u00a0Kč`;
  const pocet = (n, a, b, c) => `${n}\u00a0${n === 1 ? a : n > 1 && n < 5 ? b : c}`;
  const nCest = n => pocet(n, 'cesta', 'cesty', 'cest'), noci = n => pocet(n, 'noc', 'noci', 'nocí');
  const den = s => { const [r, m, d] = s.split('-').map(Number); return new Date(r, m - 1, d); };
  const dnes = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const posun = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const zaDnu = s => Math.round((den(s) - dnes()) / 864e5);
  const datum = d => `${d.getDate()}.\u00a0${d.getMonth() + 1}.\u00a0${d.getFullYear()}`;
  const rozmezi = (s, dny) => { const a = den(s), b = posun(a, dny - 1); return `${a.getDate()}.\u00a0${a.getMonth() + 1}.${a.getFullYear() === b.getFullYear() ? '' : `\u00a0${a.getFullYear()}`} až ${datum(b)}`; };
  const cesta = slug => cesty.find(c => c.slug === slug);

  /** Budoucí termíny cesty. Odlety, které už proběhly nebo jsou za méně než tři dny, se nenabízejí. */
  const terminy = c => c.terminy.map(t => { const [d, m, p, a] = t.split(':'), bezna = c.cena + (+p || 0); return { datum: d, mist: +m, bezna, cena: +a || bezna, akce: !!+a }; }).filter(t => zaDnu(t.datum) >= 3);
  const od = c => { const t = terminy(c); return t.length ? Math.min(...t.map(x => x.cena)) : c.cena; };

  /** Rozpis ceny. v = {slug, termin, dosp, deti, pokoj, letiste, business, pojisteni, odvoz} */
  function cena(v) {
    const c = cesta(v.slug), t = c && terminy(c).find(x => x.datum === v.termin); if (!t) return null;
    const lidi = v.dosp + v.deti, r = [[`${pocet(v.dosp, 'dospělý', 'dospělí', 'dospělých')} × ${kc(t.cena)}`, v.dosp * t.cena]];
    if (v.deti) { const x = Math.round(t.cena * (1 - N.dite) / 100) * 100; r.push([`${pocet(v.deti, 'dítě', 'děti', 'dětí')} × ${kc(x)}`, v.deti * x]); }
    // lichý dospělý bez dítěte bydlí v pokoji sám; u celé lodi platí doplatek jen ten, kdo pluje úplně sám
    if (c.celaLod ? lidi === 1 : v.dosp % 2 && !v.deti) r.push([c.celaLod ? 'Doplatek za loď pro jednoho' : 'Samostatný pokoj pro jednoho', Math.round(t.cena * c.single / 100) * 100]);
    const [pn, px] = c.pokoje[v.pokoj] || c.pokoje[0]; if (px) r.push([pn, px * v.dosp]);
    const l = N.letiste.find(x => x.id === v.letiste); if (l?.pripl) r.push([`Odlet ${l.id === 'vie' ? 'z Vídně' : 'z Mnichova'}`, l.pripl * lidi]);
    if (v.business && c.business) r.push(['Business class', c.business * lidi]);
    if (v.pojisteni) r.push(['Pojištění', N.pojisteni[c.zona] * lidi]);
    if (v.odvoz) r.push(['Odvoz z domu', N.odvoz]);
    const celkem = r.reduce((a, x) => a + x[1], 0), dnu = zaDnu(t.datum), vse = dnu <= N.zaloha.doplatekDnu;
    const zaloha = vse ? celkem : Math.round(celkem * N.zaloha.pct / 100 / 100) * 100;
    return { c, t, r, lidi, celkem, dnu, vse, zaloha, doplatek: celkem - zaloha, doplatekDo: posun(den(t.datum), -N.zaloha.doplatekDnu) };
  }
  const radky = r => r.map(([n, x]) => `<div><dt>${esc(n)}</dt><dd>${kc(x)}</dd></div>`).join('');

  // ———— hláška dole ————
  let casovac; const hlaska = $('#hlaska');
  const rekni = html => { hlaska.innerHTML = html; hlaska.classList.add('je'); clearTimeout(casovac); casovac = setTimeout(() => hlaska.classList.remove('je'), 5000); };

  // ———— oblíbené a počty v hlavičce ————
  const oblibene = () => cti('oblibene', []).filter(cesta), vyber = () => cti('vyber', []).filter(v => cesta(v.slug));
  function prekresli() {
    const o = oblibene(), n = { oblibene: o.length, vyber: vyber().length };
    $$('[data-pocet]').forEach(b => { const x = n[b.dataset.pocet]; b.hidden = !x; b.textContent = x; });
    $$('[data-oblibit]').forEach(b => b.setAttribute('aria-pressed', o.includes(b.dataset.oblibit)));
    const s = $('#oblibene'); if (s) { $$('.karta', s).forEach(k => { k.hidden = !o.includes(k.dataset.slug); }); $('#oblibene-nic').hidden = !!o.length; }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-oblibit]');
    if (b) { const s = b.dataset.oblibit, o = oblibene(), je = o.includes(s); uloz('oblibene', je ? o.filter(x => x !== s) : [...o, s]); rekni(je ? 'Odebráno z oblíbených.' : 'Uloženo. <a href="oblibene.html">Otevřít oblíbené</a>'); }
    if (e.target.closest('[data-smazat-vse]')) { ['vyber', 'oblibene', 'objednavky', 'rozepsano'].forEach(k => { delete pamet[k]; try { localStorage.removeItem('obratnik.' + k); } catch { /* nic */ } }); prekresli(); rekni('Uložené údaje jsou smazané.'); }
  });
  document.addEventListener('ob:zmena', prekresli); addEventListener('storage', prekresli); addEventListener('pageshow', prekresli);

  // ceny „od" a štítky podle toho, které termíny ještě platí
  $$('.karta').forEach(k => { const c = cesta(k.dataset.slug), x = $('[data-od]', k), s = $('[data-stitek]', k); if (x) x.textContent = kc(od(c)); if (s) s.hidden = !terminy(c).some(t => t.akce); });

  // ———— zásuvky (nabídka, filtry) ————
  function zasuvka(el, tl, pri) {
    const zavri = () => { if (!el.classList.contains('otevrena')) return; el.classList.remove('otevrena'); document.documentElement.classList.remove('zamek'); tl.setAttribute('aria-expanded', 'false'); tl.focus(); };
    tl.addEventListener('click', () => { el.classList.add('otevrena'); document.documentElement.classList.add('zamek'); tl.setAttribute('aria-expanded', 'true'); setTimeout(() => $('button,a', el)?.focus(), 30); });
    el.addEventListener('click', e => { if (e.target.closest(pri)) zavri(); });
    addEventListener('keydown', e => {
      if (!el.classList.contains('otevrena')) return;
      if (e.key === 'Escape') zavri();
      if (e.key === 'Tab') { const f = $$('a,button,input,select,summary', el).filter(x => x.offsetParent), a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    addEventListener('pointerdown', e => { if (el.classList.contains('otevrena') && !el.contains(e.target)) { e.preventDefault(); zavri(); } });
    addEventListener('resize', () => { if (el.classList.contains('otevrena') && !tl.offsetParent) zavri(); });
    return zavri;
  }
  zasuvka($('#nav'), $('#nav-otevri'), '[data-nav-zavri]');

  // ———— hledání ————
  const hl = $('#hledani'), hp = $('#hledani-pole'), hv = $('#hledani-vysledky');
  const holy = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const vic = { 'maledivy-atol-baa': 'manty šnorchlování pláž moře', 'polynesie-tahiti-bora-bora': 'tichomoří velryby laguna', 'seychely-tri-ostrovy': 'pláž želvy', 'tanzanie-serengeti-zanzibar': 'safari lvi lev pakoně žirafy', 'botswana-okavango': 'safari sloni slon lvi lev mokoro', 'rwanda-gorily': 'gorily opice šimpanzi', 'japonsko-kjoto-naosima': 'sakury fudži onsen', 'maroko-marrakes-sahara': 'poušť velbloudi duny', 'indie-radzasthan': 'tygři paláce tádž mahal', 'peru-machu-picchu-titicaca': 'inkové andy lamy', 'patagonie-torres-del-paine': 'pumy ledovec trek argentina chile', 'island-zimni': 'polární záře ledovec velryby', 'lofoty-reine': 'polární záře ryby orli norsko', 'antarktida-expedicni-plavba': 'tučňáci tučňák velryby led loď', 'egypt-dahabija-po-nilu': 'pyramidy chrámy loď', 'kyklady-plachetnice': 'santorini milos naxos jachta', 'amalfi-capri': 'neapol positano loď', 'toskansko-val-d-orcia': 'víno lanýže siena florencie' };
  function hledej() {
    const q = holy(hp.value.trim()).split(/\s+/).filter(Boolean).map(x => x.length > 4 ? x.replace(/[aeiouy]$/, '') : x);   // želva najde i želvy
    const najdi = c => { const t = holy([c.nazev, c.zeme, c.oblast, c.claim, c.mista, vic[c.slug], c.kat.map(k => N.kategorie[k].nazev).join(' ')].join(' ')); return q.every(x => t.split(/[^a-z0-9]+/).some(s => s.startsWith(x)) || (x.length > 3 && t.includes(x))); };
    const n = q.length ? cesty.filter(najdi) : cesty.slice(0, 4), cl = q.length ? N.clanky.filter(a => q.every(x => holy(a.nazev).includes(x))) : [];
    hv.innerHTML = (q.length ? '' : '<p class="hledani-pozn">Teď se nejčastěji prohlíží</p>') + n.slice(0, 7).map(c => `<a class="nalez" href="${c.url}"><img src="assets/img/${c.slug}-1-720.webp" alt="" width="88" height="60"><span><b>${esc(c.nazev)}</b><small>${esc(c.zeme)}, ${noci(c.noci)}</small></span><span>od ${kc(od(c))}</span></a>`).join('')
      + cl.map(a => `<p class="hledani-pozn">Článek: <a href="${a.url}">${esc(a.nazev)}</a></p>`).join('')
      + (q.length && !n.length && !cl.length ? `<p class="hledani-pozn">Na „${esc(hp.value.trim())}“ nic nemáme. <a href="na-miru.html">Napište nám</a>, možná to zvládneme na míru.</p>` : '');
  }
  $('#hledat-otevri').addEventListener('click', () => { hledej(); hl.showModal(); hp.focus(); });
  hp.addEventListener('input', hledej);
  $('#hledani-form').addEventListener('submit', e => { e.preventDefault(); const a = $('a', hv); if (hp.value.trim() && a) location.href = a.href; });
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-zavri]')) d.close(); }));

  // ———— kontrola polí ————
  const vzory = {
    email: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Zkontrolujte e-mail, třeba jana@seznam.cz.'], telefon: [/^(\+\d{1,3})?\d{9,12}$/, 'Telefon má mít aspoň devět číslic.', s => s.replace(/[\s()/-]/g, '')],
    psc: [/^\d{5}$/, 'PSČ má pět číslic.', s => s.replace(/\s/g, '')], ico: [/^\d{8}$/, 'IČO má osm číslic.', s => s.replace(/\s/g, '')],
  };
  function zkontroluj(p) {
    const h = p.type === 'checkbox' ? p.checked : p.value.trim(), [re, text, uprav] = vzory[p.dataset.vzor] || []; let ch = '';
    if (p.required && !h) ch = p.type === 'checkbox' ? 'Bez souhlasu to nejde dokončit.' : p.tagName === 'SELECT' ? 'Vyberte jednu možnost.' : 'Tohle pole je potřeba vyplnit.';
    else if (h && re && !re.test(uprav ? uprav(h) : h)) ch = text;
    else if (p.type === 'number' && (+h < +p.min || +h > +p.max)) ch = `Zadejte číslo od ${p.min} do ${p.max}.`;
    const m = document.getElementById(p.id + '-ch'); if (m) { m.hidden = !ch; m.textContent = ch; }
    ch ? p.setAttribute('aria-invalid', 'true') : p.removeAttribute('aria-invalid');
    if (m) { const d = (p.getAttribute('aria-describedby') || '').split(' ').filter(x => x && x !== m.id); if (ch) d.push(m.id); d.length ? p.setAttribute('aria-describedby', d.join(' ')) : p.removeAttribute('aria-describedby'); }
    return !ch;
  }
  /** Zkontroluje všechna viditelná pole a skočí na první chybu. */
  const vse = k => { const spatne = $$('input,select,textarea', k).filter(p => p.offsetParent && !p.disabled && !zkontroluj(p)); spatne[0]?.focus(); return !spatne.length; };
  // chyba mizí už při psaní; při opuštění pole by stránka poskočila pod prstem a klepnutí na tlačítko by minulo
  document.addEventListener('input', e => { if (e.target.matches('form[novalidate] [aria-invalid]')) zkontroluj(e.target); });

  window.OB = { cesty, N, $, $$, mesice, mesiceV, cti, uloz, esc, kc, pocet, nCest, noci, den, dnes, zaDnu, datum, rozmezi, cesta, terminy, od, cena, radky, rekni, vyber, oblibene, zasuvka, zkontroluj, vse };
  prekresli();
})();
