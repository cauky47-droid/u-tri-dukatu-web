// Technické údaje pro XML feed. Samotný feed staví feed.php, protože ceny, sklad a skryté zboží zná až správa.

/** Jen vyplněné údaje, s jednotkami: { název: hodnota } */
export const parametry = p => Object.fromEntries([
  ['Energetická třída', p.energie],
  ['Náplň', p.naplni && `${p.naplni} kg`],
  ['Otáčky', p.otacky && `${p.otacky} ot./min`],
  ['Objem', p.objem && `${p.objem} l`],
  ['Počet sad nádobí', p.sad],
  ['Výkon', p.vykon && `${p.vykon} W`],
  ['Hlučnost', p.hluk && `${p.hluk} dB`],
  ['Rozměry (V×Š×H)', p.rozmery],
  ['Šířka', p.sirka && `${p.sirka} cm`],
].filter(([, v]) => v !== null && v !== undefined && v !== '').map(([k, v]) => [k, String(v)]));
