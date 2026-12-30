// XML feedy pro Heureku a Zboží.cz. Jeden SHOPITEM na variantu, varianty spojuje ITEMGROUP_ID.
// Každá skupina je obalená <!--z:slug-->…<!--/z-->, aby brána uměla skryté zboží z feedu vynechat.
// Cenu <!--c:id-->…<!--/c--> brána přepíše podle správy.
// base = kořen webu i se závorkou lomítka (demo URL, nebo token ⟦adresa⟧ doplněný ve správě).

import { createHash } from 'node:crypto';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const text = s => esc(String(s ?? '').replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim());

// Zařazení podle aktuálního stromu Heureky (heureka-sekce.xml) a typu spotřebiče.
const VELKE = 'Heureka.cz | Velké spotřebiče | ', KUCHYN = VELKE + 'Spotřebiče do kuchyně | ';
const KATEGORIE = {
  'Pračka': VELKE + 'Pračky a sušičky | Pračky',
  'Sušička': VELKE + 'Pračky a sušičky | Sušičky prádla',
  'Chladnička s mrazničkou': KUCHYN + 'Chlazení a mražení | Lednice',
  'Mraznička': KUCHYN + 'Chlazení a mražení | Mrazáky',
  'Vestavná myčka': KUCHYN + 'Myčky nádobí',
  'Myčka': KUCHYN + 'Myčky nádobí',
  'Vestavná trouba': KUCHYN + 'Vaření a ohřívání | Vestavné trouby',
  'Sporák': KUCHYN + 'Vaření a ohřívání | Sporáky',
  'Mikrovlnná trouba': KUCHYN + 'Vaření a ohřívání | Mikrovlnné trouby',
};
/** Heureka bere jen písmena bez diakritiky, číslice, - a _, nejvýš 36 znaků. Dlouhé označení zkrátí a odliší otiskem. */
const ident = s => { s = s.replace(/[^A-Za-z0-9_-]+/g, '-'); return s.length <= 36 ? s : s.slice(0, 27) + '-' + createHash('md5').update(s).digest('hex').slice(0, 8); };

/** Z názvu vytáhne modelové označení (nejdelší token s číslicí i písmenem), např. „WGG244Z5CS". */
const model = nazev => (String(nazev).match(/[A-Z0-9][A-Z0-9/-]{3,}/g) || [])
  .filter(t => /\d/.test(t) && /[A-Z]/.test(t)).sort((a, b) => b.length - a.length)[0] || '';

/** Technické parametry do PARAM bloků – jen vyplněné, s jednotkami. */
function parametry(p) {
  const out = [];
  const pridej = (n, v) => { if (v !== null && v !== undefined && v !== '') out.push([n, v]); };
  pridej('Energetická třída', p.energie);
  pridej('Náplň', p.naplni && `${p.naplni} kg`);
  pridej('Otáčky', p.otacky && `${p.otacky} ot./min`);
  pridej('Objem', p.objem && `${p.objem} l`);
  pridej('Počet sad nádobí', p.sad);
  pridej('Výkon', p.vykon && `${p.vykon} W`);
  pridej('Hlučnost', p.hluk && `${p.hluk} dB`);
  pridej('Rozměry (V×Š×H)', p.rozmery);
  pridej('Šířka', p.sirka && `${p.sirka} cm`);
  return out.map(([n, v]) => `<PARAM><PARAM_NAME>${esc(n)}</PARAM_NAME><VAL>${text(v)}</VAL></PARAM>`).join('');
}

/** Vyrobí feed. heureka = přidá značku <PRODUCT>; sale = počítat s výprodejovou cenou. */
function feed(produkty, base, { heureka, sale }) {
  const polozky = produkty.filter(p => p.kat !== 'rozbalene').map(p => {   // rozbalené kusy srovnávač páruje s novými, cena by klamala
    const kat = KATEGORIE[String(p.typ).replace(/\u00a0/g, ' ')] || KUCHYN.slice(0, -3);
    const no = model(p.nazev);
    const popis = text(p.perex || p.claim);
    const par = parametry(p);
    const polozka = v => {
      const cena = sale ? Math.min(v.akce ?? v.cena, v.cena) : v.cena;
      const jmeno = p.nazev + (v.o2 && p.l2 === 'Barva' ? `, ${v.o2.toLowerCase()}` : '');
      return '<SHOPITEM>'
        + `<ITEM_ID>${ident(v.id)}</ITEM_ID>`
        + `<PRODUCTNAME>${text(jmeno)}</PRODUCTNAME>`
        + (heureka ? `<PRODUCT>${text(jmeno)}</PRODUCT>` : '')
        + `<DESCRIPTION>${popis}</DESCRIPTION>`
        + `<URL>${esc(base + p.url)}</URL>`
        + `<IMGURL>${esc(base + 'assets/img/' + (v.img || p.foto) + '-800.webp')}</IMGURL>`
        + `<PRICE_VAT><!--c:${v.id}-->${cena}<!--/c--></PRICE_VAT>`
        + `<MANUFACTURER>${text(p.znacka)}</MANUFACTURER>`
        + `<CATEGORYTEXT>${esc(kat)}</CATEGORYTEXT>`
        + (no ? `<PRODUCTNO>${esc(no)}</PRODUCTNO>` : '')
        + par
        + `<DELIVERY_DATE>${v.sklad > 0 ? 0 : 7}</DELIVERY_DATE>` + (heureka ? '<DELIVERY></DELIVERY>' : '')
        + (p.varianty.length > 1 ? `<ITEMGROUP_ID>${ident(p.slug)}</ITEMGROUP_ID>` : '')
        + '</SHOPITEM>';
    };
    return `<!--z:${p.slug}-->${p.varianty.map(polozka).join('')}<!--/z-->`;
  }).join('\n');
  return `<?xml version="1.0" encoding="utf-8"?>\n<SHOP>\n${polozky}\n</SHOP>\n`;
}

export const heureka = (produkty, base, sale = false) => feed(produkty, base, { heureka: true, sale });
export const zbozi = (produkty, base, sale = false) => feed(produkty, base, { heureka: false, sale });
