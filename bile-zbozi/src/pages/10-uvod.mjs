// Úvodní stránka a výprodej spotřebičů.
import { readdirSync } from 'node:fs';
import { esc, kc, pc, sZbozim, sKategorii, m, mc, mVycet, priplatek, popisZpusobu, odKdy, sVykup, obr, cena, karta, ikona, tx } from '../lib/html.mjs';

const nb = '\u00a0';
const nej = p => p.varianty.reduce((a, b) => (b.cena < a.cena ? b : a));
const viceCen = p => new Set(p.varianty.map(v => v.cena)).size > 1;
const sCena = (p, v = nej(p)) => cena(v, { od: viceCen(p), min: true });
const rozsah = a => { const x = Math.min(...a), y = Math.max(...a); return x === y ? `o${nb}${x}${nb}%` : `o${nb}${x} až${nb}${y}${nb}%`; };
const polozek = n => (n === 1 ? 'položka' : n > 1 && n < 5 ? 'položky' : 'položek');
const IK = { pracky: 'pracka', chlazeni: 'chlazeni', mycky: 'mycka', vareni: 'sporak', male: 'mikrovlnka', rozbalene: 'odvoz' };

/* články z poradny (vlastní soubor) */
async function clanky(ctx) {
  const zde = new URL('.', import.meta.url);
  for (const f of readdirSync(zde).filter(f => f.endsWith('.mjs') && !import.meta.url.endsWith('/' + f))) {
    try {
      const s = (await (await import(new URL(f, zde))).default(ctx)).filter(x => x.file.startsWith('clanek-'));
      if (s.length) return s.map(x => ({ url: x.file, t: x.title.split(/\s+[|]\s+/)[0], d: x.desc }));
    } catch { /* rozepsaná cizí stránka nesmí shodit úvod; chybu ohlásí build */ }
  }
  return [];
}

