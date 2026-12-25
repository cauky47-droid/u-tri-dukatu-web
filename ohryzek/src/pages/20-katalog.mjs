// Katalog: iPhony, zánovní, příslušenství, hledání, oblíbené a porovnání.
// Karty i filtry se píší už při sestavení; bez JavaScriptu zůstane vidět celý seznam.
import { sZbozim, sVykup, m, mc, esc, obr, karta, ikona } from '../lib/html.mjs';

const klic = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** pevná mezera za jednopísmennou předložkou a mezi číslem a jednotkou */
const nb = s => s.replace(/(?<=^|[\s(>])([kKsSvVzZoOuUaAiI]) /g, '$1\u00a0').replace(/(\d) (?=\d{3}\b|Kč|GB|TB|dn)/g, '$1\u00a0');
const jednotky = { telefon: ['telefon', 'telefony', 'telefonů'], produkt: ['produkt', 'produkty', 'produktů'] };
const tvar = (n, t) => jednotky[t][n === 1 ? 0 : n > 1 && n < 5 ? 1 : 2];
const pocet = (n, t) => `${n}\u00a0${tvar(n, t)}`;
const velke = s => s[0].toUpperCase() + s.slice(1);

/* ---- z čeho se skládají filtry ---- */
const rada = p => { const m = p.nazev.match(/iPhone\s+(\d+|Air|SE|X[RS]?)/i); return m ? `iPhone ${m[1]}` : p.nazev; };
// „Zánovní iPhone 17“ i „iPhone 17 (zánovní)“ → „iPhone 17“
const model = p => p.nazev.replace(/\s*[(,–-]?\s*(zánovní|použitý|repasovaný|rozbalený)\)?/i, '').trim();
const uloz = v => (v.o1.match(/\d+\s*[GT]B/) || [])[0]?.replace(/\s+/, ' ');
const stav = (p, v) => {
  if (p.stav) return p.stav;
  const zb = v.o1.replace(/\d+\s*[GT]B/, '').replace(/^[\s·,–-]+|[\s·,–-]+$/g, '');
  return uloz(v) && zb ? velke(zb) : null;
};
const rodiny = [
  ['Průhledná', '#e4eaec', /pruhled/], ['Oranžová', '#d0703a', /oranz|terak/], ['Modrá', '#6f8fc0', /modr|ultramarin|ledov/], ['Zelená', '#9aa585', /zelen|salvej|mechov/],
  ['Fialová', '#b3a5cc', /fial|levandul/], ['Růžová', '#e9b9c4', /ruzov/], ['Červená', '#7d2a33', /cerven|burgund/], ['Zlatá', '#d8c7a1', /zlat|zlut|poust|piskov/],
  ['Stříbrná', '#dfe0e3', /stribr/], ['Bílá', '#f3f2ee', /bil|hvezdn/], ['Titanová', '#9a958c', /titan/], ['Šedá', '#8d8c88', /sed/], ['Černá', '#26262a', /cern|inkoust|grafit|pulnoc/],
];
const rodina = v => (rodiny.find(r => r[2].test(klic(v.o2))) || [v.o2, v.hex])[0];
const typy = [
  ['Powerbanky a baterie', /powerbank|baterie/], ['Kryty', /kryt|obal|pouzdro/], ['Ochranná skla', /sklo|glass|folie/], ['Nabíječky a adaptéry', /nabijec|adapter|station|stojan/],
  ['Kabely', /kabel/], ['Peněženky', /penezenk/], ['Sluchátka', /airpods|sluchatk/], ['Lokátory', /airtag|lokator/],
];
const typyPorad = ['Kryty', 'Ochranná skla', 'Nabíječky a adaptéry', 'Kabely', 'Powerbanky a baterie', 'Peněženky', 'Sluchátka', 'Lokátory', 'Ostatní'];
const typ = p => (typy.find(t => t[1].test(p.slug)) || ['Ostatní'])[0];

/** Které modely telefonů varianta obslouží. Kryt podle modelu varianty, zbytek podle pole sedi. */
function sediNa(p, telefony) {
  const vse = [...new Set(telefony.map(t => klic(model(t))))];
  const zeSedi = Array.isArray(p.sedi) ? [...new Set(p.sedi.map(s => { const t = telefony.find(x => x.slug === s); return t ? klic(model(t)) : s; }))] : null;
  const jmenem = p.varianty.map(v => v.o1.split(/\s*[,/]\s*/).map(klic).filter(k => vse.includes(k)));
  const jmenovane = new Set(jmenem.flat());
  const zbytek = zeSedi ? zeSedi.filter(k => !jmenovane.has(k)) : jmenovane.size ? [] : vse;
  // sklo pro 17 Pro sedí i na 18 Pro: model bez vlastní varianty patří k variantě stejné velikosti
  const velikost = k => k.replace(/-\d+e?/, '');
  const patri = (k, i) => !jmenovane.size || jmenem[i].some(j => velikost(j) === velikost(k)) || ![...jmenovane].some(j => velikost(j) === velikost(k));
  return new Map(p.varianty.map((v, i) => [v.id, [...jmenem[i], ...zbytek.filter(k => patri(k, i))]]));
}

const razeni = [['', 'Naše pořadí'], ['nejlevnejsi', 'Od nejlevnějšího'], ['nejdrazsi', 'Od nejdražšího'], ['nazev', 'Podle názvu']];
const poradiGB = s => parseFloat(s) * (/TB/.test(s) ? 1024 : 1);

function fasety(kat, polozky, telefony) {
  const def = {
    rada: { nazev: 'Řada', z: p => () => rada(p) },
    typ: { nazev: 'Co hledáte', z: p => () => typ(p), porad: (a, b) => typyPorad.indexOf(a) - typyPorad.indexOf(b) },
    uloziste: { nazev: 'Úložiště', dva: true, z: () => uloz, porad: (a, b) => poradiGB(a) - poradiGB(b) },
    stav: { nazev: 'Stav', z: p => v => stav(p, v) },
    barva: { nazev: 'Barva', dva: true, z: () => rodina, porad: (a, b) => rodiny.findIndex(r => r[0] === b) - rodiny.findIndex(r => r[0] === a) },
    znacka: { nazev: 'Značka', z: p => () => p.znacka },
  };
  const poradi = { iphony: ['rada', 'uloziste', 'barva'], zanovni: ['rada', 'stav', 'uloziste', 'barva'], prislusenstvi: ['typ', 'znacka'] }[kat];
  const data = {}, fas = [];
  polozky.forEach(p => p.varianty.forEach(v => { data[v.id] = {}; }));
  for (const id of poradi) {
    const d = def[id], hodnoty = new Map();
    for (const p of polozky) { const f = d.z(p); for (const v of p.varianty) { const h = f(v); if (h) { hodnoty.set(klic(h), h); data[v.id][id] = [klic(h)]; } } }
    if (hodnoty.size < 2) continue;
    const vol = [...hodnoty]; if (d.porad) vol.sort((a, b) => d.porad(a[1], b[1]));
    fas.push({ id, nazev: d.nazev, dva: d.dva, vol });
  }
  let modely = [];
  if (kat === 'prislusenstvi') {
    for (const p of polozky) for (const [id, s] of sediNa(p, telefony)) data[id].sedi = s;
    const jdou = new Set(Object.values(data).flatMap(d => d.sedi));
    modely = [...new Map(telefony.map(t => [klic(model(t)), model(t)]))].filter(m => jdou.has(m[0]));
  }
  return { data, fas, modely };
}

const volba = (f, [k, t]) => `<label class="volba"><input type="checkbox" name="${f.id}" value="${k}" data-text="${esc(t)}">${f.id === 'barva' ? `<i class="volba-barva" style="--b:${(rodiny.find(r => r[0] === t) || [])[1] || '#ccc'}"></i>` : ''}<span>${esc(t.replace(/(\d) /, '$1\u00a0'))}</span> <b data-n></b></label>`;

const faseta = f => `<fieldset class="faseta faseta-${f.id}${f.dva ? ' faseta-dva' : ''}"><legend>${f.nazev}</legend>${f.vol.map(v => volba(f, v)).join('')}</fieldset>`;
function filtr(fas, jed) {
  return `<aside class="kat-filtr" id="kat-filtr" aria-label="Filtr" hidden><form class="filtr" id="filtr" autocomplete="off">
<div class="filtr-hl"><h2>Filtr</h2><button type="button" class="ib" data-filtr-zavrit aria-label="Zavřít filtr">${ikona('krizek')}</button></div>
<div class="filtr-telo">
${fas.filter(f => f.id !== 'barva').map(faseta).join('\n')}
<fieldset class="faseta faseta-cena"><legend>Cena v&nbsp;korunách</legend><label><span>od</span><input type="text" inputmode="numeric" name="od" maxlength="9"></label><label><span>do</span><input type="text" inputmode="numeric" name="do" maxlength="9"></label></fieldset>
${fas.filter(f => f.id === 'barva').map(faseta).join('')}
</div>
<div class="filtr-pata"><button type="submit" class="tl" data-filtr-hotovo>Zobrazit ${tvar(5, jed)}</button><button type="button" class="tl tl-obrys" data-zrusit>Zrušit filtry</button></div>
</form></aside>`;
}

const srovnat = p => `<button type="button" class="srovnat" data-srovnat="${p.slug}" aria-pressed="false"><i aria-hidden="true">${ikona('fajfka')}</i>Porovnat<span class="vh"> ${esc(p.nazev)}</span></button>`;

function katalog({ kat, polozky, telefony, jed, hlava, dlazdice, prazdno }) {
  if (!polozky.length) return `${hlava({ modely: [] })}<div class="obal kat"><div class="prazdno"><h2>${prazdno[0]}</h2><p>${prazdno[1]}</p></div></div>`;
  const { data, fas, modely } = fasety(kat, polozky, telefony);
  const zbyva = 3 - (polozky.length % 3);
  return `${hlava({ modely })}
<div class="obal kat" id="katalog" data-jednotka="${jed}">
${filtr(fas, jed)}
<section class="kat-vypis" aria-label="Seznam">
<div class="kat-lista"><p class="kat-pocet" id="kat-pocet" role="status" tabindex="-1">${pocet(polozky.length, jed)}</p>
<button type="button" class="tl tl-obrys kat-otevrit" data-filtr-otevrit aria-haspopup="dialog" hidden>Filtrovat<b data-aktivnich hidden></b></button>
<label class="kat-razeni" hidden><span>Seřadit</span><select class="vyber" id="kat-razeni">${razeni.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label></div>
<ul class="kat-cipy" id="kat-cipy" aria-label="Zapnuté filtry" hidden></ul>
<ul class="mrizka kat-mrizka" id="kat-mrizka">
${polozky.map(p => sZbozim(p.slug, `<li data-slug="${p.slug}">${karta(p, { h: 'h2' })}${kat === 'prislusenstvi' ? '' : srovnat(p)}</li>`)).join('\n')}
<li class="dlazdice dlazdice-${zbyva}" id="kat-dlazdice">${dlazdice}</li>
</ul>
<div class="kat-nic" id="kat-nic" hidden></div>
</section></div>
<dialog class="filtr-dialog" id="filtr-dialog" aria-label="Filtr"></dialog>
<script type="application/json" id="kat-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<template id="kat-prazdno"><div class="obal kat"><div class="prazdno"><h2>${prazdno[0]}</h2><p>${prazdno[1]}</p></div></div></template>`;
}

const hlavaKat = ({ trida, h1, text, foto, pod = '' }) => `<div class="kat-hlava ${trida}"><div class="obal kat-hlava-in"><div class="kat-hlava-text"><h1>${h1}</h1><p>${nb(text)}</p>${pod}</div>${foto ? `<img class="kat-hlava-foto" src="${obr(foto, 800)}" width="660" height="800" alt="" fetchpriority="high">` : ''}</div></div>`;

export default ({ produkty, cfg }) => {
  const v = k => produkty.filter(p => p.kat === k);
  const iphony = v('iphony'), zanovni = v('zanovni'), prisl = v('prislusenstvi'), telefony = [...iphony, ...zanovni];
  const fotka = (slug, casti) => { const p = produkty.find(x => x.slug === slug); return p ? (p.varianty.find(x => x.img.includes(casti)) || p.varianty[0]).img : ''; };
  const css = ['katalog'], js = ['katalog-filtr'];

  const strIphony = {
    file: 'iphony.html', title: 'iPhony | Ohryzek', css, js, crumbs: [['iPhony']], nav: 'iphony.html', body: 'str-katalog',
    desc: 'Nové iPhony v obchodě Ohryzek. Vyberte řadu, úložiště, barvu a cenu.',
    html: katalog({
      kat: 'iphony', polozky: iphony, telefony, jed: 'telefon',
      hlava: () => hlavaKat({ trida: 'plocha', h1: 'Nové iPhony', text: 'Všechny mají <span class="nezlom">USB-C</span> a MagSafe, takže nabíječka i magnetická peněženka vám vydrží déle než jeden telefon.', foto: fotka('iphone-17', 'levandulova') }),
      dlazdice: `<div class="dl-text"><h2>${nb('Čtyři telefony v jedné tabulce')}</h2><p>${nb('Displej, čip, foťák, výdrž i váha vedle sebe. U karty zaškrtněte Porovnat.')}</p><a class="tl tl-lim" href="porovnani.html">Otevřít porovnání</a></div><img src="${obr(fotka('iphone-air', 'modra'), 800)}" width="645" height="800" alt="" loading="lazy">`,
      prazdno: ['Regál je prázdný', 'Nové telefony tu teď nemáme.'],
    }),
  };
  const strZanovni = {
    file: 'zanovni.html', title: 'Zánovní iPhony | Ohryzek', css, js, crumbs: [['Zánovní']], nav: 'zanovni.html', body: 'str-katalog',
    desc: 'Zánovní iPhony v obchodě Ohryzek. Filtrujte podle řady, úložiště, barvy a ceny.',
    html: katalog({
      kat: 'zanovni', polozky: zanovni, telefony, jed: 'telefon',
      hlava: () => hlavaKat({ trida: 'plocha-sv', h1: 'Zánovní iPhony', text: '„Jako nový“ nemá stopy, které byste při běžném držení viděli. „Běžné stopy“ mají vlasové škrábance a nižší cenu, fungují stejně. Fotky ukazují model a barvu, ne konkrétní kus.', foto: zanovni[0]?.foto }),
      dlazdice: `<div class="dl-text"><h2>${sVykup(`Výkup spustíme znovu ${cfg.vykup.odSlovy}`, nb('Starý iPhone od vás vykoupíme'))}</h2><p>${sVykup(nb('Rekonstruujeme kamennou prodejnu. Orientační cenu svého telefonu si můžete spočítat předem.'), nb('Kolik za něj dáme, zjistíte podle modelu, úložiště a stavu.'))}</p><a class="tl tl-lim" href="vykup.html">Spočítat výkup</a></div><img src="${obr(fotka('iphone-16', 'ultramarinova'), 800)}" width="656" height="800" alt="" loading="lazy">`,
      prazdno: ['Zánovní telefony došly', 'Až nějaké doplníme, najdete je tady. Mezitím se podívejte na <a href="iphony.html">nové iPhony</a>.'],
    }),
  };
  const strPrisl = {
    file: 'prislusenstvi.html', title: 'Příslušenství k iPhonu | Ohryzek', css, js, crumbs: [['Příslušenství']], nav: 'prislusenstvi.html', body: 'str-katalog',
    desc: 'Kryty, ochranná skla, nabíječky, kabely, powerbanky a AirTagy. Vyberte svůj iPhone a uvidíte jen to, co na něj sedí.',
    html: katalog({
      kat: 'prislusenstvi', polozky: prisl, telefony, jed: 'produkt',
      hlava: ({ modely }) => hlavaKat({
        trida: 'plocha-sv hlava-prisl', h1: 'Příslušenství', text: 'Kryty, skla, nabíječky a pár drobností, které se neztratí. Řekněte nám, jaký máte telefon, a zbytek schováme.', foto: fotka('apple-silikonovy-kryt-magsafe-17', '7775630'),
        pod: modely.length ? `<div class="pole mam-telefon" hidden><label for="kat-sedi">Mám telefon</label><select class="vyber" id="kat-sedi" autocomplete="off"><option value="">Ukázat všechno</option>${modely.map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('')}</select></div>` : '',
      }),
      dlazdice: `<div class="dl-text"><h2>Od ${mc('limit', cfg.dopravaZdarmaOd)} vozíme zdarma</h2><p>${m('telefony', nb('Kryt a sklo k telefonu tedy jedou s ním a za dopravu neplatíte nic navíc.'))}${m('netelefony', nb('Počítá se celý košík. Kolik stojí doprava u menšího nákupu, najdete v přehledu.'))}</p><a class="tl tl-lim" href="doprava-a-platba.html">Doprava a&nbsp;platba</a></div>`,
      prazdno: ['Regál je prázdný', 'Příslušenství tu teď nemáme.'],
    }),
  };

  const bezJs = '<noscript><style>.hl-form{display:none}</style><p class="obal kat-noscript">Tahle stránka potřebuje JavaScript. Bez něj si můžete projít <a href="iphony.html">iPhony</a>, <a href="zanovni.html">zánovní telefony</a> a <a href="prislusenstvi.html">příslušenství</a>.</p></noscript>';
  const strHledani = {
    file: 'hledani.html', title: 'Hledání | Ohryzek', css, js, crumbs: [['Hledání']], nav: 'hledani.html', body: 'str-katalog',
    desc: 'Hledání v iPhonech, zánovních telefonech a příslušenství.',
    html: `<div class="kat-hlava plocha hl-hlava"><div class="obal"><h1>Hledání</h1><form class="hl-form" id="hl-form" role="search"><label class="vh" for="hl-q">Co hledáte</label><input id="hl-q" type="search" autocomplete="off" enterkeyhint="search" maxlength="80" placeholder="třeba kryt 17 Pro"><button class="tl tl-lim" type="submit">Hledat</button></form></div></div>
<div class="obal hl-vysledky"><p class="kat-pocet" id="hl-pocet" role="status" tabindex="-1"></p><div class="hl-druhy" id="hl-druhy" role="group" aria-label="Druh zboží" hidden></div><div id="hl-obsah"></div></div>${bezJs}`,
  };
  const strOblibene = {
    file: 'oblibene.html', title: 'Oblíbené | Ohryzek', css, js, crumbs: [['Oblíbené']], nav: 'oblibene.html', body: 'str-katalog',
    desc: 'Telefony a příslušenství, které jste si uložili srdíčkem.',
    html: `<div class="obal ob"><div class="sekce-hl"><div><h1 id="ob-h" tabindex="-1">Oblíbené</h1><p class="ob-uvod" id="ob-uvod" role="status"></p></div><button type="button" class="tl tl-obrys" id="ob-porovnat" hidden>Porovnat telefony</button></div><div id="ob-obsah"></div></div>${bezJs}`,
  };
  const skup = [['Nové', iphony], ['Zánovní', zanovni]].filter(s => s[1].length);
  const strPorovnani = {
    file: 'porovnani.html', title: 'Porovnání iPhonů | Ohryzek', css, js, crumbs: [['iPhony', 'iphony.html'], ['Porovnání']], nav: 'porovnani.html', body: 'str-katalog',
    desc: 'Až čtyři iPhony vedle sebe: cena, displej, čip, fotoaparát, výdrž, rozměry a hmotnost.',
    html: `<div class="obal po"><div class="po-hl"><div><h1 id="po-h" tabindex="-1">Porovnání telefonů</h1><p id="po-uvod" role="status">${nb('Vedle sebe se vejdou až čtyři.')}</p></div>
<form class="po-pridat" id="po-pridat" hidden><label for="po-vyber">Přidat telefon</label><div><select class="vyber" id="po-vyber" autocomplete="off"><option value="">Vyberte model</option>${skup.map(([t, s]) => `<optgroup label="${t}">${s.map(p => sZbozim(p.slug, `<option value="${p.slug}">${esc(p.nazev)}</option>`)).join('')}</optgroup>`).join('')}</select><button type="submit" class="tl">Přidat</button></div></form></div>
<div class="po-volby" id="po-volby" hidden><label class="volba"><input type="checkbox" id="po-rozdily" checked><span>Zvýraznit rozdíly</span></label><label class="volba"><input type="checkbox" id="po-stejne"><span>Skrýt, co mají stejné</span></label><button type="button" class="po-vymazat" id="po-vymazat">Začít znovu</button></div>
<div id="po-obsah"></div></div>${bezJs}`,
  };
  return [strIphony, strZanovni, strPrisl, strHledani, strOblibene, strPorovnani];
};
