// Otevře /szn/ v prohlížeči (byethost pouští jen prohlížeče s JS) a vypíše stav, chyby a screenshot.
const { chromium } = require('playwright');
(async () => {
  const base = (process.env.SITE || 'http://ads-site.byethost7.com/szn').replace(/\/$/, '');
  const b = await chromium.launch();
  let fail = 0;
  for (const [name, vp] of [['desktop', { width: 1360, height: 900 }], ['mobil', { width: 390, height: 844 }]]) {
    const p = await b.newPage({ viewport: vp });
    const bad = [];
    p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(base)) bad.push(r.status() + ' ' + r.url()); });
    p.on('requestfailed', q => bad.push('FAIL ' + q.url()));
    p.on('pageerror', e => bad.push('JS ' + e.message));
    let r;
    for (let k = 0; k < 3; k++) {
      try { r = await p.goto(base + '/', { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(2500); break; }
      catch (e) { console.log('Pokus ' + (k + 1) + ': ' + e.message); await p.waitForTimeout(5000); }
    }
    // první odpověď bývá JS výzva byethostu, rozhoduje stav po přesměrování
    const html = await p.content();
    const ok = !!r && !/\/404\.html|Stránka nenalezena|Not Found/i.test(await p.title()) && !/aes\.js/.test(html);
    const broken = await p.$$eval('img', a => a.filter(i => i.complete && i.naturalWidth === 0).map(i => i.src));
    console.log(`\n===== ${name} | ${p.url()} | ${await p.title()} | ${ok ? 'OK' : 'CHYBA'}`);
    console.log('Nenačtené obrázky: ' + broken.length, broken.slice(0, 5));
    console.log('Chyby: ' + JSON.stringify(bad.slice(0, 10)));
    console.log((await p.innerText('body').catch(() => '')).slice(0, 400));
    await p.screenshot({ path: `szn-${name}.png`, fullPage: true });
    if (!ok) fail = 1;
    await p.close();
  }
  await b.close();
  process.exit(fail);
})();