export default async ({ produkty, cfg }) => {
  const podle = s => produkty.find(p => p.slug === s);
  const vKat = k => produkty.filter(p => p.kat === k);
  const velke = t => t[0].toUpperCase() + t.slice(1);
  const { akce, doprava, platba, dopravaZdarmaOd, vraceniDnu, znacka, kategorie } = cfg;
  const levny = a => a.reduce((x, y) => (nej(y).cena < nej(x).cena ? y : x));
  const katy = Object.keys(kategorie).filter(k => k !== 'rozbalene');
  const vsechny = produkty.filter(p => p.kat !== 'rozbalene');

  /* 1. hero */
  const hrdina = podle('pracka-bosch-serie-6-wgg244z5cs-iron-assist-bila') || levny(vKat('pracky'));
  const hero = `<section class="hero plocha" aria-labelledby="hlavni"><div class="obal hero-in">
<div class="hero-text"><p class="hero-nad"><span class="v-akci">${esc(akce.nazev)} · ${esc(akce.termin.replace(/ /g, nb))}</span><span class="bez-akce">Velké i${nb}malé spotřebiče</span></p>
<h1 id="hlavni"><span class="v-akci">Spotřebiče teď<br>o${nb}desítky procent levněji</span><span class="bez-akce">Spotřebiče, co doma<br>vydrží roky</span></h1>
<p class="hero-pod"><span class="v-akci">Pračky, lednice, myčky, sporáky i${nb}mikrovlnky za výprodejové ceny. Dovezeme, zapojíme a${nb}starý odvezeme.</span><span class="bez-akce">Od pračky po mikrovlnku. Dovoz zdarma od ${mc('limit', dopravaZdarmaOd)}, montáž na místě a${nb}odvoz starého kusu.</span></p>
<p class="hero-tl"><a class="tl tl-lim v-akci" href="vyprodej.html">Co je ve výprodeji</a><a class="tl tl-lim bez-akce" href="pracky.html">Vybrat pračku</a><a class="tl tl-obrys" href="odvoz.html">Doprava a${nb}odvoz</a></p>
<ul class="hero-body"><li>${ikona('odvoz')}Dovoz do${nb}3${nb}dnů</li><li>${ikona('stit')}Vrácení do${nb}${vraceniDnu}${nb}dnů</li><li>${ikona('blesk')}Montáž a${nb}odvoz starého</li></ul></div>
<div class="hero-foto">${sZbozim(hrdina.slug, `<a href="${hrdina.url}"><img src="${obr(hrdina.foto, 800)}" width="800" height="800" alt="${esc(hrdina.nazev)}" fetchpriority="high"><span class="cenovka"><span class="cenovka-n">${esc(hrdina.typ)} ${esc(hrdina.znacka)}</span><span class="v-akci"><b>${pc(hrdina.slug, 'akce', nej(hrdina).akce)}</b><small>běžně ${pc(hrdina.slug, 'puvodni', nej(hrdina).cena)}</small></span><span class="bez-akce"><b>${pc(hrdina.slug, 'cena', nej(hrdina).cena)}</b><small>${hrdina.energie ? `energetická třída ${esc(hrdina.energie)}` : 'skladem'}</small></span></span></a>`)}</div>
</div></section>`;

  /* 2. dlaždice kategorií */
  const dlazdy = `<section class="obal sekce kat-dlazdy-s" aria-labelledby="kd-h"><div class="sekce-hl"><h2 id="kd-h">Co hledáte</h2><a class="odkaz" href="rozbalene.html">Rozbalené se slevou ${ikona('sipka')}</a></div>
<ul class="kat-dlazdy">${katy.map(k => { const a = vKat(k); if (!a.length) return ''; const m = levny(a); return sKategorii(k, `<li><a class="kat-dl" href="${kategorie[k].url}"><span class="kat-dl-ik">${ikona(IK[k])}</span><span class="kat-dl-t"><strong>${esc(kategorie[k].nazev)}</strong><small>${a.length}${nb}${polozek(a.length)} · od ${pc('@' + k, 'cena', nej(m).cena)}</small></span><img src="${obr(m.foto)}" width="160" height="160" alt="" loading="lazy"></a></li>`); }).join('')}</ul></section>`;

  /* 3. vybíráme za vás */
  const tipy = ['pracka-bosch-serie-6-wgg244z5cs-iron-assist-bila', 'chladnicka-s-mraznickou-samsung-rb38c600cs9-ef-stribrna', 'mycka-nadobi-bosch-serie-4-sms4evw09e-efficientdry-bila', 'mikrovlnna-trouba-lg-mh6535nbs'].map(podle).filter(Boolean);
  const vybirame = `<section class="obal sekce" aria-labelledby="vyb-h"><div class="sekce-hl"><div><h2 id="vyb-h">Vybíráme za vás</h2><p>Kusy, které bychom koupili i${nb}domů. Dobrý poměr ceny, spotřeby a${nb}výbavy.</p></div></div>
<div class="mrizka">${tipy.map(p => sZbozim(p.slug, karta(p))).join('')}</div></section>`;

  /* 4. rozbalené */
  const roz = vKat('rozbalene');
  const rozbalene = !roz.length ? '' : sKategorii('rozbalene', `<section class="sekce obal zan" aria-labelledby="roz-h"><div class="zan-text"><h2 id="roz-h">Rozbalené a${nb}předváděcí</h2>
<p>Vrácené, přebalené nebo vystavené kusy za nižší cenu. Funkčně v${nb}pořádku, se zárukou a${nb}právem na vrácení jako u${nb}nových. Mizí rychle.</p>
<a class="tl tl-obrys" href="rozbalene.html">Všechny rozbalené</a></div><div class="mrizka zan-karty">${[...roz].sort((a, b) => nej(a).cena - nej(b).cena).slice(0, 3).map(p => karta(p)).join('')}</div></section>`);

  /* 5. servisní pás */
  const servis = `<section class="od-pas plocha" aria-labelledby="sp-h"><div class="obal od-pas-in"><div><h2 id="sp-h">Dovoz, montáž a${nb}odvoz starého</h2>
<p>Velký spotřebič k${nb}vám dovezeme až do${nb}bytu, zapojíme a${nb}vyzkoušíme. Starý kus odvezeme zdarma a${nb}ekologicky zlikvidujeme.</p>
<a class="tl tl-obrys" href="odvoz.html">Jak to funguje</a></div><span class="od-pas-ik" aria-hidden="true">${ikona('odvoz')}</span></div></section>`;

  /* 6. praktické */
  const prakt = `<section class="sekce obal prakt" aria-labelledby="prakt-h"><h2 id="prakt-h">Doprava, platba, vrácení</h2>
<div class="prakt-in"><div class="tab"><table><caption class="vh">Způsoby dopravy a jejich cena</caption><thead><tr><th scope="col">Jak to dostanete</th><th scope="col">Cena</th></tr></thead><tbody>${doprava.map(d => m(d.id, `<tr><th scope="row">${esc(d.nazev)}<span>${popisZpusobu(d)}</span></th><td>${mc(d.id, d.cena)}</td></tr>`)).join('')}</tbody></table>
<p class="prakt-zdarma">Od ${mc('limit', dopravaZdarmaOd)} neplatíte dopravu žádnou. <a href="doprava-a-platba.html">Podrobnosti k${nb}dopravě a${nb}platbě</a></p></div>
<dl><div><dt>Čím zaplatíte</dt><dd><span class="prvni-velke">${mVycet(platba.map(p => [p.id, tx(p.veta) + priplatek(p, c => ` (${c})`) + odKdy(p)]), ', ')}.</span></dd></div>
<div><dt>Když si to rozmyslíte</dt><dd>Na vrácení máte ${vraceniDnu}${nb}dní. <a href="vraceni.html">Jak vrátit zboží</a></dd></div>
<div><dt>Když se to rozbije</dt><dd>Na nové zboží máte dva roky, na rozbalené 12${nb}měsíců. Reklamaci vyřídíme do 30${nb}dnů. <a href="reklamace.html">Jak reklamovat</a></dd></div>
<div><dt>Prodejna</dt><dd>${cfg.ukazka ? `${esc(znacka.mesto)}, ${esc(znacka.ulice)}` : esc(znacka.prodejna)}. Otevřeno ${esc(znacka.hodiny).replace(/–/g, '–\u2060').replace(/ (?=\d)/g, nb)}. <a href="kontakt.html">Kontakt</a></dd></div></dl></div></section>`;

  /* 7. poradna */
  const cl = (await clanky({ produkty, cfg })).slice(0, 4);
  const poradna = `<section class="sekce obal por" aria-labelledby="por-h"><div><h2 id="por-h">Než vybalíte peněženku</h2><p>Pár článků, které vám pomůžou vybrat a${nb}pak se o${nb}spotřebič starat.</p><a class="odkaz" href="poradna.html">Celá poradna ${ikona('sipka')}</a></div>
${cl.length ? `<ul>${cl.map(c => `<li><a href="${c.url}">${esc(c.t)}</a><p>${tx(c.d)}</p></li>`).join('')}</ul>` : ''}</section>`;

  /* ---------- výprodej ---------- */
  const poradi = Object.keys(kategorie).map(k => [k, kategorie[k].nazev, produkty.filter(p => p.kat === k && p.sleva > 0)]).filter(x => x[2].length);
  const vse = poradi.flatMap(x => x[2]);
  const usetri = p => Math.max(...p.varianty.map(v => v.cena - v.akce));
  const kartyVyp = (k, a) => {
    const hl = a.length % 4 === 3 ? a.reduce((x, y) => (usetri(y) > usetri(x) ? y : x)) : null;
    return (hl ? [hl, ...a.filter(p => p !== hl)] : a).map(p => { const v = nej(p); return `<li${p === hl ? ' class="vyp-velka"' : ''} data-vyp="${p.slug}" data-druh="${k}" data-sleva="${p.sleva}" data-koruny="${usetri(p)}" data-cena="${v.akce}">${karta(p)}<p class="usetri">Ušetříte ${pc(p.slug, 'uspora', usetri(p))}</p></li>`; }).join('');
  };
  const vyprodej = `<section class="vyp-hl plocha"><div class="obal"><div><h1><span class="v-akci">${esc(akce.nazev)}</span><span class="bez-akce">Výprodej teď neběží</span></h1>
<p class="v-akci">Platí ${esc(akce.termin.replace(/ /g, nb))} Zlevněné spotřebiče jsou níže po kategoriích, seřadit je můžete i${nb}podle ceny nebo slevy.</p>
<p class="bez-akce">Všechno teď prodáváme za běžné ceny.${cfg.slevovyKod ? ` V${nb}košíku platí kód ${cfg.slevovyKod.kod}, ubere ${cfg.slevovyKod.pct}${nb}%.` : ''}</p></div>
<dl class="vyp-slevy v-akci">${katy.concat('rozbalene').map(k => { const a = produkty.filter(p => p.kat === k && p.sleva > 0); if (!a.length) return ''; const s = a.map(p => p.sleva), x = Math.min(...s), y = Math.max(...s); return `<div class="vyp-kat"><dt>${esc(kategorie[k].nazev)}</dt><dd><data data-r="${k}|-">${x === y ? `−${x}` : `−${x} až −${y}`}</data>${nb}%</dd></div>`; }).join('')}</dl></div></section>
<div class="v-akci obal vyp" id="vyp">
<div class="vyp-ovl" id="vyp-ovl" hidden><div class="vyp-filtr" role="group" aria-label="Kategorie"><button type="button" data-druh="" aria-pressed="true">Vše <span>${vse.length}</span></button>${poradi.map(([k, n, a]) => `<button type="button" data-druh="${k}" aria-pressed="false">${esc(n)} <span>${a.length}</span></button>`).join('')}</div>
<label for="vyp-raz">Seřadit <select class="vyber" id="vyp-raz"><option value="">podle kategorie</option><option value="sleva">od největší slevy v${nb}%</option><option value="koruny">kde ušetříte nejvíc korun</option><option value="levne">od nejlevnějšího</option><option value="drahe">od nejdražšího</option></select></label></div>
<p class="vh" role="status" id="vyp-stav"></p>
<div id="vyp-skupiny">${poradi.map(([k, n, a]) => `<section class="vyp-sk" data-druh="${k}" aria-labelledby="vyp-${k}"><h2 id="vyp-${k}">${esc(n)}</h2><ul class="mrizka">${kartyVyp(k, a)}</ul></section>`).join('')}</div>
<section class="vyp-vse" id="vyp-vse" aria-labelledby="vyp-vse-h" hidden><h2 class="vh" id="vyp-vse-h">Zlevněné zboží</h2><ul class="mrizka"></ul></section>
<section class="vyp-jak plocha-sv" id="jak-h-s" aria-labelledby="jak-h"><h2 id="jak-h">Z${nb}jaké ceny slevu počítáme</h2><div><p>Přeškrtnutá běžná cena je nejnižší cena, za kterou se zboží prodávalo v${nb}posledních 30${nb}dnech před výprodejem. Procenta počítáme z${nb}ní a${nb}výsledek zaokrouhlujeme dolů. U${nb}zboží s${nb}více variantami vidíte cenu té nejlevnější.</p>
${cfg.ukazka ? `<p id="jak-h">${esc(znacka.nazev)} je ukázkový obchod, takže se tu nic neprodávalo ani za 30${nb}dní, ani nikdy. Běžné ceny jsou orientační a${nb}jejich historie je smyšlená.</p>` : ''}</div></section>
</div>
<div class="bez-akce obal vyp-konec"><h2>Kam dál</h2><ul>
${katy.map(k => { const a = vKat(k); if (!a.length) return ''; return sKategorii(k, `<li><a href="${kategorie[k].url}">${esc(kategorie[k].nazev)}</a><p>Od ${pc('@' + k, 'cena', nej(levny(a)).cena)}.</p></li>`); }).join('')}
${sKategorii('rozbalene', `<li><a href="rozbalene.html">Rozbalené a${nb}předváděcí</a><p>Funkční kusy se slevou, se zárukou jako nové.</p></li>`)}</ul></div>`;

  return [
    { file: 'index.html', title: `${znacka.nazev} | spotřebiče pro domácnost`, desc: `Pračky, lednice, myčky, sporáky a mikrovlnky. Montáž na místě, odvoz starého a vrácení do ${vraceniDnu} dnů.${cfg.ukazka ? ' Ukázkový obchod.' : ''}`,
      html: hero + dlazdy + vybirame + rozbalene + servis + prakt + poradna, css: ['uvod'], js: ['uvod'], body: 'uvod' },
    { file: 'vyprodej.html', title: `Výprodej spotřebičů | ${znacka.nazev}`, desc: 'Zlevněné pračky, lednice, myčky, sporáky a mikrovlnky na jednom místě. Podle kategorie, slevy nebo ceny.',
      html: vyprodej, css: ['uvod'], js: ['uvod'], nav: 'vyprodej.html', body: 'vyprodej' },
  ];
};
