/** Smyšlený zákazník pro pokladnu a účet. Ukázka od návštěvníka žádné osobní údaje nechce. */
export const zakaznik = { jmeno: 'Jan Ukázka', email: 'jan@elektrodum.example', ulice: 'Ukázková 1', psc: '602 00', mesto: 'Brno' };
export const firma = { nazev: 'Ukázka a syn s.r.o.', ico: '00000000', dic: 'CZ00000000' };
/** Ukázkové objednávky v účtu: predDny = stáří, stav = kolik kroků má za sebou, zbozi = [slug, o1, počet]. */
export const objednavky = [
  { cislo: 'UKÁZKA-2', predDny: 2, stav: 2, doprava: 'Dovoz s vynosem do bytu', platba: 'Online převod', zbozi: [['pracka-bosch-serie-6-wgg244z5cs-iron-assist-bila', 'Volně stojící', 1]] },
  { cislo: 'UKÁZKA-1', predDny: 96, stav: 4, doprava: 'Osobní odběr na prodejně v Brně', platba: 'Na prodejně', zbozi: [['mikrovlnna-trouba-lg-mh6535nbs', 'Volně stojící', 1]] },
];
export const krokyObjednavky = ['Přijatá', 'Připravená', 'Na cestě', 'Doručená'];
