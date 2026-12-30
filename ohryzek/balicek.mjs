// node balicek.mjs <složka>  → připraví web/ pro hosting, který existující soubory vydává mimo .htaccess (VEDOS).
// Stránky a katalog přesune do zamčené složky ukazka/, takže je vydá jen brana.php s cenami a skrytým zbožím podle správy.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const web = fileURLToPath(new URL('./web/', import.meta.url)), cil = process.argv[2] && resolve(process.argv[2]);
if (!cil || resolve(web).startsWith(cil)) { console.error('Použití: node balicek.mjs <prázdná cílová složka>'); process.exit(1); }
mkdirSync(cil, { recursive: true });
if (readdirSync(cil).length) { console.error(`Složka ${cil} není prázdná.`); process.exit(1); }
cpSync(web, cil, { recursive: true });
mkdirSync(join(cil, 'ukazka'));
const stranky = readdirSync(cil).filter(f => f.endsWith('.html'));
for (const f of stranky) renameSync(join(cil, f), join(cil, 'ukazka', f));
renameSync(join(cil, 'assets/js/katalog.js'), join(cil, 'ukazka/katalog.js'));
for (const d of ['ukazka', 'ostre']) cpSync(join(cil, 'data/.htaccess'), join(cil, d, '.htaccess'));   // zámek hlídá i soubory, které hosting vydává mimo mod_rewrite
rmSync(join(cil, 'robots.txt'));   // skládá ho brána podle toho, jestli web běží naostro
// CDN drží CSS a JS až 30 dní, změněný soubor proto musí mít novou adresu: base.css?v=otisk
const verze = f => createHash('md5').update(readFileSync(join(cil, f))).digest('hex').slice(0, 8), znam = new Map();
const oznac = s => s.replace(/((?:href|src)=")(assets\/(?:css|js)\/(?!katalog\.js)[\w.-]+\.(?:css|js))(?=")/g, (_, pred, f) => { if (!znam.has(f)) znam.set(f, verze(f)); return `${pred}${f}?v=${znam.get(f)}`; });
for (const f of [...['ukazka', 'ostre'].flatMap(d => readdirSync(join(cil, d)).filter(x => x.endsWith('.html')).map(x => `${d}/${x}`)), 'sprava.php']) writeFileSync(join(cil, f), oznac(readFileSync(join(cil, f), 'utf8')));
console.log(`Balíček: ${stranky.length} stránek v ukazka/, cíl ${cil}`);
