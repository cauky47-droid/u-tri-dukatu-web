// Úvodní stránka (plakát) a výprodej.
import { readdirSync, readFileSync } from 'node:fs';
import { esc, kc, pc, sZbozim, sKategorii, sVykup, m, mc, mVycet, priplatek, popisZpusobu, odKdy, obr, cena, karta, ikona, tx } from '../lib/html.mjs';
import { sediVarianty } from './30-produkt.mjs';

/* ---------- pomocné ---------- */
const nb = '\u00a0';
const nej = p => p.varianty.reduce((a, b) => (b.cena < a.cena ? b : a));
const viceCen = p => new Set(p.varianty.map(v => v.cena)).size > 1;
const sCena = (p, v = nej(p)) => cena(v, { od: viceCen(p), min: true });
const cz = n => String(n).replace('.', ',');
const rozsah = a => { const x = Math.min(...a), y = Math.max(...a); return x === y ? `o${nb}${x}${nb}%` : `o${nb}${x} až${nb}${y}${nb}%`; };
const zbozi = n => (n === 1 ? 'položka' : n > 1 && n < 5 ? 'položky' : 'položek');

/** Druh zboží pro seskupení; pořadí určuje pořadí na stránce. */
const DRUHY = [['iphony', 'iPhony'], ['zanovni', 'Zánovní telefony'], ['kryty', 'Kryty'], ['skla', 'Skla na displej'], ['nabijeni', 'Nabíjení'], ['ostatni', 'Drobnosti']];
const druh = p => p.kat !== 'prislusenstvi' ? p.kat
  : /kryt/.test(p.slug) ? 'kryty' : /sklo|ceramic/.test(p.slug) ? 'skla'
  : /nabijecka|powerstation|adapter|kabel|baterie|powerbanka/.test(p.slug) ? 'nabijeni' : 'ostatni';

/* Výšky z technických specifikací Apple (mm). Fotky jsou dvojice zad a displeje: kus = [začátek, konec] výřezu v šířce fotky. */
const RADA = {
  'iphone-18-pro-max': { mm: 163.4, uh: '6,9' }, 'iphone-18-pro': { mm: 150, uh: '6,3' },
  'iphone-17-pro-max': { mm: 163.4, uh: '6,9', kus: [0, .598] }, 'iphone-17-pro': { mm: 150, uh: '6,3', kus: [0, .584] },
  'iphone-air': { mm: 156.2, uh: '6,5', kus: [0, .584] }, 'iphone-17': { mm: 149.6, uh: '6,3', kus: [0, .584] },
  'iphone-16': { mm: 147.6, uh: '6,1', kus: [.41, 1] },
};

/** Poměr stran fotky přímo ze souboru (WebP s průhledností, hlavička VP8X). */
const pomer = img => { try { const b = readFileSync(new URL(`../img/${img}-800.webp`, import.meta.url)); return b.toString('latin1', 12, 16) === 'VP8X' ? (b.readUIntLE(24, 3) + 1) / (b.readUIntLE(27, 3) + 1) : .82; } catch { return .82; } };

