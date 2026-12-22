// 투명 배경 자막 PNG를 찍는다 (녹화 영상 위에 얹을 것).  node overlays.cjs <html> <저장 폴더> <id> [id ...]
const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../../node_modules/@playwright/test'));

(async () => {
  const [html, out, ...ids] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.resolve(html));
  await page.evaluate(() => document.fonts.ready);
  for (const id of ids) await page.locator(`#p${id}`).screenshot({ path: path.join(out, `${id}.png`), omitBackground: true });
  await browser.close();
})();
