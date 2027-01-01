// Turns the drawings from draw.py into ../room/*.webp
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const list = require('./_build/list.json');
(async () => {
  const b = await chromium.launch(), q = [...list];
  await Promise.all([1, 2, 3].map(async () => {
    const p = await b.newPage();
    while (q.length) {
      const [n, width, height] = q.shift();
      await p.setViewportSize({ width, height });
      await p.goto(`file://${__dirname}/_build/${n}.html`);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(150);
      await p.screenshot({ path: `${__dirname}/_build/${n}.png`, omitBackground: true });
    }
  }));
  await b.close();
  execFileSync('python3', ['-c', `
from PIL import Image
import glob, os
for f in glob.glob('_build/*.png'): Image.open(f).save('../room/' + os.path.basename(f)[:-3] + 'webp', quality=85)`], { cwd: __dirname });
})();