/* ---------- plakát: telefon ohryzaný z obou stran jako ve značce ---------- */
function kousnuti(cx, cy, R, r, od, po, n) {
  const c = [[cx, cy, R]];
  for (let i = 0; i < n; i++) { const u = (od + (po - od) * i / (n - 1)) * Math.PI / 180; c.push([cx + (R - 26) * Math.cos(u), cy + (R - 26) * Math.sin(u), r - (i % 2) * 5]); }
  return c;
}
const kruhy = (c, o = 0) => c.map(([x, y, r]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r + o}"/>`).join('');
const ohryzek = (() => {
  const c = [...kousnuti(-88, 450, 222, 56, -66, 62, 7), ...kousnuti(770, 400, 226, 58, 120, 246, 7)];
  return `<svg class="ohryzek" viewBox="0 -120 676 920" aria-hidden="true">
<defs><mask id="ohr-m" maskUnits="userSpaceOnUse" x="0" y="0" width="676" height="800"><rect width="676" height="800" fill="#fff"/><g fill="#000">${kruhy(c)}</g></mask>
<clipPath id="ohr-o"><rect x="6" y="4" width="664" height="800" rx="74"/></clipPath></defs>
<path class="ohr-stopka" d="M338 14C330-44 356-88 408-104"/>
<g mask="url(#ohr-m)"><image href="${obr('iphone-18-pro-modra', 800)}" width="676" height="800" clip-path="url(#ohr-o)"/><g class="ohr-duzina" clip-path="url(#ohr-o)">${kruhy(c, 13)}</g></g></svg>`;
})();

/* ---------- články z poradny (vlastní je jiný soubor) ---------- */
async function clanky(ctx) {
  const zde = new URL('.', import.meta.url);
  for (const f of readdirSync(zde).filter(f => f.endsWith('.mjs') && !import.meta.url.endsWith('/' + f))) {
    try {
      const s = (await (await import(new URL(f, zde))).default(ctx)).filter(x => x.file.startsWith('clanek-'));
      if (s.length) return s.map(x => ({ url: x.file, t: x.title.split(/\s+[|·–-]\s+(?=Ohryzek|Poradna)/)[0], d: x.desc }));
    } catch { /* rozepsaná cizí stránka nesmí shodit úvod; chybu ohlásí build */ }
  }
  return [];
}

export default async ({ produkty, cfg }) => {
  const podle = s => produkty.find(p => p.slug === s);
  const iphony = produkty.filter(p => p.kat === 'iphony'), zan = produkty.filter(p => p.kat === 'zanovni'), pris = produkty.filter(p => p.kat === 'prislusenstvi');
  const { akce, doprava, platba, dopravaZdarmaOd, vraceniDnu, znacka } = cfg;
  const pr = podle('iphone-18-pro'), prMax = podle('iphone-18-pro-max'), air = podle('iphone-air');
  const levny = a => a.reduce((x, y) => (nej(y).cena < nej(x).cena ? y : x));
  const nejNovy = levny(iphony), nejVse = levny([...iphony, ...zan]);
  const cenaZnak = v => `<span class="v-akci">${pc(v.id, 'akce', v.akce)}</span><span class="bez-akce">${pc(v.id, 'cena', v.cena)}</span>`;
  const slevy = a => rozsah(a.map(p => p.sleva));

  /* 1. plakát */
  const plakat = `<section class="plakat plocha" aria-labelledby="hlavni">
<div class="plakat-ohr">${ohryzek}</div>
<div class="obal plakat-in">
<h1 id="hlavni"><span class="v-akci">Ukousli <br>jsme <br>z${nb}cen</span><span class="bez-akce">iPhony <br>posíláme <br>celé</span></h1>
<div class="plakat-text">
<p class="v-akci"><strong>Povánoční výprodej ${esc(akce.termin.replace(/ /g, nb))}</strong> Zlevnili jsme <data data-r="*|o">nové iPhony ${slevy(iphony)}, ${zan.length ? `zánovní ${slevy(zan)} a${nb}` : ''}příslušenství ${slevy(pris)}</data>.</p>
<p class="bez-akce">${sKategorii('iphony', `Nové od ${pc('@iphony', 'cena', nej(nejNovy).cena)}. `)}${zan.length ? sKategorii('zanovni', `Zánovní od ${pc('@zanovni', 'cena', nej(levny(zan)).cena)}. `) : ''}${sKategorii('prislusenstvi', `Kryty, skla a${nb}nabíječky, které na ně opravdu sedí.`)}</p>
<p class="plakat-tl"><a class="tl tl-lim v-akci" href="vyprodej.html">Co je ve výprodeji</a><a class="tl tl-lim bez-akce" href="iphony.html">Vybrat iPhone</a><a class="tl tl-obrys v-akci" href="iphony.html">Všechny iPhony</a><a class="tl tl-obrys bez-akce" href="prislusenstvi.html">Příslušenství</a></p>
<p class="plakat-pozn">Kousnutý je jen ten na plakátu.</p>
</div>
${sZbozim(pr.slug, `<a class="cenovka" href="${pr.url}"><span class="cenovka-n">${esc(pr.nazev)}</span><span class="v-akci"><b>${pc(pr.slug, 'akce', nej(pr).akce)}</b><span>běžně ${pc(pr.slug, 'puvodni', nej(pr).cena)}</span></span><span class="bez-akce"><b>${pc(pr.slug, 'cena', nej(pr).cena)}</b><span>${esc(nej(pr).o1)}</span></span></a>`)}
</div></section>`;

  /* 2. řada telefonů ve skutečném poměru výšek */
  const mm = iphony.map(p => RADA[p.slug]?.mm).filter(Boolean), maxMm = Math.max(...mm);
  const rada = `<section class="rada plocha-sv" aria-labelledby="rada-h"><div class="obal">
<div class="sekce-hl"><h2 id="rada-h">Nové iPhony podle výšky</h2><a class="odkaz" href="porovnani.html">Porovnat parametry ${ikona('sipka')}</a></div>
<p class="rada-pozn">Na obrázku jsou ve skutečném poměru, od ${cz(maxMm)} do ${cz(Math.min(...mm))}${nb}mm.</p></div>
<div class="rada-okno"><ul class="rada-in">${[...iphony].sort((a, b) => (RADA[b.slug]?.mm || 0) - (RADA[a.slug]?.mm || 0)).map(p => {
    const r = RADA[p.slug] || { mm: 150 }, [a, b] = r.kus || [0, .574];
    return sZbozim(p.slug, `<li><a href="${p.url}"><span class="rada-foto"><span class="kus" style="--v:${(r.mm / maxMm * 100).toFixed(1)}%;--p:${((b - a) * pomer(p.foto)).toFixed(3)}"><img src="${obr(p.foto, 800)}" width="660" height="800" alt="" loading="lazy" decoding="async" class="${a ? 'zprava' : ''}"></span></span><strong>${esc(p.nazev)}</strong></a>
${r.uh ? `<p>${r.uh}″, ${cz(r.mm)}${nb}mm</p>` : ''}${sCena(p)}</li>`);
  }).join('')}</ul></div></section>`;

  /* 3. podle potřeby */
  // nejlevnější telefon se změnou cen mění, server vybere správnou dlaždici z připravených
  const cenova = p => `<a class="po po-cenova" href="${p.url}"><div><h3>Chci utratit co nejmíň</h3><p>${esc(p.nazev)}. Levnější telefon tu nemáme.</p><p class="po-cena">${sCena(p)}</p></div><img src="${obr(p.foto, 800)}" width="656" height="800" alt="" loading="lazy"></a>`;
  const potreba = `<section class="sekce obal potreba" aria-labelledby="potreba-h">
<div class="sekce-hl"><h2 id="potreba-h">Řekněte, co od něj chcete</h2></div>
<div class="potreba-in">
${sZbozim(pr.slug, `<a class="po po-foto plocha" href="${pr.url}"><div><h3>Hlavně fotím</h3><p>${esc(pr.nazev)}. Hlavní fotoaparát má clonu nastavitelnou od ƒ/1,48 do ƒ/4, takže rozmazané pozadí si řídíte sami.</p><p class="po-cena">${sCena(pr)}</p></div><img src="${obr('iphone-18-pro-cerna', 800)}" width="676" height="800" alt="" loading="lazy"></a>`)}
${sZbozim(prMax.slug, `<a class="po po-vydrz" href="${prMax.url}"><div><h3>Nechci pořád nabíjet</h3><p>${esc(prMax.nazev)}. Apple mu u${nb}verze s${nb}nanoSIM udává až 43${nb}hodin videa. Zaplatíte za to i${nb}váhou, má 249${nb}g.</p><p class="po-cena">${sCena(prMax)}</p></div><img src="${obr('iphone-18-pro-max-stribrna', 800)}" width="661" height="800" alt="" loading="lazy"></a>`)}
<!--n:${nejVse.slug}-->${cenova(nejVse)}<!--/n-->
${sZbozim(air.slug, `<a class="po po-kapsa" href="${air.url}"><div><h3>Musí zmizet v${nb}kapse</h3><p>${esc(air.nazev)}. Tenký 5,64${nb}mm a${nb}váží 165${nb}g. Do výšky ale malý není, měří 156${nb}mm.</p><p class="po-cena">${sCena(air)}</p></div><span class="kapsa" aria-hidden="true"><img src="${obr('iphone-air-modra', 800)}" width="645" height="800" alt="" loading="lazy"><i></i></span></a>`)}
</div>${[...iphony, ...zan].filter(p => p !== nejVse).map(p => `<template data-n="${p.slug}">${cenova(p)}</template>`).join('')}</section>`;

  /* 4. příslušenství podle modelu */
  const proModel = p => /model/i.test(p.l1 || '');
  const radky = new Map(DRUHY.map(([k]) => [k, []]));
  // telefony, na které sedí tytéž varianty, sdílejí jeden řádek (sklo pro 17 Pro i 18 Pro)
  for (const p of pris) {
    const skupiny = new Map();
    for (const t of iphony) { const v = sediVarianty(p, t), k = v.map(x => x.id).join(); if (v.length) skupiny.set(k, { v, t: [...(skupiny.get(k)?.t || []), t] }); }
    for (const { v, t } of skupiny.values()) radky.get(druh(p)).push({ p, v, t: t.map(x => x.slug), pro: proModel(p) && t.length > 1 ? t.map(x => x.nazev.replace('iPhone ', '')).join(' i\u00a0') : '' });
  }
  const pocetPro = t => [...radky.values()].flat().filter(r => r.t.includes(t.slug)).length;
  const vychozi = iphony.reduce((a, b) => (pocetPro(b) > pocetPro(a) ? b : a));
  const polozka = ({ p, v, t, pro }) => {
    const m = v.reduce((a, b) => (b.cena < a.cena ? b : a));
    const tl = v.length === 1 ? `<button class="tl tl-obrys" type="button" data-do-kosiku="${esc(v[0].id)}">Do košíku<span class="vh">: ${esc(p.nazev)}</span></button>`
      : `<a class="tl tl-obrys" href="${p.url}">Vybrat<span class="vh">: ${esc(p.nazev)}</span></a>`;
    const vse = v.length === p.varianty.length, kde = vse ? p.slug : v.map(x => x.id).join();
    return sZbozim(p.slug, `<li data-sedi="${t.join(' ')}"${t.includes(vychozi.slug) ? '' : ' hidden'}><img src="${obr(m.img)}" width="72" height="72" alt="" loading="lazy"><div><a href="${p.url}">${esc(p.nazev).replace(/(\d) (?=\d{3}|mAh|ks)/g, `$1${nb}`)}${pro ? ` pro ${pro}` : ''}</a>${cena(m, { od: new Set(v.map(x => x.cena)).size > 1, min: true, kde })}</div>${tl}</li>`);
  };
  const prisl = `<section class="sekce obal prisl" aria-labelledby="prisl-h">
<div class="sekce-hl"><h2 id="prisl-h">Co pasuje na váš iPhone</h2><a class="odkaz" href="prislusenstvi.html">Celé příslušenství ${ikona('sipka')}</a></div>
<div class="prisl-in"><div class="prisl-volba plocha"><fieldset><legend>Vyberte model</legend>${iphony.map(t => sZbozim(t.slug, `<label><input type="radio" name="model" value="${t.slug}" data-foto="${esc(t.foto)}" data-nazev="${esc(t.nazev)}"${t === vychozi ? ' checked' : ''}><span>${esc(t.nazev)}</span></label>`)).join('')}</fieldset><img id="prisl-foto" src="${obr(vychozi.foto, 800)}" width="660" height="800" alt="" loading="lazy"></div>
<div class="prisl-seznam"><p class="prisl-stav" id="prisl-stav" role="status"><strong>${esc(vychozi.nazev)}</strong>: ${pocetPro(vychozi)} ${zbozi(pocetPro(vychozi))}</p>
<p class="prisl-bez" id="prisl-bez"${radky.get('kryty').some(r => r.t.includes(vychozi.slug)) ? ' hidden' : ''}>Kryt přímo na tento model zatím nemáme. Z${nb}jiného iPhonu nesedne, proto ho sem nedáváme.</p>
<div class="prisl-skup">${DRUHY.filter(([k]) => radky.get(k).length).map(([k, n]) => `<section data-skupina="${k}"${radky.get(k).some(r => r.t.includes(vychozi.slug)) ? '' : ' hidden'}><h3>${n}</h3><ul>${radky.get(k).map(polozka).join('')}</ul></section>`).join('')}</div>
<p class="prisl-vse"><a class="tl tl-obrys" id="prisl-vse" href="prislusenstvi.html#sedi=${vychozi.slug}">Všechno pro ${tx(vychozi.nazev)}</a></p></div></div></section>`;

  /* 5. zánovní */
  const zanovni = !zan.length ? '' : sKategorii('zanovni', `<section class="sekce obal zan" aria-labelledby="zan-h"><div class="zan-text"><h2 id="zan-h">Zánovní, tedy po někom</h2>
<p>Telefony, které už někdo měl. Prohlédli jsme je, vymazali a${nb}popsali i${nb}s${nb}oděrkami. Stav si vyberete sami a${nb}podle něj je i${nb}cena.</p>
<a class="tl tl-obrys" href="zanovni.html">Všechny zánovní</a></div><div class="mrizka zan-karty">${[...zan].sort((a, b) => nej(a).cena - nej(b).cena).slice(0, 3).map(p => karta(p)).join('')}</div></section>`);

  /* 6. výkup */
  const vykup = `<section class="vykup-pas plocha" aria-labelledby="vyk-h"><div class="obal"><div class="vykup-text"><h2 id="vyk-h">${sVykup(`Výkup spustíme znovu ${cfg.vykup.odSlovy}`, 'Starý iPhone nemusí do šuplíku')}</h2>
<p>${sVykup('Rekonstruujeme kamennou prodejnu a do té doby telefony nevykupujeme. ', '')}Odpovíte na pět otázek a${nb}uvidíte orientační výkupní cenu i${nb}to, co ji srazilo. Prasklé sklo přiznejte rovnou, stejně na něj přijdeme.</p>
<a class="tl tl-obrys" href="vykup.html">Spočítat výkupní cenu</a></div><img src="${obr('iphone-16-ruzova', 800)}" width="657" height="800" alt="" loading="lazy"></div></section>`;

  /* 7. praktické věci */
  const prakt = `<section class="sekce obal prakt" aria-labelledby="prakt-h"><h2 id="prakt-h">Doprava, platba, vrácení</h2>
<div class="prakt-in"><div class="tab"><table><caption class="vh">Způsoby dopravy a jejich cena</caption><thead><tr><th scope="col">Jak to dostanete</th><th scope="col">Cena</th></tr></thead><tbody>${doprava.map(d => m(d.id, `<tr><th scope="row">${esc(d.nazev)}<span>${popisZpusobu(d)}</span></th><td>${mc(d.id, d.cena)}</td></tr>`)).join('')}</tbody></table>
<p class="prakt-zdarma">Od ${mc('limit', dopravaZdarmaOd)} neplatíte dopravu žádnou. <a href="doprava-a-platba.html">Podrobnosti k${nb}dopravě a${nb}platbě</a></p></div>
<dl><div><dt>Čím zaplatíte</dt><dd><span class="prvni-velke">${mVycet(platba.map(p => [p.id, tx(p.veta) + priplatek(p, c => ` (${c})`) + odKdy(p)]), ', ')}.</span></dd></div>
<div><dt>Když si to rozmyslíte</dt><dd>Na vrácení máte ${vraceniDnu}${nb}dní. <a href="vraceni.html">Jak vrátit zboží</a></dd></div>
<div><dt>Když se to rozbije</dt><dd>Na nové zboží máte dva roky, na zánovní 12${nb}měsíců. Reklamaci vyřídíme do 30${nb}dnů. <a href="reklamace.html">Jak reklamovat</a></dd></div>
<div><dt>Prodejna</dt><dd>${cfg.ukazka ? `${esc(znacka.mesto)}, ${esc(znacka.ulice)}` : esc(znacka.prodejna)}. ${sVykup(`Rekonstruujeme, otevřeme ${cfg.vykup.odSlovy}.`, `Otevřeno ${esc(znacka.hodiny).replace(/–/g, '–\u2060').replace(/ (?=\d)/g, nb)}.`)} <a href="kontakt.html">Kontakt</a></dd></div></dl></div></section>`;

  /* 8. poradna */
  const cl = (await clanky({ produkty, cfg })).slice(0, 4);
  const poradna = `<section class="sekce obal por" aria-labelledby="por-h"><div><h2 id="por-h">Než utratíte třicet tisíc</h2><p>Pár článků, které vám můžou část z${nb}nich ušetřit.</p><a class="odkaz" href="poradna.html">Celá poradna ${ikona('sipka')}</a></div>
${cl.length ? `<ul>${cl.map(c => `<li><a href="${c.url}">${esc(c.t)}</a><p>${tx(c.d)}</p></li>`).join('')}</ul>` : ''}</section>`;

  /* ---------- výprodej ---------- */
  // skla a drobnosti mají po pár kusech, na široké obrazovce stojí vedle sebe
  const poradi = [...DRUHY].sort((a, b) => (a[0] === 'skla') - (b[0] === 'skla') || 0).sort((a, b) => (a[0] === 'ostatni') - (b[0] === 'ostatni')).map(([k, n]) => [k, n, produkty.filter(p => druh(p) === k && p.sleva > 0)]).filter(x => x[2].length);
  const vse = poradi.flatMap(x => x[2]);
  const usetri = p => Math.max(...p.varianty.map(v => v.cena - v.akce));
  // ze skupiny o sedmi kusech dostane nejvyšší sleva v korunách dvojitou kartu, čtyři sloupce pak vyjdou beze zbytku
  const kartyVyp = (k, a) => {
    const hl = a.length % 4 === 3 ? a.reduce((x, y) => (usetri(y) > usetri(x) ? y : x)) : null;
    return (hl ? [hl, ...a.filter(p => p !== hl)] : a).map(p => { const v = nej(p); return `<li${p === hl ? ' class="vyp-velka"' : ''} data-vyp="${p.slug}" data-druh="${k}" data-sleva="${p.sleva}" data-koruny="${usetri(p)}" data-cena="${v.akce}">${karta(p)}<p class="usetri">Ušetříte ${pc(p.slug, 'uspora', usetri(p))}</p></li>`; }).join('');
  };
  const vyprodej = `<section class="vyp-hl plocha"><div class="obal"><div><h1><span class="v-akci">Povánoční výprodej</span><span class="bez-akce">Výprodej teď neběží</span></h1>
<p class="v-akci">Platí ${esc(akce.termin.replace(/ /g, nb))} Zlevněné zboží je níže po druzích, seřadit ho můžete i podle ceny nebo slevy.</p>
<p class="bez-akce">Všechno teď prodáváme za běžné ceny.${cfg.slevovyKod ? ` Na příslušenství platí v${nb}košíku kód ${cfg.slevovyKod.kod}, ubere ${cfg.slevovyKod.pct}${nb}%.` : ''}</p></div>
<dl class="vyp-slevy v-akci">${[['iPhony', iphony], ['Zánovní', zan], ['Příslušenství', pris]].filter(x => x[1].length).map(([n, a]) => { const s = a.map(p => p.sleva), x = Math.min(...s), y = Math.max(...s); return `<div class="vyp-kat"><dt>${n}</dt><dd><data data-r="${a[0].kat}|-">${x === y ? `−${x}` : `−${x} až −${y}`}</data>${nb}%</dd></div>`; }).join('')}</dl></div></section>
<div class="v-akci obal vyp" id="vyp">
<div class="vyp-ovl" id="vyp-ovl" hidden><div class="vyp-filtr" role="group" aria-label="Druh zboží"><button type="button" data-druh="" aria-pressed="true">Vše <span>${vse.length}</span></button>${poradi.map(([k, n, a]) => `<button type="button" data-druh="${k}" aria-pressed="false">${n} <span>${a.length}</span></button>`).join('')}</div>
<label for="vyp-raz">Seřadit <select class="vyber" id="vyp-raz"><option value="">podle druhu</option><option value="sleva">od největší slevy v${nb}%</option><option value="koruny">kde ušetříte nejvíc korun</option><option value="levne">od nejlevnějšího</option><option value="drahe">od nejdražšího</option></select></label></div>
<p class="vh" role="status" id="vyp-stav"></p>
<div id="vyp-skupiny">${poradi.map(([k, n, a]) => `<section class="vyp-sk" data-druh="${k}" aria-labelledby="vyp-${k}"><h2 id="vyp-${k}">${n}</h2><ul class="mrizka">${kartyVyp(k, a)}</ul></section>`).join('')}</div>
<section class="vyp-vse" id="vyp-vse" aria-labelledby="vyp-vse-h" hidden><h2 class="vh" id="vyp-vse-h">Zlevněné zboží</h2><ul class="mrizka"></ul></section>
<section class="vyp-jak plocha-sv" aria-labelledby="jak-h"><h2 id="jak-h">Z${nb}jaké ceny slevu počítáme</h2><div><p>Přeškrtnutá běžná cena je nejnižší cena, za kterou se zboží prodávalo v${nb}posledních 30${nb}dnech před výprodejem. Procenta počítáme z${nb}ní a${nb}výsledek zaokrouhlujeme dolů. U${nb}zboží s${nb}více variantami vidíte cenu té nejlevnější.</p>
${cfg.ukazka ? `<p>Ohryzek je ukázkový obchod, takže se tu nic neprodávalo ani za 30${nb}dní, ani nikdy. Běžné ceny jsou orientační a${nb}jejich historie je smyšlená.</p>` : ''}</div></section>
</div>
<div class="bez-akce obal vyp-konec"><h2>Kam dál</h2><ul>
${sKategorii('iphony', `<li><a href="iphony.html">Nové iPhony</a><p>Od ${pc('@iphony', 'cena', nej(nejNovy).cena)}.</p></li>`)}
${sKategorii('zanovni', `<li><a href="zanovni.html">Zánovní telefony</a><p>${zan.length ? `Od ${pc('@zanovni', 'cena', nej(levny(zan)).cena)}. ` : ''}Levnější cesta k${nb}iPhonu, která platí celý rok.</p></li>`)}
<li><a href="vykup.html">Výkup starého iPhonu</a><p>${sVykup(`Spustíme ho znovu ${cfg.vykup.odSlovy}. Orientační cenu si spočítáte už teď.`, `Zjistěte, kolik bychom dali za telefon, co vám leží v${nb}šuplíku.`)}</p></li>
${sKategorii('prislusenstvi', `<li><a href="prislusenstvi.html">Příslušenství</a><p>Kryty, skla a${nb}nabíječky od ${pc('@prislusenstvi', 'cena', nej(levny(pris)).cena)}.</p></li>`)}</ul></div>`;

  return [
    { file: 'index.html', title: 'Ohryzek | iPhony a příslušenství', desc: `Nové a zánovní iPhony, kryty, skla a nabíječky, které na ně sedí. Vrácení do ${vraceniDnu} dnů.${cfg.ukazka ? ' Ukázkový obchod.' : ''}`,
      html: plakat + rada + potreba + prisl + zanovni + vykup + prakt + poradna, css: ['uvod'], js: ['uvod'], body: 'uvod' },
    { file: 'vyprodej.html', title: 'Výprodej | Ohryzek', desc: 'Zlevněné iPhony, zánovní telefony a příslušenství na jednom místě. Podle druhu, slevy nebo ceny.',
      html: vyprodej, css: ['uvod'], js: ['uvod'], nav: 'vyprodej.html', body: 'vyprodej' },
  ];
};
