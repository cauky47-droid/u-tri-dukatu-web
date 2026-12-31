// Jediné místo pro značku, akci, dopravu a platby. Firma je smyšlená, dokud se web nespustí ve správě.
// Web se sestavuje dvakrát: jako ukázka a jako ostrý obchod (OSTRE=1). V ostrém doplňuje údaje firmy server ze správy.
export const ukazka = !process.env.OSTRE;
const ukazkova = {
  nazev: 'Ohryzek',
  podtitul: 'iPhony a všechno kolem nich',
  firma: 'Ohryzek ukázkový obchod s.r.o.',        // smyšlená firma
  ico: '00000000', dic: 'CZ00000000',             // záměrně neplatné
  ulice: 'Ukázková 12', mesto: 'Brno', psc: '602 00',
  email: 'obchod@ohryzkarna.cz',        // schránka je skutečná, ve správě ji předvyplní firma()
  telefon: '+420 555 010 203',
  hodiny: 'po–pá 9–18, so 9–13',
};
const zeSpravy = Object.fromEntries(['firma', 'ico', 'dic', 'ulice', 'mesto', 'psc', 'email', 'telefon', 'hodiny', 'prodejna', 'zapis'].map(k => [k, `⟦${k}⟧`]));
export const znacka = ukazka ? ukazkova : { nazev: ukazkova.nazev, podtitul: ukazkova.podtitul, ...zeSpravy };
export const slevovyKod = ukazka ? { kod: 'UKAZKA5', pct: 5 } : null;
export const akce = {
  nazev: 'Povánoční výprodej',
  od: '2026-12-27T00:00:00+01:00',
  do: '2026-12-31T23:59:59+01:00',
  termin: '27.–31. 12.',
  // sleva v % podle produktu, jinak podle kategorie
  produkty: { 'iphone-18-pro-max': 5, 'iphone-18-pro': 5, 'iphone-17-pro-max': 7, 'iphone-17-pro': 7, 'iphone-air': 8, 'iphone-17': 6, 'iphone-16': 10 },
  kategorie: { iphony: 6, zanovni: 8, prislusenstvi: 20 },
};
/**
 * Kamenná prodejna se rekonstruuje a do té doby stojí i výkup a vyzvednutí. Datum jde změnit ve správě, server pak přepíše
 * i texty. Od toho dne sám ukáže texty pro otevřenou prodejnu, viz sVykup() v html.mjs.
 */
export const vykup = { od: '2027-02-01', odSlovy: '1.\u00a0února 2027' };
export const doprava = [
  { id: 'box', nazev: 'Výdejní box nebo pobočka', popis: 'Doručení do 2 pracovních dnů, box je přístupný 24/7', cena: 79, veze: true },
  { id: 'kuryr', nazev: 'Kurýr na adresu', popis: 'Příští pracovní den, SMS s hodinovým oknem', cena: 129, veze: true },
  { id: 'prodejna', nazev: ukazka ? 'Vyzvednutí na prodejně v Brně' : 'Vyzvednutí na prodejně', popis: 'Připraveno do 2 hodin v otevírací době', cena: 0, stoji: `Kvůli rekonstrukci prodejny bude možné až od ${vykup.odSlovy}` },
];
/**
 * Platby na míru klientovi: `zapnuto: false` způsob odebere z pokladny, detailu, patičky i ze všech textů.
 * Zapnutí, příplatky a limity pak přepisuje správa (obchod() ve spolecne.php). Zboží v textech proto obalují značky m() a mc() z html.mjs.
 * ostre = jde nabízet i bez smlouvy s platební bránou, ostatní se v ostrém provozu neukážou.
 * jen = ke které dopravě jde vybrat, od / do = pro jakou částku, firma = jen s IČO.
 * veta = tvar do vět („zaplatíte kartou online“), kratce = do patičky, potom = co by následovalo po objednání.
 */
