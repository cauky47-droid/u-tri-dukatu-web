// Jediné místo pro značku, akci, dopravu a platby. Všechno je smyšlené – web je ukázka.
export const znacka = {
  nazev: 'Ohryzek',
  podtitul: 'iPhony a všechno kolem nich',
  firma: 'Ohryzek ukázkový obchod s.r.o.',        // smyšlená firma
  ico: '00000000', dic: 'CZ00000000',             // záměrně neplatné
  ulice: 'Ukázková 12', mesto: 'Brno', psc: '602 00',
  email: 'ahoj@ohryzek.example',                  // doména .example nikdy neexistuje
  telefon: '+420 555 010 203',
  hodiny: 'po–pá 9–18, so 9–13',
};
export const akce = {
  nazev: 'Povánoční výprodej',
  od: '2026-12-27T00:00:00+01:00',
  do: '2026-12-31T23:59:59+01:00',
  termin: '27.–31. 12.',
  // sleva v % podle produktu, jinak podle kategorie
  produkty: { 'iphone-18-pro-max': 5, 'iphone-18-pro': 5, 'iphone-17-pro-max': 7, 'iphone-17-pro': 7, 'iphone-air': 8, 'iphone-17': 6, 'iphone-16': 10 },
  kategorie: { iphony: 6, zanovni: 8, prislusenstvi: 20 },
};
export const doprava = [
  { id: 'box', nazev: 'Výdejní box nebo pobočka', popis: 'Doručení do 2 pracovních dnů, box je přístupný 24/7', cena: 79 },
  { id: 'kuryr', nazev: 'Kurýr na adresu', popis: 'Příští pracovní den, SMS s hodinovým oknem', cena: 129 },
  { id: 'prodejna', nazev: 'Vyzvednutí na prodejně v Brně', popis: 'Připraveno do 2 hodin v otevírací době', cena: 0 },
];
export const platba = [
  { id: 'karta', nazev: 'Kartou online', popis: 'Včetně Apple Pay', cena: 0 },
  { id: 'prevod', nazev: 'Bankovním převodem', popis: 'QR kód hned po objednání', cena: 0 },
  { id: 'dobirka', nazev: 'Na dobírku', popis: 'Hotově nebo kartou při převzetí', cena: 39, jen: ['box', 'kuryr'] },
  { id: 'namiste', nazev: 'Na prodejně', popis: 'Hotově nebo kartou při vyzvednutí', cena: 0, jen: ['prodejna'] },
];
export const dopravaZdarmaOd = 2000;
export const vraceniDnu = 30;                    // dobrovolná lhůta, zákonná je 14 dní
export const kategorie = {
  iphony: { nazev: 'iPhony', url: 'iphony.html' },
  zanovni: { nazev: 'Zánovní', url: 'zanovni.html' },
  prislusenstvi: { nazev: 'Příslušenství', url: 'prislusenstvi.html' },
};
