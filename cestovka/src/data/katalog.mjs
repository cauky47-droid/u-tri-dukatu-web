// Spojí cesty do jednoho katalogu a dopočítá, co se opakuje na více místech.
import a from './cesty-1.mjs';
import b from './cesty-2.mjs';
import c from './cesty-3.mjs';
import { readFileSync } from 'node:fs';

export const fotky = JSON.parse(readFileSync(new URL('./fotky.json', import.meta.url), 'utf8'));
export const mesice = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
export const mesiceV = ['v lednu', 'v únoru', 'v březnu', 'v dubnu', 'v květnu', 'v červnu', 'v červenci', 'v srpnu', 'v září', 'v říjnu', 'v listopadu', 'v prosinci'];

/** [2,2,1,0,…,2] → „prosinec až únor"; souvislé úseky i přes konec roku. */
export function obdobi(sez, hodnota = 2) {
  const je = i => sez[(i + 12) % 12] >= hodnota;
  if (sez.every(x => x >= hodnota)) return 'celý rok';
  const useky = [];
  for (let i = 0; i < 12; i++) if (je(i) && !je(i - 1)) { let k = i; while (je(k + 1)) k++; useky.push([i, k % 12]); }
  return useky.map(([x, y]) => x === y ? mesice[x] : `${mesice[x]}${(y - x + 12) % 12 === 1 ? ' a ' : ' až '}${mesice[y]}`).join(', ');
}

export const termin = (cesta, t) => {
  const [datum, mist, pripl, akce] = t.split(':');
  const bezna = cesta.cena + (+pripl || 0);
  return { datum, mist: +mist, bezna, cena: +akce || bezna, akce: !!+akce };
};

// pořadí = výchozí řazení „doporučené"
const poradi = ['maledivy-atol-baa', 'japonsko-kjoto-naosima', 'tanzanie-serengeti-zanzibar', 'patagonie-torres-del-paine', 'kyklady-plachetnice', 'polynesie-tahiti-bora-bora',
  'maroko-marrakes-sahara', 'botswana-okavango', 'lofoty-reine', 'amalfi-capri', 'antarktida-expedicni-plavba', 'indie-radzasthan', 'seychely-tri-ostrovy', 'egypt-dahabija-po-nilu',
  'island-zimni', 'peru-machu-picchu-titicaca', 'rwanda-gorily', 'toskansko-val-d-orcia'];

export const cesty = [...a, ...b, ...c].map(x => {
  const terminy = x.terminy.map(t => termin(x, t));
  return { ...x, url: `${x.slug}.html`, seznamTerminu: terminy, od: Math.min(...terminy.map(t => t.cena)), nej: obdobi(x.sez), jde: obdobi(x.sez, 1), poradi: poradi.indexOf(x.slug) };
}).sort((x, y) => x.poradi - y.poradi);

for (const x of cesty) if (x.poradi < 0) throw new Error(`${x.slug} chybí v pořadí`);
export const podle = slug => cesty.find(x => x.slug === slug) || (() => { throw new Error('Neznámá cesta ' + slug); })();
