// Projde hlavní stránky nasazeného e-shopu (byethost vyžaduje skutečný prohlížeč kvůli ochraně proti botům)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1360, height: 900 } });
  const base = process.env.SITE; let bad = 0;
  if (process.env.DIAG) { await p.goto(base + '/diag.php?k=' + process.env.DIAG, { waitUntil: 'networkidle', timeout: 60000 }); await p.waitForTimeout(2500);
    if (/aes\.js|slowAES/.test(await p.content())) { await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(2000); }
    console.log('===== DIAG\n' + await p.innerText('body')); }
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  for (const path of ['/', '/?kat=prislusenstvi', '/product.php?p=iphone-17-pro', '/product.php?p=apple-silikonovy-kryt-magsafe-17', '/cart.php', '/info.php', '/admin/login.php']) {
    try {
      let r = await p.goto(base + path, { waitUntil: 'networkidle', timeout: 60000 });
      await p.waitForTimeout(2000);
      if (/aes\.js|slowAES/.test(await p.content())) { r = await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(2000); }
      const status = r && r.status();
      const html = await p.content(); if (!(await p.title())) console.log('HTML (' + html.length + '):', html.slice(0, 800));
      const broken = await p.$$eval('img', a => a.filter(i => i.complete && i.naturalWidth === 0).map(i => i.src));
      const text = (await p.innerText('body')).replace(/\s+/g, ' ');
      const fatal = /Fatal error|Warning:|Obchod je dočasně nedostupný|došlo k chybě/.test(text);
      if (status >= 500 || fatal || broken.length) bad++;
      console.log(`\n===== ${path} | HTTP ${status} | ${await p.title()} | obrázků ${(await p.$$('img')).length}, nenačtených ${broken.length}${fatal ? ' | CHYBA NA STRÁNCE' : ''}`);
      console.log(text.slice(0, process.env.LONG ? 1500 : 300));
      if (broken.length) { const u = broken[0]; const rr = await p.request.get(u); console.log('Obrázek', u, '-> HTTP', rr.status(), (await rr.text()).slice(0, 200)); }
      await p.screenshot({ path: `iphone-${path.replace(/\W+/g, '_')}.png`, fullPage: path === '/' });
    } catch (e) { bad++; console.log(`\n===== ${path} ERROR ${e.message}`); }
  }
  console.log('\nJS chyby:', errs);
  await b.close();
  process.exit(bad ? 1 : 0);
})();
