const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1360, height: 900 } });
  const base = process.env.SITE; let bad = [];
  p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); }); p.on('requestfailed', q => bad.push('FAIL ' + q.url()));
  for (const path of ['/', '/obchod', '/aukce', '/vysledky-trhu', '/obchod/svatovaclavske-dukaty', '/obchod/historicke-mince', '/admin/', '/']) {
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
  const cs = await p.evaluate(async () => { const l = document.querySelector('link[rel=stylesheet]'); if (!l) return 'bez <link>'; const r = await fetch(l.href); const t = await r.text(); return l.href + ' | ' + r.status + ' ' + r.headers.get('content-type') + ' | ' + t.length + ' B | ' + JSON.stringify(t.slice(0, 160)); });
  console.log('CSSFILE ' + cs);
  const files = require('fs').readdirSync('images/p').filter(f => f.endsWith('.webp'));
  const res = await p.evaluate(async fs => { const out = []; for (const f of fs) { try { let st = ''; for (let k = 0; k < 4; k++) { const r = await fetch('/images/p/' + f, { cache: 'no-store' }); const t = r.headers.get('content-type') || ''; if (r.status === 200 && t.startsWith('image')) { st = k ? 'OK po ' + k + ' opak.' : ''; break; } st = r.status + ' ' + t; await new Promise(z => setTimeout(z, 3000)); } if (st) out.push(st + ' ' + f); } catch (e) { out.push('ERR ' + f); } } return out; }, files);
  console.log('FOTKY ' + files.length + ', vadných ' + res.length); res.forEach(x => console.log('VADNA ' + x));
  await b.close();
})();
