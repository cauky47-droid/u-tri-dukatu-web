const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1360, height: 900 } });
  const base = process.env.SITE;
  for (const path of ['/', '/obchod', '/aukce/1', '/admin/']) {
    try {
      const r = await p.goto(base + path, { waitUntil: 'networkidle', timeout: 45000 });
      await p.waitForTimeout(2500);
      console.log(`\n===== ${path} | HTTP ${r && r.status()} | ${p.url()} | ${await p.title()}`);
      console.log((await p.innerText('body')).slice(0, 1500));
      await p.screenshot({ path: `shot${path.replace(/\W/g, '_')}.png` });
    } catch (e) { console.log(`\n===== ${path} ERROR ${e.message}`); }
  }
  await b.close();
})();
