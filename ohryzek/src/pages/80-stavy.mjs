// Stránky, které vydává brana.php: nabídka je skrytá a stránka neexistuje.
import { ikona } from '../lib/html.mjs';
const N = '&nbsp;';
export default ({ cfg }) => {
  const s = (file, title, desc, html) => ({ file, title: `${title} | ${cfg.znacka.nazev}`, desc, html, css: ['stavy'], body: 's-stav' });
  return [
    s('nabidka.html', 'Nabídku připravujeme', 'Telefony a příslušenství zatím chystáme.', `<section class="stav-str plocha"><div class="obal"><h1>Nabídku právě chystáme</h1><p>Telefony a${N}příslušenství tu zatím nejsou. Mezitím si můžete vybrat, co by vám sedělo, nebo si zjistit, za kolik byste prodali starý iPhone.</p>
<ul><li><a href="clanek-ktery-iphone-vybrat.html">Který iPhone vybrat${ikona('sipka')}</a></li><li><a href="poradna.html">Celá poradna${ikona('sipka')}</a></li><li><a href="vykup.html">Kalkulačka výkupu${ikona('sipka')}</a></li><li><a href="doprava-a-platba.html">Doprava a${N}platba${ikona('sipka')}</a></li></ul></div></section>`),
    s('neprodavame.html', 'Tohle zboží teď nemáme', 'Produkt momentálně není v nabídce.', `<section class="stav-str plocha"><div class="obal"><h1>Tohle teď neprodáváme</h1><p>Produkt jsme stáhli z${N}nabídky. Podívejte se, co máme místo něj.</p><ul><li><a href="iphony.html">Nové iPhony${ikona('sipka')}</a></li><li><a href="zanovni.html">Zánovní telefony${ikona('sipka')}</a></li><li><a href="prislusenstvi.html">Příslušenství${ikona('sipka')}</a></li></ul></div></section>`),
    s('nenalezeno.html', 'Stránka tu není', 'Tahle adresa nikam nevede.', `<section class="stav-str plocha"><div class="obal"><h1>Tahle stránka tu není</h1><p>Odkaz je starý, nebo se do adresy vloudil překlep.</p><ul><li><a href="index.html">Na úvodní stránku${ikona('sipka')}</a></li><li><a href="caste-dotazy.html">Časté dotazy${ikona('sipka')}</a></li><li><a href="kontakt.html">Kontakt${ikona('sipka')}</a></li></ul></div></section>`),
  ];
};
