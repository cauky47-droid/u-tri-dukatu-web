// Poptávka na míru a kontakt: kontrola polí, rozepsaný text přežije obnovení stránky, nic se neodesílá
(() => {
  const { $, $$, vse } = OB;
  $$('form.formular').forEach(f => {
    const klic = 'obratnik.formular.' + f.id, pole = $$('input,select,textarea', f), konec = f.parentElement.querySelector('.form-hotovo'), znaky = $('[data-znaku]', f), dlouhe = $('textarea', f);
    const uloz = () => { try { sessionStorage.setItem(klic, JSON.stringify(pole.map(p => p.type === 'checkbox' ? p.checked : p.value))); } catch { /* nic */ } if (znaky) znaky.textContent = dlouhe.value.length > 1200 ? `Zbývá ${dlouhe.maxLength - dlouhe.value.length} znaků.` : ''; };
    try { JSON.parse(sessionStorage.getItem(klic))?.forEach((v, i) => { if (pole[i].type === 'checkbox') pole[i].checked = v; else pole[i].value = v; }); } catch { /* prázdný formulář */ }
    try { const d = sessionStorage.getItem('obratnik.dotaz'); if (d && f['nm-cesta']) { f['nm-cesta'].value = d; sessionStorage.removeItem('obratnik.dotaz'); } } catch { /* nic */ }
    f.addEventListener('input', uloz);
    f.addEventListener('submit', e => { e.preventDefault(); if (!vse(f)) return; f.hidden = true; konec.hidden = false; konec.focus(); try { sessionStorage.removeItem(klic); } catch { /* nic */ } });
    $('[data-znovu]', konec).addEventListener('click', () => { f.reset(); konec.hidden = true; f.hidden = false; pole[0].focus(); });
  });
})();
