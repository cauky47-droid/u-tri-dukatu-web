// Katalog spotřebičů: kategorie, hledání a oblíbené. Karty i filtry se píší už při sestavení.
import { sZbozim, esc, obr, karta, ikona } from '../lib/html.mjs';

const klic = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const nb = s => String(s).replace(/(?<=^|[\s(>])([kKsSvVzZoOuUaAiI]) /g, '$1\u00a0').replace(/(\d) (?=\d{3}\b|Kč|kg|l|cm|dB|W|sad)/g, '$1\u00a0');
const tvar = n => (n === 1 ? 'produkt' : n > 1 && n < 5 ? 'produkty' : 'produktů');
const pocet = n => `${n}\u00a0${tvar(n)}`;

const BARVY_HEX = { 'Bílá': '#e9e8e3', 'Nerez': '#c4c8cd', 'Černá': '#2a2a2a' };
const ENERGIE_PORAD = ['A', 'A+', 'A++', 'A+++', 'B', 'C', 'D', 'E', 'F', 'G'];
const pasmoNaplni = p => { const n = Number(p.naplni); return !n ? null : n <= 7 ? 'do 7 kg' : n === 8 ? '8 kg' : '9 kg a víc'; };
const pasmoObjem = p => { const n = Number(p.objem); return !n ? null : n < 120 ? 'do 120 l' : n <= 250 ? '120 až 250 l' : '250 l a víc'; };
const pasmoVykon = p => { const n = Number(p.vykon); return !n ? null : n <= 800 ? 'do 800 W' : '800 W a víc'; };

const FASETY = {
  typ: { nazev: 'Druh', z: p => () => p.typ },
  znacka: { nazev: 'Značka', z: p => () => p.znacka },
  energie: { nazev: 'Energetická třída', z: p => () => p.energie, porad: (a, b) => ENERGIE_PORAD.indexOf(a) - ENERGIE_PORAD.indexOf(b) },
  naplni: { nazev: 'Náplň', z: p => () => pasmoNaplni(p), porad: (a, b) => parseFloat(a) - parseFloat(b) },
  objem: { nazev: 'Objem', z: p => () => pasmoObjem(p), porad: (a, b) => parseFloat(a) - parseFloat(b) },
  sirka: { nazev: 'Šířka', z: p => () => (p.sirka ? `${p.sirka} cm` : null) },
  vykon: { nazev: 'Výkon', z: p => () => pasmoVykon(p) },
  barva: { nazev: 'Barva', dva: true, z: () => v => v.o2 },
};
const PORADI = {
  pracky: ['typ', 'znacka', 'naplni', 'energie', 'barva'],
  chlazeni: ['typ', 'znacka', 'objem', 'energie', 'barva'],
  mycky: ['znacka', 'sirka', 'energie', 'barva'],
  vareni: ['typ', 'znacka', 'energie', 'barva'],
  male: ['typ', 'znacka', 'vykon', 'barva'],
  rozbalene: ['typ', 'znacka', 'barva'],
};

function fasety(kat, polozky) {
  const data = {}, fas = [];
  polozky.forEach(p => p.varianty.forEach(v => { data[v.id] = {}; }));
  for (const id of (PORADI[kat] || [])) {
    const d = FASETY[id], hodnoty = new Map();
    for (const p of polozky) { const f = d.z(p); for (const v of p.varianty) { const h = f(v); if (h) { hodnoty.set(klic(h), h); (data[v.id][id] = data[v.id][id] || []).push(klic(h)); } } }
    if (hodnoty.size < 2) continue;
    const vol = [...hodnoty]; if (d.porad) vol.sort((a, b) => d.porad(a[1], b[1]));
    fas.push({ id, nazev: d.nazev, dva: d.dva, vol });
  }
  return { data, fas };
}

const razeni = [['', 'Naše pořadí'], ['nejlevnejsi', 'Od nejlevnějšího'], ['nejdrazsi', 'Od nejdražšího'], ['nazev', 'Podle názvu']];
const volba = (f, [k, t]) => `<label class="volba"><input type="checkbox" name="${f.id}" value="${k}" data-text="${esc(t)}">${f.id === 'barva' ? `<i class="volba-barva" style="--b:${BARVY_HEX[t] || '#ccc'}"></i>` : ''}<span>${esc(t.replace(/(\d) /, '$1\u00a0'))}</span> <b data-n></b></label>`;
const faseta = f => `<fieldset class="faseta faseta-${f.id}${f.dva ? ' faseta-dva' : ''}"><legend>${f.nazev}</legend>${f.vol.map(v => volba(f, v)).join('')}</fieldset>`;
function filtr(fas) {
  return `<aside class="kat-filtr" id="kat-filtr" aria-label="Filtr" hidden><form class="filtr" id="filtr" autocomplete="off">
<div class="filtr-hl"><h2>Filtr</h2><button type="button" class="ib" data-filtr-zavrit aria-label="Zavřít filtr">${ikona('krizek')}</button></div>
<div class="filtr-telo">
${fas.filter(f => f.id !== 'barva').map(faseta).join('\n')}
<fieldset class="faseta faseta-cena"><legend>Cena v&nbsp;korunách</legend><label><span>od</span><input type="text" inputmode="numeric" name="od" maxlength="9"></label><label><span>do</span><input type="text" inputmode="numeric" name="do" maxlength="9"></label></fieldset>
${fas.filter(f => f.id === 'barva').map(faseta).join('')}
</div>
<div class="filtr-pata"><button type="submit" class="tl" data-filtr-hotovo>Zobrazit produkty</button><button type="button" class="tl tl-obrys" data-zrusit>Zrušit filtry</button></div>
</form></aside>`;
}

function katalog({ kat, polozky, hlava, dlazdice, prazdno }) {
  if (!polozky.length) return `${hlava}<div class="obal kat"><div class="prazdno"><h2>${prazdno[0]}</h2><p>${prazdno[1]}</p></div></div>`;
  const { data, fas } = fasety(kat, polozky);
  const zbyva = 3 - (polozky.length % 3);
  return `${hlava}
<div class="obal kat" id="katalog" data-jednotka="produkt">
${filtr(fas)}
<section class="kat-vypis" aria-label="Seznam">
<div class="kat-lista"><p class="kat-pocet" id="kat-pocet" role="status" tabindex="-1">${pocet(polozky.length)}</p>
<button type="button" class="tl tl-obrys kat-otevrit" data-filtr-otevrit aria-haspopup="dialog" hidden>Filtrovat<b data-aktivnich hidden></b></button>
<label class="kat-razeni" hidden><span>Seřadit</span><select class="vyber" id="kat-razeni">${razeni.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label></div>
<ul class="kat-cipy" id="kat-cipy" aria-label="Zapnuté filtry" hidden></ul>
<ul class="mrizka kat-mrizka" id="kat-mrizka">
${polozky.map(p => sZbozim(p.slug, `<li data-slug="${p.slug}">${karta(p, { h: 'h2' })}</li>`)).join('\n')}
<li class="dlazdice dlazdice-${zbyva}" id="kat-dlazdice">${dlazdice}</li>
</ul>
<div class="kat-nic" id="kat-nic" hidden></div>
</section></div>
<dialog class="filtr-dialog" id="filtr-dialog" aria-label="Filtr"></dialog>
<script type="application/json" id="kat-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<template id="kat-prazdno"><div class="obal kat"><div class="prazdno"><h2>${prazdno[0]}</h2><p>${prazdno[1]}</p></div></div></template>`;
}

const hlavaKat = ({ trida, h1, text, foto }) => `<div class="kat-hlava ${trida}"><div class="obal kat-hlava-in"><div class="kat-hlava-text"><h1>${h1}</h1><p>${nb(text)}</p></div>${foto ? `<img class="kat-hlava-foto" src="${obr(foto, 800)}" width="520" height="520" alt="" fetchpriority="high">` : ''}</div></div>`;

export default ({ produkty, cfg }) => {
  const v = k => produkty.filter(p => p.kat === k);
  const css = ['katalog'], js = ['katalog-filtr'];
  const zdarma = cfg.dopravaZdarmaOd.toLocaleString('cs-CZ').replace(/\s/g, '\u00a0') + '\u00a0Kč';
  const fotka = (arr) => (arr[0] ? arr[0].foto : '');
  const dlazEn = `<div class="dl-text"><h2>${nb('Energetická třída se počítá znovu')}</h2><p>${nb('Stupnice je A až G. Áčko dnes ušetří nejvíc, do béčka a céčka spadla i úsporná technika. Vysvětlujeme v poradně.')}</p><a class="tl tl-lim" href="clanek-energeticke-tridy.html">Jak číst štítek</a></div>`;
  const dlazOdvoz = `<div class="dl-text"><h2>${nb(`Dovoz zdarma od ${zdarma}`)}</h2><p>${nb('Starý spotřebič odvezeme zdarma a ekologicky zlikvidujeme. Montáž a zapojení dořešíme na místě.')}</p><a class="tl tl-lim" href="odvoz.html">Doprava, montáž a odvoz</a></div>`;

  const kategorie = Object.keys(cfg.kategorie).filter(k => k !== 'rozbalene').map(k => {
    const polozky = v(k), meta = cfg.kategorie[k];
    const tridy = { pracky: 'plocha', chlazeni: 'plocha-sv', mycky: 'plocha', vareni: 'plocha-sv', male: 'plocha' };
    const texty = {
      pracky: 'Přední plnění, nízká spotřeba a tiché ždímání. Vyberte náplň v\u00a0kilech, energetickou třídu a značku.',
      chlazeni: 'Kombinované chladničky, jednodveřové i\u00a0mrazáky. Filtrujte podle objemu, třídy a rozměrů.',
      mycky: 'Volně stojící i\u00a0vestavné, šířka 60 i\u00a045\u00a0cm. Podle počtu sad nádobí a\u00a0hlučnosti.',
      vareni: 'Volně stojící sporáky a\u00a0vestavné trouby s\u00a0horkovzduchem. Podle objemu trouby a\u00a0provedení.',
      male: 'Mikrovlnné trouby a\u00a0menší spotřebiče. Podle výkonu, objemu a\u00a0značky.',
    };
    return {
      file: meta.url, title: `${meta.nazev} | ${cfg.znacka.nazev}`, css, js, crumbs: [[meta.nazev]], nav: meta.url, body: 'str-katalog',
      desc: `${meta.nazev} v\u00a0obchodě ${cfg.znacka.nazev}. ${texty[k]}`,
      html: katalog({
        kat: k, polozky,
        hlava: hlavaKat({ trida: tridy[k], h1: meta.nazev, text: texty[k], foto: fotka(polozky) }),
        dlazdice: k === 'pracky' || k === 'male' ? dlazEn : dlazOdvoz,
        prazdno: ['Regál je prázdný', `${meta.nazev} tu teď nemáme. Mrkněte na <a href="index.html">úvod</a>.`],
      }),
    };
  });

  const rozb = v('rozbalene'), metaR = cfg.kategorie.rozbalene;
  const strRozbalene = {
    file: metaR.url, title: `${metaR.nazev} | ${cfg.znacka.nazev}`, css, js, crumbs: [[metaR.nazev]], nav: metaR.url, body: 'str-katalog',
    desc: 'Rozbalené a předváděcí spotřebiče se slevou. Plně funkční, se zárukou jako nové.',
    html: katalog({
      kat: 'rozbalene', polozky: rozb,
      hlava: hlavaKat({ trida: 'plocha-sv', h1: metaR.nazev, text: 'Vrácené, přebalené nebo vystavené kusy za nižší cenu. Funkčně v\u00a0pořádku, se zárukou a\u00a0právem na vrácení jako u\u00a0nových.', foto: fotka(rozb) }),
      dlazdice: dlazOdvoz,
      prazdno: ['Zrovna rozprodáno', 'Rozbalené kusy mizí rychle. Mezitím mrkněte na <a href="vyprodej.html">výprodej</a>.'],
    }),
  };

  const bezJs = '<noscript><style>.hl-form{display:none}</style><p class="obal kat-noscript">Tahle stránka potřebuje JavaScript. Bez něj si projděte kategorie v\u00a0menu.</p></noscript>';
  const strHledani = {
    file: 'hledani.html', title: `Hledání | ${cfg.znacka.nazev}`, css, js, crumbs: [['Hledání']], nav: 'hledani.html', body: 'str-katalog',
    desc: 'Hledání ve spotřebičích: pračky, lednice, myčky, sporáky i\u00a0mikrovlnky.',
    html: `<div class="kat-hlava plocha hl-hlava"><div class="obal"><h1>Hledání</h1><form class="hl-form" id="hl-form" role="search"><label class="vh" for="hl-q">Co hledáte</label><input id="hl-q" type="search" autocomplete="off" enterkeyhint="search" maxlength="80" placeholder="třeba lednice Bosch nebo myčka 45"><button class="tl tl-lim" type="submit">Hledat</button></form></div></div>
<div class="obal hl-vysledky"><p class="kat-pocet" id="hl-pocet" role="status" tabindex="-1"></p><div class="hl-druhy" id="hl-druhy" role="group" aria-label="Druh zboží" hidden></div><div id="hl-obsah"></div></div>${bezJs}`,
  };
  const strOblibene = {
    file: 'oblibene.html', title: `Oblíbené | ${cfg.znacka.nazev}`, css, js, crumbs: [['Oblíbené']], nav: 'oblibene.html', body: 'str-katalog',
    desc: 'Spotřebiče, které jste si uložili srdíčkem.',
    html: `<div class="obal ob"><div class="sekce-hl"><div><h1 id="ob-h" tabindex="-1">Oblíbené</h1><p class="ob-uvod" id="ob-uvod" role="status"></p></div></div><div id="ob-obsah"></div></div>${bezJs}`,
  };
  return [...kategorie, strRozbalene, strHledani, strOblibene];
};
