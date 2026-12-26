// Katalog: filtry, řazení, čipy a prázdný stav. Karty jsou v HTML, skript je jen skrývá a přerovnává.
(() => {
  const { N, $, $$, cesta, od, terminy, nCest, mesice, esc } = OB, box = $('[data-katalog]'), f = $('#filtry'), mrizka = $('#karty'), kat = box.dataset.kat || '', klic = 'obratnik.filtr' + (kat && '.' + kat);
  const karty = $$('.karta', mrizka).map((el, i) => ({ el, i, c: cesta(el.dataset.slug) }));
  const viceroke = ['mesic', 'kat', 'oblast', 'delka', 'pro'], jedno = ['cena', 'let'];
  const test = {
    mesic: (c, v) => v.some(m => c.sez[+m] === 2), kat: (c, v) => v.some(k => c.kat.includes(k)), oblast: (c, v) => v.includes(c.oblast), pro: (c, v) => v.every(p => c.pro.includes(p)),
    delka: (c, v) => v.includes(c.dny <= 7 ? 't' : c.dny < 12 ? 'd' : 'v'), cena: (c, v) => od(c) <= v * 1000, let: (c, v) => c.hodin <= +v,
  };
  const nazvy = { mesic: m => mesice[m], kat: k => N.kategorie[k].nazev, oblast: o => o, pro: p => N.vhodne[p], delka: d => ({ t: 'Do týdne', d: '8 až 11 dní', v: '12 dní a víc' }[d]), cena: c => `Do ${c}\u00a0000\u00a0Kč`, let: l => `Let do ${l}\u00a0hodin` };
  const stav = () => { const s = {}; viceroke.forEach(k => { const v = $$(`[name=${k}]:checked`, f).map(x => x.value); if (v.length) s[k] = v; }); jedno.forEach(k => { const v = $(`[name=${k}]:checked`, f)?.value; if (v) s[k] = v; }); return s; };
  const sedi = (c, s, krome) => Object.entries(s).every(([k, v]) => k === krome || test[k](c, v));
  const razeni = $('#razeni'), trid = { '': (a, b) => a.i - b.i, cena: (a, b) => od(a.c) - od(b.c), 'cena-': (a, b) => od(b.c) - od(a.c), let: (a, b) => a.c.hodin - b.c.hodin, odlet: (a, b) => (terminy(a.c)[0]?.datum || '9') < (terminy(b.c)[0]?.datum || '9') ? -1 : 1 };

  function prekresli() {
    const s = stav(); let n = 0;
    [...karty].sort(trid[razeni.value]).forEach(k => { const je = sedi(k.c, s); k.el.hidden = !je; if (je) n++; mrizka.append(k.el); });
    $('#kolik').textContent = nCest(n); $('#nic').hidden = !!n; mrizka.hidden = !n;
    $('[data-ukazat]').textContent = n ? `Ukázat ${n === 1 ? '1\u00a0cestu' : nCest(n)}` : 'Nic nesedí';
    // počty u voleb: kolik cest zbude, když se k ostatním filtrům přidá tahle
    $$('[data-kolik]', f).forEach(x => { const [k, v] = x.dataset.kolik.split('|'), m = karty.filter(y => sedi(y.c, s, k) && test[k](y.c, k === 'pro' ? [...(s.pro || []), v] : [v])).length; x.textContent = m; x.closest('label').style.opacity = m ? '' : .5; });
    const vyb = Object.entries(s).flatMap(([k, v]) => [].concat(v).map(x => [k, x])), cipy = $('#cipy');
    cipy.hidden = !vyb.length; cipy.innerHTML = vyb.map(([k, v]) => `<button type="button" data-k="${k}" data-v="${esc(v)}" aria-label="Zrušit filtr ${esc(nazvy[k](v))}">${esc(nazvy[k](v))}<svg class="ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>`).join('');
    const b = $('#filtru'); b.hidden = !vyb.length; b.textContent = vyb.length;
    try { sessionStorage.setItem(klic, JSON.stringify({ ...s, razeni: razeni.value })); } catch { /* bez paměti */ }
  }
  function nastav(s) {
    f.reset(); viceroke.forEach(k => (s[k] || []).forEach(v => { const x = $$(`[name=${k}]`, f).find(y => y.value === String(v)); if (x) x.checked = true; }));
    jedno.forEach(k => { const x = $$(`[name=${k}]`, f).find(y => y.value === String(s[k] || '')); if (x) x.checked = true; });
    if (s.razeni in trid) razeni.value = s.razeni;
  }
  const zrus = () => { f.reset(); prekresli(); };
  f.addEventListener('change', prekresli); f.addEventListener('submit', e => e.preventDefault()); f.addEventListener('reset', () => setTimeout(prekresli)); razeni.addEventListener('change', prekresli);
  $('#cipy').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { k, v } = b.dataset; if (jedno.includes(k)) $(`[name=${k}][value=""]`, f).checked = true; else $$(`[name=${k}]`, f).find(x => x.value === v).checked = false; prekresli(); ($('#cipy button') || razeni).focus(); });
  $('[data-zrus-filtry]').addEventListener('click', zrus);
  OB.zasuvka(f, $('#filtry-otevri'), '[data-filtry-zavri]');

  // filtr z adresy (?kam=o:Asie&mesic=3), jinak naposledy použitý v tomhle okně
  let s = {}; const q = new URLSearchParams(location.search);
  if (['kam', 'mesic', 'delka'].some(k => q.get(k))) { const kam = q.get('kam') || ''; if (kam) s[kam[0] === 'k' ? 'kat' : 'oblast'] = [kam.slice(2)]; ['mesic', 'delka'].forEach(k => { if (q.get(k)) s[k] = [q.get(k)]; }); }
  else try { s = JSON.parse(sessionStorage.getItem(klic)) || {}; } catch { /* bez filtru */ }
  nastav(s); prekresli();
})();
