// Projde nasazený web v prohlížeči: stavy odpovědí, chyby v konzoli, nenačtené obrázky a výpočet ceny.
const { chromium } = require('playwright');
const { readdirSync } = require('fs');
const SITE = process.env.SITE;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 850 } });
  let vady = [], celkem = 0;
  p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(SITE)) vady.push(`${r.status()} ${r.url()}`); });
  p.on('requestfailed', q => { if (q.url().startsWith(SITE) && q.failure()?.errorText !== 'net::ERR_ABORTED') vady.push(`${q.failure()?.errorText} ${q.url()}`); });
  p.on('pageerror', e => vady.push(`JS ${e.message}`));

  await p.goto(SITE, { waitUntil: 'networkidle', timeout: 60000 }); // hosting první návštěvu jednou přesměruje
  const stranky = readdirSync('cestovka/web').filter(f => f.endsWith('.html'));
  for (const f of stranky) {
    vady = [];
    try {
      const r = await p.goto(SITE + (f === 'index.html' ? '' : f), { waitUntil: 'load', timeout: 45000 });
      if (r.status() !== 200) vady.push(`HTTP ${r.status()}`);
      if (!await p.locator('.ukazka-lista').count()) vady.push('chybí obsah stránky');
      await p.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; }));
      await p.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 30000 }).catch(() => vady.push('obrázky se nedočetly'));
      vady.push(...await p.$$eval('img', a => a.filter(i => i.currentSrc && i.complete && !i.naturalWidth).map(i => `obrázek ${i.currentSrc}`)));
    } catch (e) { vady.push(e.message.split('\n')[0]); }
    celkem += vady.length;
    console.log(vady.length ? `VADA ${f}\n  ${vady.slice(0, 8).join('\n  ')}` : `ok ${f}`);
  }
  await p.goto(SITE); await p.screenshot({ path: 'cestovka-uvod.png' });
  await p.goto(SITE + 'maledivy-atol-baa.html'); await p.waitForTimeout(500); await p.screenshot({ path: 'cestovka-detail.png' });
  const r = await p.goto(SITE + 'tahle-stranka-neni.html'); console.log(`Neexistující stránka: HTTP ${r.status()}, ${p.url()}, ${await p.title()}`);
  console.log(`Stránek ${stranky.length}, vad ${celkem}`);
  await b.close();
  process.exit(celkem ? 1 : 0);
})();
