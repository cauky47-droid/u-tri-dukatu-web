// Stáhne Heureka feed ze živého webu přes prohlížeč (projde anti-bot ochranou byethostu) a uloží ho do souboru.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (let i = 0; i < 3; i++) {
    await p.goto(process.env.SITE + '/info.php', { waitUntil: 'networkidle', timeout: 60000 });
    if (/slowAES/.test(await p.content())) await p.reload({ waitUntil: 'networkidle' });
    const xml = await p.evaluate(() => fetch('heureka.php', { cache: 'no-store' }).then(r => r.ok ? r.text() : ''));
    if (/^<\?xml[\s\S]*<SHOP>[\s\S]*<SHOPITEM>[\s\S]*<\/SHOP>\s*$/.test(xml)) {
      fs.mkdirSync(require('path').dirname(process.argv[2]), { recursive: true });
      fs.writeFileSync(process.argv[2], xml);
      console.log('Feed uložen, položek:', (xml.match(/<SHOPITEM>/g) || []).length);
      await b.close(); return;
    }
    await p.waitForTimeout(10000);
  }
  console.log('Feed se nepodařilo stáhnout'); await b.close(); process.exit(1);
})();
