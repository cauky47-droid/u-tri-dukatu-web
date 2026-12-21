// ==UserScript==
// @name         Bazos a Sbazar vyplnovac Fenix Mobile
// @namespace    fenix-bazos
// @version      1.7
// @description  Vyplni inzerat na Bazosi. Odeslani a SMS potvrzuje uzivatel.
// @match        https://*.bazos.cz/*
// @match        https://sbazar.cz/*
// @match        https://*.sbazar.cz/*
// @grant        none
// @downloadURL  https://raw.githubusercontent.com/cauky47-droid/u-tri-dukatu-web/ccr-dcf0205c-b5j0zv/b.user.js
// @updateURL    https://raw.githubusercontent.com/cauky47-droid/u-tri-dukatu-web/ccr-dcf0205c-b5j0zv/b.user.js
// ==/UserScript==
// Jen vyplní formulář. Odeslat, opsat kontrolní kód a SMS kód musíte vy – nic se neodesílá samo.
(function () {
  'use strict';
  const DATA = [{"slug": "iphone-18-pro-max", "name": "iPhone 18 Pro Max", "specs": ["Displej 6,9\" Super Retina XDR, ProMotion 120 Hz, Always-On", "Čip A20 Pro (2 nm) s Apple Intelligence", "Tři 48 Mpx fotoaparáty, hlavní s variabilní clonou", "Periskopový teleobjektiv, menší Dynamic Island", "5G modem Apple C2, Wi-Fi 7, USB-C, MagSafe", "Odolnost IP68"], "storages": [{"s": "256 GB", "p": 29990}, {"s": "512 GB", "p": 34690}, {"s": "1 TB", "p": 44190}, {"s": "2 TB", "p": 58390}], "colors": {"Černá": "iphone-18-pro-max-cerna.jpg", "Stříbrná": "iphone-18-pro-max-stribrna.jpg", "Burgundsky červená": "iphone-18-pro-max-burgundska.jpg", "Ledovcově modrá": "iphone-18-pro-max-modra.jpg"}}, {"slug": "iphone-18-pro", "name": "iPhone 18 Pro", "specs": ["Displej 6,3\" Super Retina XDR, ProMotion 120 Hz, Always-On", "Čip A20 Pro (2 nm) s Apple Intelligence", "Tři 48 Mpx fotoaparáty, hlavní s variabilní clonou", "Periskopový teleobjektiv, menší Dynamic Island", "5G modem Apple C2, Wi-Fi 7, USB-C, MagSafe", "Odolnost IP68"], "storages": [{"s": "256 GB", "p": 27590}, {"s": "512 GB", "p": 32290}, {"s": "1 TB", "p": 41790}, {"s": "2 TB", "p": 55990}], "colors": {"Černá": "iphone-18-pro-cerna.jpg", "Stříbrná": "iphone-18-pro-stribrna.jpg", "Burgundsky červená": "iphone-18-pro-burgundska.jpg", "Ledovcově modrá": "iphone-18-pro-modra.jpg"}}, {"slug": "iphone-17-pro-max", "name": "iPhone 17 Pro Max", "specs": ["Displej 6,9\" Super Retina XDR, ProMotion 120 Hz, Always-On", "Čip A19 Pro s parním chlazením", "Tři 48 Mpx fotoaparáty, zoom až 8× v optické kvalitě", "Výdrž až 37 h přehrávání videa", "5G, Wi-Fi 7, USB-C, MagSafe", "Odolnost IP68"], "storages": [{"s": "256 GB", "p": 27590}, {"s": "512 GB", "p": 32290}, {"s": "1 TB", "p": 37090}], "colors": {"Kosmická oranžová": "iphone-17-pro-max-oranzova.jpg", "Tmavě modrá": "iphone-17-pro-max-modra.jpg", "Stříbrná": "iphone-17-pro-stribrna.jpg"}}, {"slug": "iphone-17-pro", "name": "iPhone 17 Pro", "specs": ["Displej 6,3\" Super Retina XDR, ProMotion 120 Hz, Always-On", "Čip A19 Pro s parním chlazením", "Tři 48 Mpx fotoaparáty, zoom až 8× v optické kvalitě", "Výdrž až 31 h přehrávání videa", "5G, Wi-Fi 7, USB-C, MagSafe", "Odolnost IP68"], "storages": [{"s": "256 GB", "p": 23690}, {"s": "512 GB", "p": 28390}, {"s": "1 TB", "p": 33090}], "colors": {"Kosmická oranžová": "iphone-17-pro-oranzova.jpg", "Tmavě modrá": "iphone-17-pro-max-modra.jpg", "Stříbrná": "iphone-17-pro-stribrna.jpg"}}, {"slug": "iphone-air", "name": "iPhone Air", "specs": ["Nejtenčí a nejlehčí iPhone", "Displej 6,5\" Super Retina XDR, ProMotion 120 Hz", "Čip A19 Pro s Apple Intelligence", "48 Mpx fotoaparát Fusion", "5G (eSIM), Wi-Fi 7, USB-C, MagSafe", "Odolnost IP68"], "storages": [{"s": "256 GB", "p": 17690}, {"s": "512 GB", "p": 22490}, {"s": "1 TB", "p": 27190}], "colors": {"Bílá jako oblak": "iphone-air-bila.jpg", "Nebesky modrá": "iphone-air-modra.jpg", "Světle zlatá": "iphone-air-zlata.jpg", "Vesmírně černá": "iphone-air-cerna.jpg"}}, {"slug": "iphone-17", "name": "iPhone 17", "specs": ["Displej 6,3\" Super Retina XDR, ProMotion 120 Hz", "Čip A19 s Apple Intelligence", "Dva 48 Mpx fotoaparáty Fusion", "Přední 18 Mpx Center Stage kamera", "5G, Wi-Fi 7, USB-C, MagSafe", "Odolnost IP68"], "storages": [{"s": "256 GB", "p": 20490}, {"s": "512 GB", "p": 22890}], "colors": {"Bílá": "iphone-17-bila.jpg", "Černá": "iphone-17-cerna.jpg", "Levandulová": "iphone-17-levandulova.jpg", "Mlžně modrá": "iphone-17-mlhove-modra.jpg", "Šalvějová": "iphone-17-salvejova.jpg"}}, {"slug": "iphone-16", "name": "iPhone 16", "specs": ["Displej 6,1\" Super Retina XDR OLED", "Čip A18 s Apple Intelligence", "48 Mpx fotoaparát Fusion, 2× zoom v optické kvalitě", "Tlačítko Ovládání fotoaparátu a tlačítko Akce", "5G, Wi-Fi 7, USB-C, MagSafe", "Odolnost IP68"], "storages": [{"s": "128 GB", "p": 15790}, {"s": "256 GB", "p": 17690}, {"s": "512 GB", "p": 22490}], "colors": {"Černá": "iphone-16-cerna.jpg", "Bílá": "iphone-16-bila.jpg", "Růžová": "iphone-16-ruzova.jpg", "Modrozelená": "iphone-16-modrozelena.jpg", "Ultramarínová": "iphone-16-ultramarinova.jpg"}}];
  const IMG = 'https://raw.githubusercontent.com/cauky47-droid/u-tri-dukatu-web/ccr-18986849-x4mo4k/iphone-shop/assets/img/products/';
  const SHORT = { 'iphone-18-pro-max': '18pm', 'iphone-18-pro': '18p', 'iphone-17-pro-max': '17pm', 'iphone-17-pro': '17p', 'iphone-air': 'air', 'iphone-17': '17', 'iphone-16': '16' };
  const link = slug => 'https://utridukatu.github.io/i/' + (SHORT[slug] || '');
  const KEY = 'fxBazosKontakt';
  const fmt = n => n.toLocaleString('cs-CZ').replace(/\u00a0/g, ' ');

  // formulář inzerátu poznáme podle pole pro nadpis + textarea
  // formulář inzerátu = formulář s textareou na popis; vyhledávání nahoře stránky (hledat, rubriky, PSČ) se nikdy nemění
  const SB = /(^|\.)sbazar\.cz$/.test(location.hostname);
  // formulář inzerátu = formulář s textareou na popis; vyhledávání (hledat, rubriky, PSČ) se nikdy nemění
  const FORM = () => [...document.querySelectorAll('form')].find(fm => fm.querySelector('textarea') && !fm.querySelector('[name=hledat],[type=search]') && !fm.closest('#fx-bazos'))
    || (SB && document.querySelector('textarea') ? (document.querySelector('textarea').closest('main') || document.body) : null);
  // pole se hledá podle name, id, placeholderu, aria-label i textu popisku (Sbazar má pole bez name)
  const desc = el => [el.name, el.id, el.placeholder, el.getAttribute('aria-label'), ...[...(el.labels || [])].map(l => l.textContent),
    (el.closest('label') || {}).textContent, ((el.parentElement || {}).previousElementSibling || {}).textContent].filter(Boolean).join(' ');
  const pick = (sel, re) => { const fm = FORM(); return fm ? [...fm.querySelectorAll(sel)].find(el => el.type !== 'hidden' && el.type !== 'search' && !el.closest('#fx-bazos') && re.test(desc(el))) : null; };
  const f = () => ({
    title: pick('input', SB ? /nadpis|název|title|^name\b/i : /nadpis|title/i),
    text: pick('textarea', /popis|text|description/i) || (FORM() && FORM().querySelector('textarea')),
    price: pick('input', /^cena$|cena\b|price/i),
    psc: SB ? null : pick('input', /lokalita|psc|zip/i),
    name: SB ? null : pick('input', /jmeno|jméno/i),
    phone: SB ? null : pick('input', /telefon|phone/i),
    email: SB ? null : pick('input', /mail/i),
    file: (FORM() || document).querySelector('input[type=file]'),
    cat: pick('select', /categ|rubrik|kategor/i),
  });
  const ready = () => !!(f().title && f().text);
  if (ready()) start(); else { let n = 0; const iv = setInterval(() => { if (ready()) { clearInterval(iv); start(); } else if (++n > 120) clearInterval(iv); }, 1000); }
  function start() {
  if (document.getElementById('fx-bazos')) return;

  function set(el, v) {
    if (!el || v == null || v === '') return false;
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  const cheapest = m => m.storages.reduce((a, b) => (b.p < a.p ? b : a));
  const range = m => m.storages[0].s + (m.storages.length > 1 ? ' – ' + m.storages[m.storages.length - 1].s : '');
  function adTitle(m) {
    const t = m.name + ' ' + range(m) + ' | NOVÝ, záruka 24 m';
    return t.length <= 60 ? t : m.name + ' | NOVÝ, záruka 24 měsíců';
  }
  function adText(m, color) {
    const L = [], url = link(m.slug), lo = cheapest(m);
    L.push(m.name + ' – nový, nerozbalený, v originálním balení');
    L.push('✔ záruka 24 měsíců  ✔ doklad o koupi  ✔ česká distribuce');
    L.push('', '➜ Objednávka a detail produktu: ' + url);
    L.push('', '━━━━━━━━━━━━━━━━━━━━', '');
    L.push('CENA PODLE PAMĚTI (všechny barvy za stejnou cenu)');
    m.storages.forEach(s => L.push('▸ ' + s.s + '  →  ' + fmt(s.p) + ' Kč' + (s === lo ? '  (cena v inzerátu)' : '')));
    L.push('', 'BARVY', Object.keys(m.colors).join(' · ') + '   (na fotce ' + color.toLowerCase() + ')');
    L.push('', 'CO UMÍ');
    m.specs.forEach(x => L.push('• ' + x));
    L.push('', '━━━━━━━━━━━━━━━━━━━━', '');
    L.push('K dispozici na e-shopu Fenix Mobile do vyprodání zásob.');
    L.push('Vyberte paměť a barvu a objednejte zde:');
    L.push(url);
    return L.join('\n');
  }

  // rubrika Apple jen ve formuláři inzerátu; když už je vybraná, nic se nemění
  function categorySelect() { const fm = FORM(); return fm ? [...fm.querySelectorAll('select')].find(el => [...el.options].some(o => /^apple\b/i.test(o.text.trim()))) : null; }
  function categoryIsApple() { const el = categorySelect(); return !!el && /^apple\b/i.test((el.selectedOptions[0] || {}).text || ''); }
  function setCategory() {
    const el = categorySelect(); if (!el) return false;
    if (categoryIsApple()) return true;
    const o = [...el.options].find(o => /^apple\b/i.test(o.text.trim()));
    set(el, o.value); return true;
  }

  // ---------- panel ----------
  const box = document.createElement('div');
  box.id = 'fx-bazos';
  box.innerHTML = `
    <style>
      #fx-bazos{position:fixed;right:10px;bottom:10px;z-index:99999;width:min(320px,calc(100vw - 20px));max-height:calc(100vh - 20px);overflow:auto;box-sizing:border-box;background:#141414;color:#eee;font:13px/1.4 system-ui,sans-serif;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.35);padding:12px 14px}
      #fx-bazos b{font-size:14px} #fx-bazos label{display:block;margin:7px 0 2px;color:#aaa;font-size:11px;text-transform:uppercase;letter-spacing:.04em}
      #fx-bazos select,#fx-bazos input{width:100%;box-sizing:border-box;padding:6px 7px;border-radius:7px;border:1px solid #333;background:#222;color:#fff;font:inherit}
      #fx-bazos .row{display:flex;gap:6px} #fx-bazos .row>*{flex:1}
      #fx-bazos button{margin-top:9px;width:100%;padding:8px;border:0;border-radius:8px;background:#fff;color:#111;font-weight:600;cursor:pointer}
      #fx-bazos button.sec{background:#2a2a2a;color:#eee} #fx-bazos .msg{margin-top:8px;color:#9fd49f;min-height:1em;font-size:12px}
      #fx-bazos details{margin-top:6px} #fx-bazos summary{cursor:pointer;color:#aaa}
      #fx-bazos .x{position:absolute;right:6px;top:4px;background:none;border:0;color:#aaa;width:auto;margin:0;padding:6px 10px;font-size:20px}#fx-bazos select,#fx-bazos input,#fx-bazos button{font-size:16px}#fx-bazos.min{width:auto;padding:0;background:none;box-shadow:none}#fx-bazos.min>:not(.open):not(style){display:none}#fx-bazos .open{display:none}#fx-bazos.min .open{display:block;width:auto;margin:0;padding:12px 16px;border-radius:24px;background:#141414;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.35)}
    </style>
    <button class="open">📱 Vyplnit inzerát</button><button class="x" title="Sbalit">–</button>
    <b>Fenix Mobile → inzerát</b>
    <label>Model</label><select id="fx-m"></select>
    <label>Barva na fotce</label><select id="fx-c"></select><div class="msg" id="fx-p" style="color:#ccc"></div>
    <label><input type="checkbox" id="fx-all" style="width:auto"> přidat fotky všech barev</label>
    <details><summary>Kontakt (uloží se v prohlížeči)</summary>
      <label>Jméno</label><input id="fx-name"><label>Telefon</label><input id="fx-phone">
      <label>E-mail</label><input id="fx-email"><label>PSČ</label><input id="fx-psc">
    </details>
    <button id="fx-fill">Vyplnit inzerát</button>
    <button id="fx-copy" class="sec">Zkopírovat text (záloha)</button>
    <div class="msg" id="fx-msg"></div>`;
  document.body.appendChild(box);
  const $ = id => box.querySelector('#' + id), msg = t => ($('fx-msg').textContent = t);
  box.classList.add('min');
  box.querySelector('.x').onclick = () => box.classList.add('min');
  box.querySelector('.open').onclick = () => box.classList.remove('min');

  DATA.forEach((m, i) => $('fx-m').add(new Option(m.name + ' – od ' + fmt(Math.min(...m.storages.map(s => s.p))) + ' Kč', i)));
  const cur = () => DATA[$('fx-m').value];
  function fillSelects() {
    const m = cur();
    $('fx-p').textContent = 'Paměti ' + m.storages.map(s => s.s).join(', ') + ' · cena v inzerátu ' + fmt(cheapest(m).p) + ' Kč';
    $('fx-c').innerHTML = ''; Object.keys(m.colors).forEach(c => $('fx-c').add(new Option(c, c)));
  }
  $('fx-m').onchange = fillSelects; fillSelects();

  const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
  ['name', 'phone', 'email', 'psc'].forEach(k => { $('fx-' + k).value = saved[k] || ''; $('fx-' + k).onchange = save; });
  function save() { const o = {}; ['name', 'phone', 'email', 'psc'].forEach(k => (o[k] = $('fx-' + k).value.trim())); localStorage.setItem(KEY, JSON.stringify(o)); return o; }

  async function addPhotos(m, color, all) {
    const input = f().file; if (!input) return 'pole pro fotky nenalezeno – nahrajte je ručně';
    const names = all ? [m.colors[color], ...Object.values(m.colors).filter(x => x !== m.colors[color])] : [m.colors[color]];
    const dt = new DataTransfer();
    for (const n of [...new Set(names)]) {
      const r = await fetch(IMG + n); if (!r.ok) continue;
      dt.items.add(new File([await r.blob()], n, { type: 'image/jpeg' }));
    }
    if (!input.multiple && dt.files.length > 1) { const one = new DataTransfer(); one.items.add(dt.files[0]); input.files = one.files; }
    else input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return 'přidané fotky: ' + input.files.length;
  }

  const RESUME = 'fxBazosPokracovat';
  async function fill(st) {
    const m = DATA[st.m], s = cheapest(m), color = st.c, k = save(), miss = [];
    if (!SB && !categoryIsApple() && st.tried) miss.push('rubrika Apple');
    // rubrika první: kdyby se po její změně stránka znovu načetla, vyplnění po načtení pokračuje samo
    if (SB) miss.push('rubrika (Mobilní telefony → Apple) – vyberte ručně');
    else if (!categoryIsApple() && !st.tried) {
      sessionStorage.setItem(RESUME, JSON.stringify(Object.assign({}, st, { tried: 1 })));
      setCategory() || miss.push('rubrika Apple');
      await new Promise(r => setTimeout(r, 800));
    }
    const F = f();
    set(F.title, adTitle(m)) || miss.push('nadpis');
    set(F.text, adText(m, color)) || miss.push('text');
    set(F.price, String(s.p)) || miss.push('cena');
    if (k.psc) set(F.psc, k.psc) || miss.push('PSČ');
    if (k.name) set(F.name, k.name) || miss.push('jméno');
    if (k.phone) set(F.phone, k.phone) || miss.push('telefon');
    if (k.email) set(F.email, k.email) || miss.push('e-mail');
    msg('Vyplňuji… stahuji fotky');
    let ph = ''; try { ph = await addPhotos(m, color, st.all); } catch (e) { ph = 'fotky se nepodařilo stáhnout'; }
    sessionStorage.removeItem(RESUME);
    msg('Hotovo, ' + ph + (miss.length ? '. Ručně doplňte: ' + miss.join(', ') : '') + (SB ? '. Zkontrolujte a odešlete.' : '. Zkontrolujte, zadejte heslo a odešlete.'));
  }
  $('fx-fill').onclick = () => fill({ m: +$('fx-m').value, c: $('fx-c').value, all: $('fx-all').checked });
  // pokračování po znovunačtení stránky (výběr rubriky)
  try {
    const st = JSON.parse(sessionStorage.getItem(RESUME) || 'null');
    if (st && DATA[st.m]) { sessionStorage.removeItem(RESUME); box.classList.remove('min'); $('fx-m').value = st.m; fillSelects(); $('fx-c').value = st.c; $('fx-all').checked = !!st.all; fill(st); }
  } catch (e) { sessionStorage.removeItem(RESUME); }
  $('fx-copy').onclick = async () => {
    const m = cur();
    await navigator.clipboard.writeText(adTitle(m) + '\n\n' + adText(m, $('fx-c').value));
    msg('Nadpis a text jsou ve schránce.');
  };

  }
})();
