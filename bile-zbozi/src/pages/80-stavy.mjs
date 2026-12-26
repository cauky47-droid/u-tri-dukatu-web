// Stránky, které vydává brana.php: nabídka je skrytá a stránka neexistuje.
import { ikona } from '../lib/html.mjs';
const N = '&nbsp;';
export default ({ cfg }) => {
  const s = (file, title, desc, html) => ({ file, title: `${title} | ${cfg.znacka.nazev}`, desc, html, css: ['stavy'], body: 's-stav' });
  return [
    s('nabidka.html', 'Nabídku připravujeme', 'Spotřebiče právě chystáme.', `<section class="stav-str plocha"><div class="obal"><h1>Nabídku právě chystáme</h1><p>Spotřebiče tu zatím nejsou. Mezitím si projděte poradnu, nebo se podívejte, jak dovážíme a${N}zapojujeme.</p>
<ul><li><a href="poradna.html">Poradna${ikona('sipka')}</a></li><li><a href="odvoz.html">Doprava, montáž a${N}odvoz${ikona('sipka')}</a></li><li><a href="doprava-a-platba.html">Doprava a${N}platba${ikona('sipka')}</a></li></ul></div></section>`),
    s('neprodavame.html', 'Tohle zboží teď nemáme', 'Produkt momentálně není v nabídce.', `<section class="stav-str plocha"><div class="obal"><h1>Tohle teď neprodáváme</h1><p>Produkt jsme stáhli z${N}nabídky. Podívejte se, co máme místo něj.</p><ul><li><a href="pracky.html">Pračky a${N}sušičky${ikona('sipka')}</a></li><li><a href="chlazeni.html">Chladničky a${N}mrazáky${ikona('sipka')}</a></li><li><a href="rozbalene.html">Rozbalené a${N}předváděcí${ikona('sipka')}</a></li></ul></div></section>`),
    s('nenalezeno.html', 'Stránka tu není', 'Tahle adresa nikam nevede.', `<section class="stav-str plocha"><div class="obal"><h1>Tahle stránka tu není</h1><p>Odkaz je starý, nebo se do adresy vloudil překlep.</p><ul><li><a href="index.html">Na úvodní stránku${ikona('sipka')}</a></li><li><a href="caste-dotazy.html">Časté dotazy${ikona('sipka')}</a></li><li><a href="kontakt.html">Kontakt${ikona('sipka')}</a></li></ul></div></section>`),
  ];
};
