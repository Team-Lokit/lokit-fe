// 실제 앱 지도에서 하루 동선의 사진이 동(읍·면·동) 모양으로 하나씩 그려지는 단계를 찍는다 (360x640pt, 3배 = 1080x1920). 앱 코드는 바꾸지 않는다.
//
//   1) apps/web 에서: NEXT_PUBLIC_ENABLE_MOCK=true pnpm next dev -p 3111
//   2) node capture_day.cjs <view 이름> [단계]   → shots/<view>_0.png(사진 없음) ~ <view>_N.png
//      view 는 day.json 의 views (같은 데이터를 줌·중심만 바꿔 찍는다)
//
// 계절 커플지도(2026-12-22-year-recap-seasons/src/app/capture.cjs)와 같은 방법: /map/me 응답만 바꿔 끼운다.
// 줌 12~15 에서 앱은 emd_ 클러스터를 그 동 모양으로 잘린 사진으로 그린다.
const fs = require('fs');
const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../../../node_modules/@playwright/test'));

const DAY = require('./day.json'); // { views: { name: {latitude, longitude, zoom} }, stops: [{ emd, name, photo, lat, lng }] }
const OUT = path.join(__dirname, 'shots');

const cluster = (s) => ({
  clusterId: `emd_${s.emd}`,
  regionName: s.name,
  count: 1,
  thumbnailUrl: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'photos', s.photo)).toString('base64'),
  latitude: s.lat,
  longitude: s.lng,
});

(async () => {
  const key = process.argv[2];
  const c = { view: DAY.views[key], stops: DAY.stops };
  if (!c.view) throw new Error('view: ' + Object.keys(DAY.views).join(', '));
  fs.mkdirSync(OUT, { recursive: true });
  const only = process.argv[3] ? [Number(process.argv[3])] : [...Array(c.stops.length + 1).keys()];
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const k of only) {
    const clusters = c.stops.slice(0, k).map(cluster);
    const d = c.view.bbox ?? 0.05; // 앱은 줌을 이 범위로 다시 계산한다 (넓을수록 축소)
    const me = {
      boundingBox: { west: c.view.longitude - d, south: c.view.latitude - d, east: c.view.longitude + d, north: c.view.latitude + d },
      totalHistoryCount: k,
      albums: [{ id: 100, title: '전체사진', photoCount: k, thumbnailUrls: [] }],
      clusters,
      photos: [],
    };
    const ctx = await browser.newContext({
      viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
      permissions: ['geolocation'], geolocation: { latitude: c.view.latitude, longitude: c.view.longitude },
    });
    await ctx.addCookies([
      { name: 'dev-accessToken', value: 'mock-token', domain: 'localhost', path: '/' },
      { name: 'dev-coupleStatus', value: 'COUPLED', domain: 'localhost', path: '/' },
    ]);
    await ctx.addInitScript(({ view, me }) => {
      sessionStorage.setItem('lokit:mapView:default', JSON.stringify(view));
      const real = window.fetch.bind(window);
      window.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (/\/map\/me(\?|$)/.test(url)) {
          return Promise.resolve(new Response(JSON.stringify({ data: me }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
        return real(input, init);
      };
    }, { view: c.view, me });
    const page = await ctx.newPage();
    await page.goto('http://localhost:3111/');
    await page.waitForSelector('.mapboxgl-canvas', { timeout: 90000 });
    await page.addStyleTag({ content: 'nextjs-portal, .tsqd-parent-container { display: none !important; }' });
    await page.waitForTimeout(8000);
    if (!process.env.KEEP_UI) {
      await page.evaluate(() => [...document.querySelectorAll('body *')].forEach((e) => {
        const r = e.getBoundingClientRect(), p = getComputedStyle(e).position;
        if (r.width > 0 && (p === 'fixed' || p === 'absolute') && !e.closest('.mapboxgl-canvas-container') && !e.closest('.mapboxgl-marker') && !e.querySelector('canvas, img, svg image')) e.style.visibility = 'hidden';
      }));
    }
    const out = path.join(OUT, `${key}_${k}.png`);
    await page.screenshot({ path: out });
    console.log(out);
    await ctx.close();
  }
  await browser.close();
})();
