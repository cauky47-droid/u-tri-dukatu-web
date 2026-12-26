import { esc, kc, sirka, prazdno } from '../lib/html.mjs';
import { mesice } from '../data/katalog.mjs';
import { radekTerminu } from './uvod.mjs';
const slovne = ['nedoporučujeme', 'jde to', 'nejlepší'], zkr = i => i === 5 ? 'čvn' : i === 6 ? 'čvc' : mesice[i].slice(0, 3);

export default async ({ cesty }) => {
  const s = [...cesty].sort((a, b) => b.lat - a.lat);
  const akce = cesty.flatMap(c => c.seznamTerminu.filter(t => t.akce).map(t => ({ c, t }))).sort((a, b) => a.t.datum < b.t.datum ? -1 : 1);
  return [
    { file: 'kdy-kam.html', title: 'Kdy kam jet', desc: 'Tabulka osmnácti cest a dvanácti měsíců: kdy je kde nejlépe, kdy to jde a kdy tam nejezdit.', nav: 'kdy-kam.html', css: ['kdy'], js: ['kdy'], crumbs: [['Kdy kam']],
      html: `<div class="obal uzky-uvod"><h1>Kdy kam jet</h1><p>Řádky jdou od severu k jihu. Klepněte na měsíc a cesty, které jsou v něm nejlepší, se posunou nahoru.</p>
<ul class="graf-legenda"><li><i class="s2"></i>nejlepší</li><li><i class="s1"></i>jde to</li><li><i class="s0"></i>nedoporučujeme</li></ul></div>
<div class="obal"><div class="posuvna" tabindex="0" role="region" aria-label="Tabulka měsíců"><table class="matice" id="matice"><thead><tr><th scope="col">Cesta</th>${mesice.map((m, i) => `<th scope="col"><button type="button" data-mesic="${i}" aria-pressed="false" title="Seřadit podle měsíce"><span aria-hidden="true">${zkr(i)}</span><span class="skryte">${m}</span></button></th>`).join('')}<th scope="col" class="m-cena">Od</th></tr></thead>
<tbody>${s.map((c, r) => `<tr data-poradi="${r}" data-sez="${c.sez.join('')}"><th scope="row"><a href="${c.url}">${esc(c.nazev)}</a><small>${esc(c.zeme)}, ${sirka(c.lat)}</small></th>${c.sez.map((x, i) => `<td title="${mesice[i]}: ${slovne[x]}"><i class="s${x}"></i><em class="skryte">${slovne[x]}</em></td>`).join('')}<td class="m-cena">${kc(c.od)}</td></tr>`).join('')}</tbody></table></div>
<div class="kdy-pozn"><div><h2>Období dešťů neznamená, že prší pořád</h2><p>V tropech bývá i v něm dopoledne slunečno a odpoledne přijde krátký liják. Proto rozlišujeme „jde to“ a „nedoporučujeme“. Ve druhém případě bývají zavřené cesty nebo celé tábory.</p></div><div><h2>Vánoce a jarní prázdniny</h2><p>Na Maledivách, v Tanzanii a v Patagonii se na přelom roku rezervuje deset i víc měsíců dopředu. Kdo může jet o dva týdny později, ušetří a bude tam mít klid.</p></div></div></div>` },
    { file: 'posledni-mista.html', title: 'Poslední místa se slevou', desc: 'Zlevněné termíny cest, kde zbývá jen několik míst.', nav: 'posledni-mista.html', css: ['kdy', 'terminy'], js: ['terminy'], crumbs: [['Poslední místa']],
      html: `<div class="obal uzky-uvod"><h1>Poslední místa se slevou</h1><p>Zlevňujeme jen termíny, kde máme letenky a pokoje už koupené. Přeškrtnutá je cena, za kterou se stejný termín prodával od začátku.</p></div>
<div class="obal"><ul class="terminy-seznam" data-terminy>${akce.map(({ c, t }) => radekTerminu(c, t)).join('')}</ul>
<div data-terminy-nic hidden>${prazdno('Teď nic zlevněného nemáme', 'Další termíny přidáváme, jakmile víme, že se některý nenaplní.', '<p><a class="tl" href="cesty.html">Všechny cesty</a></p>')}</div>
<p class="drobne">U odletu do 60 dnů se platí celá cena najednou. Storno poplatky jsou stejné jako u běžných termínů.</p></div>` },
  ];
};
