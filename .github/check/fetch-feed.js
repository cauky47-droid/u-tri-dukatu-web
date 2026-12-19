// Stáhne Heureka feed ze živého webu přes prohlížeč (projde anti-bot ochranou byethostu) a uloží ho do souboru.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (let i = 0; i < 3; i++) {
    await p.goto(process.env.SITE + '/info.php', { waitUntil: 'networkidle', timeout: 60000 });
    if (/slowAES/.test(await p.content())) await p.reload({ waitUntil: 'networkidle' });
    let xml = await p.evaluate(() => fetch('heureka.php', { cache: 'no-store' }).then(r => r.ok ? r.text() : ''));
    if (/^<\?xml[\s\S]*<SHOP>[\s\S]*<SHOPITEM>[\s\S]*<\/SHOP>\s*$/.test(xml)) {
      // fotky z byethostu robot Heureky nestáhne (anti-bot) – použijí se kopie z GitHubu
      const raw = 'https://raw.githubusercontent.com/' + process.env.GITHUB_REPOSITORY + '/' + (process.env.FEED_BRANCH || process.env.GITHUB_REF_NAME) + '/iphone-shop/assets/img/products/';
      if (process.env.GITHUB_REPOSITORY) xml = xml.replace(/(<IMGURL(?:_ALTERNATIVE)?>)[^<]*\/assets\/img\/products\//g, '$1' + raw);
      fs.mkdirSync(require('path').dirname(process.argv[2]), { recursive: true });
      fs.writeFileSync(process.argv[2], xml);
      console.log('Feed uložen, položek:', (xml.match(/<SHOPITEM>/g) || []).length);
      await b.close(); return;
    }
    await p.waitForTimeout(10000);
  }
  console.log('Feed se nepodařilo stáhnout'); await b.close(); process.exit(1);
})();
