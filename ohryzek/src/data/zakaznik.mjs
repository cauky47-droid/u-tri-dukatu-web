/** Smyšlený zákazník pro pokladnu a účet. Ukázka od návštěvníka žádné osobní údaje nechce. */
export const zakaznik = { jmeno: 'Jan Ukázka', email: 'jan@ohryzek.example', ulice: 'Ukázková 1', psc: '602 00', mesto: 'Brno' };
export const firma = { nazev: 'Ukázka a syn s.r.o.', ico: '00000000', dic: 'CZ00000000' };
/** Ukázkové objednávky v účtu: predDny = stáří, stav = kolik kroků má za sebou, zbozi = [slug, o1, počet]. */
export const objednavky = [
  { cislo: 'UKÁZKA-2', predDny: 1, stav: 3, doprava: 'Kurýr na adresu', platba: 'Apple Pay', zbozi: [['iphone-17', '256 GB', 1], ['fixed-full-cover-sklo', 'iPhone 17', 1]] },
  { cislo: 'UKÁZKA-1', predDny: 74, stav: 4, doprava: 'Vyzvednutí na prodejně v Brně', platba: 'Na prodejně', zbozi: [['apple-airtag-2', '4 ks', 1], ['apple-20w-usb-c-adapter', '20 W', 2]] },
];
export const krokyObjednavky = ['Přijatá', 'Zabalená', 'Na cestě', 'Převzatá'];
