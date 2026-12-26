// Tabulka Kdy kam: klepnutí na měsíc seřadí cesty podle vhodnosti
(() => {
  const { $, $$ } = OB, t = $('#matice'), tb = t.tBodies[0], radky = $$('tr', tb); let zvoleny = null;
  t.tHead.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const m = +b.dataset.mesic; zvoleny = zvoleny === m ? null : m;
    $$('button', t.tHead).forEach(x => x.setAttribute('aria-pressed', +x.dataset.mesic === zvoleny));
    [...radky].sort((a, c) => (zvoleny === null ? 0 : c.dataset.sez[m] - a.dataset.sez[m]) || a.dataset.poradi - c.dataset.poradi).forEach(r => {
      tb.append(r); r.classList.toggle('slabe', zvoleny !== null && r.dataset.sez[m] === '0'); [...r.cells].forEach((c, i) => c.classList.toggle('zde', zvoleny !== null && i === m + 1));
    });
  });
})();
