// Projde hlavní stránky nasazeného e-shopu v prohlížeči (byethost má ochranu proti botům).
// Nenačtené obrázky zapíše do broken.txt, aby je deploy mohl nahrát znovu.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1360, height: 900 } });
  const base = process.env.SITE; let bad = 0; const brokenAll = new Set();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const pages = ['/', '/?kat=prislusenstvi', '/product.php?p=iphone-18-pro-max', '/product.php?p=iphone-18-pro', '/product.php?p=iphone-17-pro-max', '/product.php?p=iphone-17-pro', '/product.php?p=iphone-air',
    '/product.php?p=iphone-17', '/product.php?p=iphone-16', '/product.php?p=apple-silikonovy-kryt-magsafe-17', '/cart.php', '/info.php', '/admin/login.php'];
  for (const path of pages) {
    try {
      let r = await p.goto(base + path, { waitUntil: 'networkidle', timeout: 60000 });
      await p.waitForTimeout(1500);
      if (/aes\.js|slowAES/.test(await p.content())) { r = await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(1500); }
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } });
      await p.waitForTimeout(800);
      const status = r && r.status();
      const broken = await p.$$eval('img', a => a.filter(i => i.complete && i.naturalWidth === 0).map(i => i.src));
      broken.forEach(u => brokenAll.add(decodeURIComponent(new URL(u).pathname.replace(/^\/iphone\//, ''))));
      const text = (await p.innerText('body')).replace(/\s+/g, ' ');
      const fatal = !(await p.title()) || /Fatal error|Warning:|Obchod je dočasně nedostupný|došlo k chybě/.test(text);
      if (status >= 500 || fatal) bad++;
      console.log(`===== ${path} | HTTP ${status} | ${await p.title()} | obrázků ${(await p.$$('img')).length}, nenačtených ${broken.length}${fatal ? ' | CHYBA' : ''}`);
      await p.screenshot({ path: `iphone-${path.replace(/\W+/g, '_')}.png`, fullPage: path === '/' });
    } catch (e) { bad++; console.log(`===== ${path} ERROR ${e.message}`); }
  }
  // všechny fotky produktů (i galerie, které se na stránkách načítají líně)
  const imgDir = 'iphone-shop/assets/img/products';
  if (fs.existsSync(imgDir)) {
    try {
      await p.goto(base + '/', { waitUntil: 'networkidle', timeout: 60000 });
      const files = fs.readdirSync(imgDir).filter(f => /\.(jpe?g|png|webp)$/i.test(f));
      const badImg = await p.evaluate(async L => {
        const out = [];
        for (const f of L) {
          const ok = await new Promise(res => { const i = new Image(); i.onload = () => res(i.naturalWidth > 0); i.onerror = () => res(false); i.src = 'assets/img/products/' + f + '?v=' + Date.now(); });
          if (!ok) out.push('assets/img/products/' + f);
        }
        return out;
      }, files);
      badImg.forEach(f => brokenAll.add(f));
      console.log(`Fotky produktů: ${files.length}, poškozených ${badImg.length}`);
    } catch (e) { console.log('Kontrola fotek selhala:', e.message); }
  }
  // chybová stránka = nejspíš poškozený PHP soubor při nahrání: přenahrát všechny PHP soubory
  if (bad && fs.existsSync('iphone-shop')) {
    const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(x => {
      const fp = d + '/' + x.name;
      if (x.isDirectory()) { if (x.name !== 'data') walk(fp); } else if (/\.php$/.test(x.name)) brokenAll.add(fp.replace(/^iphone-shop\//, ''));
    });
    walk('iphone-shop');
  }
  fs.writeFileSync('broken.txt', [...brokenAll].join('\n') + (brokenAll.size ? '\n' : ''));
  console.log('K přenahrání:', [...brokenAll]);
  console.log('JS chyby:', errs);
  await b.close();
  process.exit(bad || (process.env.STRICT && brokenAll.size) ? 1 : 0);
})();
