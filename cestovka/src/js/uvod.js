// Úvod: hledač s počtem výsledků, karty podle měsíce, seznam podle šířky, zlevněné termíny
(() => {
  const { cesty, $, $$, mesiceV, nCest, zaDnu } = OB, f = $('#hledac');
  const sedi = c => { const [kam, mes, del] = [f.kam.value, f.mesic.value, f.delka.value]; return (!kam || (kam[0] === 'k' ? c.kat.includes(kam.slice(2)) : c.oblast === kam.slice(2))) && (mes === '' || c.sez[+mes] === 2) && (!del || (del === 't' ? c.dny <= 7 : del === 'v' ? c.dny >= 12 : c.dny > 7 && c.dny < 12)); };
  const spocti = () => { const n = cesty.filter(sedi).length; $('#hledac-tl').textContent = n === cesty.length ? `Ukázat všech ${nCest(n)}` : n ? `Ukázat ${n === 1 ? '1\u00a0cestu' : nCest(n)}` : 'Nic přesně takového'; };
  f.addEventListener('change', spocti); addEventListener('pageshow', spocti);
  f.addEventListener('submit', e => {
    e.preventDefault(); const kam = f.kam.value, s = {};
    if (kam) s[kam[0] === 'k' ? 'kat' : 'oblast'] = [kam.slice(2)]; if (f.mesic.value) s.mesic = [f.mesic.value]; if (f.delka.value) s.delka = [f.delka.value];
    try { sessionStorage.setItem('obratnik.filtr', JSON.stringify(s)); } catch { /* otevře se bez filtru */ }
    location.href = 'cesty.html';
  });

  const karty = $$('#mes-karty .karta');
  function mesic(m) {
    $$('.mesice button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.mesic === m));
    const vse = karty.filter(k => k.dataset.sez[m] === '2'), n = vse.length, s = n > 3 ? vse.filter(k => k.dataset.slug !== 'maroko-marrakes-sahara') : vse;   // Maroko už je na velké fotce nahoře
    karty.forEach(k => { k.hidden = true; });
    // každý měsíc začíná jinou cestou, ať se neukazují pořád ty samé tři
    s.slice(0, 3).forEach((_, i) => { s[(i + m) % s.length].hidden = false; });
    $('#mes-slovo').textContent = mesiceV[m]; const a = $('#mes-vic'); a.textContent = `Všech ${nCest(n)} ${mesiceV[m]}`; if (n < 5) a.textContent = `${n < 4 ? 'Podrobněji' : 'Všechny čtyři cesty'} ${mesiceV[m]}`; a.dataset.mesic = m;
  }
  $('.mesice').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mesic(+b.dataset.mesic); });
  $('#mes-vic').addEventListener('click', e => { try { sessionStorage.setItem('obratnik.filtr', JSON.stringify({ mesic: [e.currentTarget.dataset.mesic] })); } catch { /* bez filtru */ } });
  const za = (new Date().getMonth() + 2) % 12; mesic(za);   // kdo vybírá teď, jede nejspíš za dva měsíce
  const aktivni = $(`.mesice [data-mesic="${za}"]`), pasMes = $('.mesice'); pasMes.scrollLeft = aktivni.offsetLeft - pasMes.offsetLeft - pasMes.clientWidth / 2 + aktivni.offsetWidth / 2;

  const ukaz = s => { $$('.sirky .zde').forEach(x => x.classList.remove('zde')); [`[data-sirka="${s}"]`, `[data-cara="${s}"]`, `[data-fig="${s}"]`].forEach(q => $(q).classList.add('zde')); };
  $$('[data-sirka]').forEach(a => ['pointerenter', 'focus'].forEach(u => a.addEventListener(u, () => ukaz(a.dataset.sirka))));
  ukaz($('[data-sirka].zde').dataset.sirka);
})();
