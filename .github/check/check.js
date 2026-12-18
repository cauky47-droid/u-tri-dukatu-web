const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1360, height: 900 } });
  const base = process.env.SITE; let bad = [];
  p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); }); p.on('requestfailed', q => bad.push('FAIL ' + q.url()));
  for (const path of ['/', '/obchod', '/aukce/1', '/obchod/historicke-mince', '/admin/']) {
    bad = [];
    try {
      const r = await p.goto(base + path, { waitUntil: 'networkidle', timeout: 45000 });
      await p.waitForTimeout(2500);
      console.log(`\n===== ${path} | HTTP ${r && r.status()} | ${p.url()} | ${await p.title()}`);
      const broken = await p.$$eval('img', a => a.filter(i => i.complete && i.naturalWidth === 0).map(i => i.src)); console.log('Obrázků: ' + (await p.$$('img')).length + ', nenačtených: ' + broken.length, broken.slice(0, 5));
      const css = await p.evaluate(() => getComputedStyle(document.body).fontFamily); console.log('CSS font: ' + css + ' | chyby: ' + JSON.stringify(bad.slice(0, 5)));
      console.log((await p.innerText('body')).slice(0, 600));
      await p.screenshot({ path: `shot${path.replace(/\W/g, '_')}.png` });
    } catch (e) { console.log(`\n===== ${path} ERROR ${e.message}`); }
  }
  await b.close();
})();
