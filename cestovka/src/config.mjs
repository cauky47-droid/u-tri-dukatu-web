// Jediné místo pro značku, příplatky, zálohy a platby. Firma je smyšlená.
// Složka webu na hostingu, používá ji .htaccess. Na vlastní subdoméně stačí '/'.
export const koren = '/cestovka/';

export const znacka = {
  nazev: 'Obratník',
  podtitul: 'Cestovní kancelář pro dlouhé dovolené',
  firma: 'Obratník cestovní kancelář s.r.o.',     // smyšlená firma
  ico: '00000000',                                // záměrně neplatné
  ulice: 'Ukázková 23', mesto: 'Praha 1', psc: '110 00',
  email: 'cesty@obratnik.example',                // doména .example nikdy neexistuje
  telefon: '+420 555 023 260',
  hodiny: 'po–pá 9–18',
};

export const kategorie = {
  ostrovy: { nazev: 'Ostrovy', url: 'ostrovy.html', h1: 'Ostrovy a laguny', perex: 'Teplé moře, vily u vody a málo přesunů. U každého ostrova píšeme, kdy fouká a kdy prší.' },
  divocina: { nazev: 'Safari a divočina', url: 'safari-a-divocina.html', h1: 'Safari a divočina', perex: 'Malé tábory v parcích, vlastní terénní auto a průvodce, který tam žije.' },
  kultura: { nazev: 'Města a kultura', url: 'mesta-a-kultura.html', h1: 'Města a kultura', perex: 'Paláce, chrámy a trhy se soukromým průvodcem a časem i na kávu.' },
  sever: { nazev: 'Hory a led', url: 'hory-a-led.html', h1: 'Hory a led', perex: 'Patagonie, Island a Lofoty. Délku túr si volíte sami, teplo čeká večer.' },
  plavby: { nazev: 'Plavby', url: 'plavby.html', h1: 'Plavby', perex: 'Malé lodě, které zastaví tam, kam se velké nevejdou.' },
  blizko: { nazev: 'Do tří hodin letu', url: 'blizko.html', h1: 'Do tří hodin letu', perex: 'Na prodloužený týden, bez časového posunu a bez očkování.' },
};

/** Příplatky k ceně za osobu (doplatek za business je u každé cesty zvlášť). */
export const pojisteni = { evropa: 990, svet: 2890 };
export const odvozZDomu = 2400;                   // za rezervaci tam i zpět, Praha a 60 km okolo
export const letiste = [
  { id: 'prg', nazev: 'Praha', pripl: 0 },
  { id: 'vie', nazev: 'Vídeň', pripl: -1500 },
  { id: 'muc', nazev: 'Mnichov', pripl: -2000 },
];
export const samostatnyPokoj = 0.32;              // doplatek za osobu, která bydlí sama
export const detskaSleva = 0.25;                  // do 11 let na přistýlce
export const zaloha = { pct: 30, doplatekDnu: 60 };
export const storno = [
  ['90 a více dnů', 10], ['89 až 60 dnů', 30], ['59 až 30 dnů', 60], ['29 až 15 dnů', 80], ['14 dnů a méně', 100],
];
export const platby = [
  { id: 'opce', ikona: 'hodiny', nazev: 'Podržet 48 hodin zdarma', popis: 'Místa vám zablokujeme, zaplatíte až po potvrzení. Nejde u odletů do 30 dnů.', nula: true, minDnu: 30 },
  { id: 'prevod', ikona: 'banka', nazev: 'Bankovním převodem', popis: 'QR kód a údaje k platbě přijdou se smlouvou.' },
  { id: 'karta', ikona: 'karta', nazev: 'Kartou online', popis: 'Visa nebo Mastercard, jen pro platbu do 200 000 Kč.', do: 200000 },
  { id: 'faktura', ikona: 'faktura', nazev: 'Na firmu, fakturou', popis: 'Splatnost 7 dnů, potřebujeme IČO.', firma: true },
];
export const vhodne = { dva: 'Ve dvou', rodina: 'S dětmi', pohyb: 'Aktivně', klid: 'V klidu', zvirata: 'Za zvířaty', jidlo: 'Za jídlem' };
