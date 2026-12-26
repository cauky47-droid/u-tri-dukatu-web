// Seznam zlevněných termínů: skryje prošlé, omezí počet, předá termín na stránku cesty
(() => {
  const { $, $$, zaDnu } = OB, ul = $('[data-terminy]'); if (!ul) return;
  const max = +ul.dataset.nejvic || 99; let n = 0;
  $$('li', ul).forEach(li => { li.hidden = zaDnu(li.dataset.termin) < 3 || n >= max; if (!li.hidden) n++; });
  ul.hidden = !n; const nic = $('[data-terminy-nic]'); if (nic) nic.hidden = !!n; else if (!n) ul.closest('section').hidden = true;
  ul.addEventListener('click', e => { const a = e.target.closest('[data-termin-cil]'); if (a) try { sessionStorage.setItem('obratnik.termin', a.dataset.terminCil); } catch { /* vybere se první */ } });
})();
