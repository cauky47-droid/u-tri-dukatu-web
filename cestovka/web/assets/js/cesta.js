// Detail cesty: termín, osoby, pokoj, živý výpočet, uložení do výběru, prohlížeč fotek
(() => {
  const { $, $$, N, cesta, terminy, cena, radky, kc, datum, noci, rozmezi, uloz, vyber, esc, cti } = OB, f = $('#panel'), slug = $('.cesta-hlava [data-oblibit]').dataset.oblibit, c = cesta(slug), T = terminy(c);
  const dosp = $('#dosp'), deti = $('#deti'), cislo = x => x ? Math.max(+x.min, Math.min(+x.max, parseInt(x.value, 10) || 0)) : 0;
  let upravuji = null;   // id položky z výběru, kterou měníme

  // prošlé termíny pryč, u zbylých celé rozmezí dat
  $$('.termin').forEach(l => { const t = T.find(x => x.datum === l.dataset.datum); if (!t) return l.remove(); $('.t-datum', l).textContent = rozmezi(t.datum, c.dny); });
  const zadny = !T.length; $('#bez-terminu').hidden = !zadny;
  $('.panel-od strong').textContent = kc(OB.od(c));
  if (!zadny && !$('[name=termin]:checked', f)) $('[name=termin]', f).checked = true;

  const stav = () => ({ slug, termin: $('[name=termin]:checked', f)?.value, dosp: cislo(dosp), deti: cislo(deti), pokoj: +$('[name=pokoj]:checked', f).value, letiste: $('#letiste').value, business: !!$('#business')?.checked, pojisteni: $('#pojisteni').checked, odvoz: $('#odvoz').checked });
  function nastav(v) {
    const t = $(`[name=termin][value="${v.termin}"]`, f); if (t) t.checked = true;
    dosp.value = v.dosp; if (deti) deti.value = v.deti; const p = $(`#pokoj-${v.pokoj}`); if (p) p.checked = true; $('#letiste').value = v.letiste;
    ['business', 'pojisteni', 'odvoz'].forEach(k => { const x = $('#' + k); if (x) x.checked = v[k]; });
  }
  function prekresli() {
    const v = stav(), lidi = v.dosp + v.deti, ch = $('#osoby-chyba'), tl = $('#pridat');
    $$('.termin').forEach(l => l.classList.toggle('plno', T.find(t => t.datum === l.dataset.datum).mist < lidi));
    const t = T.find(x => x.datum === v.termin), malo = t && t.mist < lidi, max = c.celaLod ? 6 : 99;
    ch.hidden = !(malo || lidi > max); ch.textContent = lidi > max ? 'Na jednu loď se vejde nejvýš 6 lidí.' : malo ? (t.mist === 1 ? 'V tomhle termínu je jen 1 místo.' : `V tomhle termínu jsou jen ${t.mist} místa. Zkuste jiný, nebo nám napište.`) : '';
    $$('[data-krok]').forEach(b => { const x = $('#' + b.dataset.pro), n = cislo(x) + +b.dataset.krok; b.disabled = n < +x.min || n > +x.max; });
    const r = cena(v), s = $('#soucet'); tl.disabled = !r || malo || lidi > max;
    if (!r) { s.innerHTML = '<p>Bez termínu cenu nespočítáme.</p>'; tl.textContent = 'Žádný volný termín'; $('[data-lista-pozn]').textContent = 'další termíny chystáme'; return; }
    s.innerHTML = `<dl class="radky">${radky(r.r)}<div class="celkem"><dt>Celkem</dt><dd>${kc(r.celkem)}</dd></div></dl><p class="splatky">${r.vse ? `Odlet je za ${r.dnu} dnů, platí se všechno najednou.` : `Záloha ${kc(r.zaloha)}, doplatek ${kc(r.doplatek)} do ${datum(r.doplatekDo)}.`}</p>`;
    $('[data-lista-cena]').textContent = kc(r.celkem); $('[data-lista-pozn]').textContent = `${OB.pocet(lidi, 'osoba', 'osoby', 'osob')}, ${OB.den(v.termin).getDate()}. ${OB.den(v.termin).getMonth() + 1}. ${OB.den(v.termin).getFullYear()}`;
    tl.textContent = upravuji ? 'Uložit změny' : 'Vybrat tuhle cestu';
    try { sessionStorage.setItem('obratnik.panel.' + slug, JSON.stringify(v)); } catch { /* nic */ }
  }
  f.addEventListener('click', e => { const b = e.target.closest('[data-krok]'); if (!b) return; const x = $('#' + b.dataset.pro); x.value = cislo(x) + +b.dataset.krok; prekresli(); });
  f.addEventListener('input', e => { if (e.target.type !== 'number') prekresli(); });
  f.addEventListener('change', e => { if (e.target.type === 'number') e.target.value = cislo(e.target); prekresli(); });
  f.addEventListener('submit', e => {
    e.preventDefault(); if ($('#pridat').disabled) return; const v = stav(), vse = vyber();
    if (upravuji) uloz('vyber', vse.map(x => x.id === upravuji ? { ...v, id: upravuji } : x));
    else uloz('vyber', [...vse.filter(x => x.slug !== slug || x.termin !== v.termin), { ...v, id: Date.now().toString(36) }]);
    location.href = 'vyber.html';
  });

  // odkud návštěvník přišel: úprava z výběru, zlevněný termín, nebo rozepsaný panel
  const vezmi = k => { try { const x = sessionStorage.getItem('obratnik.' + k); if (k !== 'panel.' + slug) sessionStorage.removeItem('obratnik.' + k); return x; } catch { return null; } };
  const upr = vezmi('uprava'), ter = vezmi('termin')?.split('|'), pan = vezmi('panel.' + slug), polozka = upr && vyber().find(x => x.id === upr && x.slug === slug);
  if (polozka) { nastav(polozka); upravuji = upr; } else { if (pan) try { nastav(JSON.parse(pan)); } catch { /* výchozí */ } if (ter?.[0] === slug) { const x = $(`[name=termin][value="${ter[1]}"]`, f); if (x) x.checked = true; } }
  if (!zadny && !$('[name=termin]:checked', f)) $('[name=termin]', f).checked = true;
  $('#dotaz').addEventListener('click', () => { try { sessionStorage.setItem('obratnik.dotaz', slug); } catch { /* nic */ } });
  prekresli();

  // panel vyšší než okno se přilepí spodním okrajem, ať je vidět součet a tlačítko
  const panel = $('#rezervace'), usad = () => panel.style.setProperty('--panel-top', `${Math.min(92, innerHeight - panel.offsetHeight - 20)}px`); new ResizeObserver(usad).observe(panel); addEventListener('resize', usad);

  // spodní lišta na mobilu zmizí, když je vidět panel
  const lista = $('#spodni-lista'); new IntersectionObserver(([x]) => { lista.style.visibility = x.isIntersecting ? 'hidden' : ''; }, { rootMargin: '0px 0px -80px' }).observe(panel);

  // ———— fotky ————
  const d = $('#prohlizec'), pas = $('.prohlizec-pas', d), fig = $$('figure', pas); let kde = 0;
  const jdi = (i, hned) => { kde = Math.max(0, Math.min(fig.length - 1, i)); pas.scrollTo({ left: fig[kde].offsetLeft - pas.offsetLeft, behavior: hned || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); popis(); };
  const popis = () => { $('[data-kde]', d).textContent = `${kde + 1} / ${fig.length}`; $$('[data-posun]', d).forEach(b => { b.disabled = +b.dataset.posun < 0 ? !kde : kde === fig.length - 1; b.style.opacity = b.disabled ? .35 : 1; }); };
  $$('[data-foto]').forEach(b => b.addEventListener('click', () => { d.showModal(); jdi(+b.dataset.foto, true); }));
  $$('[data-posun]', d).forEach(b => b.addEventListener('click', () => jdi(kde + +b.dataset.posun)));
  d.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); jdi(kde + (e.key === 'ArrowRight' ? 1 : -1)); } });
  let ceka; pas.addEventListener('scroll', () => { clearTimeout(ceka); ceka = setTimeout(() => { kde = Math.round(pas.scrollLeft / pas.clientWidth); popis(); }, 90); });
})();