const vsechnyPlatby = [
  { zapnuto: true, id: 'karta', skupina: 'hned', ikona: 'karta', nazev: 'Kartou online', kratce: 'Karta', veta: 'kartou online', popis: 'Visa nebo Mastercard, potvrdíte v aplikaci své banky', cena: 0, potom: 'Otevřel by platební bránu na zaplacení kartou.' },
  { zapnuto: true, id: 'applepay', skupina: 'hned', ikona: 'telefon', nazev: 'Apple Pay', kratce: 'Apple Pay', veta: 'přes Apple Pay', popis: 'Bez opisování karty, stačí Face ID nebo Touch ID', cena: 0, potom: 'Otevřel by okno Apple Pay k potvrzení platby.' },
  { zapnuto: true, id: 'googlepay', skupina: 'hned', ikona: 'telefon', nazev: 'Google Pay', kratce: 'Google Pay', veta: 'přes Google Pay', popis: 'Kartou uloženou v účtu Google', cena: 0, potom: 'Otevřel by okno Google Pay k potvrzení platby.' },
  { zapnuto: true, id: 'banka', skupina: 'hned', ikona: 'banka', nazev: 'Online převodem z banky', kratce: 'Online převod', veta: 'online převodem z banky', popis: 'Vyberete svou banku a předvyplněnou platbu jen potvrdíte', cena: 0, potom: 'Přesměroval by vás do internetového bankovnictví s vyplněnou platbou.' },
  { zapnuto: true, ostre: true, id: 'prevod', skupina: 'hned', ikona: ukazka ? 'qr' : 'banka', ...(ukazka ? { nazev: 'Převodem přes QR kód', kratce: 'QR platba', veta: 'převodem přes QR kód' } : { nazev: 'Bankovním převodem', kratce: 'Převod', veta: 'bankovním převodem' }), popis: ukazka ? 'Zboží odešleme, jakmile peníze dorazí na účet' : 'Číslo účtu a variabilní symbol pošleme e-mailem, jakmile objednávku potvrdíme', cena: 0, potom: 'Ukázal by QR kód a údaje k převodu. Zboží by odeslal po připsání peněz.' },
  { zapnuto: true, id: 'splatky', skupina: 'pozdeji', ikona: 'kalendar', nazev: 'Na splátky', kratce: 'Splátky', veta: 'na splátky', popis: '3, 6 nebo 10 splátek bez navýšení', cena: 0, od: 3000, pocty: [3, 6, 10], potom: 'Předal by vás splátkové společnosti, která by žádost posoudila.' },
  { zapnuto: true, ostre: true, id: 'faktura', skupina: 'pozdeji', ikona: 'faktura', nazev: 'Na fakturu', kratce: 'Faktura', veta: 'na fakturu se splatností 14 dnů', popis: 'Jen pro firmy s IČO, splatnost 14 dnů', cena: 0, firma: true, splatnost: 14, potom: 'Ověřil by firmu a fakturu se splatností 14 dnů by poslal e-mailem.' },
  { zapnuto: true, ostre: true, id: 'dobirka', skupina: 'prevzeti', ikona: 'hotovost', nazev: 'Na dobírku', kratce: 'Dobírka', veta: 'na dobírku', popis: 'Hotově nebo kartou při převzetí', cena: 39, do: 50000, jen: ['box', 'kuryr'], potom: 'Peníze by chtěl až při předání balíku.' },
  { zapnuto: true, ostre: true, id: 'namiste', skupina: 'prevzeti', ikona: 'obchod', nazev: 'Na prodejně', kratce: 'Na prodejně', veta: 'na prodejně', popis: 'Hotově nebo kartou při vyzvednutí', cena: 0, stoji: `Půjde až s vyzvednutím na prodejně, od ${vykup.odSlovy}`, jen: ['prodejna'], potom: 'Peníze by chtěl až na prodejně.' },
];
export const platba = vsechnyPlatby.filter(p => p.zapnuto && (ukazka || p.ostre));
export const skupinyPlateb = { hned: 'Zaplatit hned', pozdeji: 'Zaplatit později', prevzeti: 'Zaplatit při převzetí' };
export const dopravaZdarmaOd = 2000;
export const vraceniDnu = 30;                    // dobrovolná lhůta, zákonná je 14 dní
export const kategorie = {
  iphony: { nazev: 'iPhony', url: 'iphony.html' },
  zanovni: { nazev: 'Zánovní', url: 'zanovni.html' },
  prislusenstvi: { nazev: 'Příslušenství', url: 'prislusenstvi.html' },
};
