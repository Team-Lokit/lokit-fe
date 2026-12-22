// 계절 커플지도: 실제 앱(develop 브랜치) 지도에 계절별 사진이 동 모양으로 그려진 상태를 찍는다 (360x640pt, 3배 = 1080x1920).
// 앱 코드는 바꾸지 않고 /map/me 응답만 바꿔 끼운다 (2026-11-28-christmas-market/src/app_course/capture_day.cjs와 같은 방법).
//
//   1) develop 브랜치의 apps/web 에서: NEXT_PUBLIC_ENABLE_MOCK=true pnpm next dev -p 3111
//   2) node capture.cjs [상태 이름 ...]   → shots_ui/<상태>.png (HIDE_UI=1 이면 shots/)  (이름을 안 주면 seasons.json의 states 전부)
//
// 앱 헤더(검은 그라디언트·사진 수)는 보이게 둔다. HIDE_UI=1 이면 지도 밖 UI를 숨긴다.
const fs = require('fs');
const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../../../node_modules/@playwright/test'));

const CFG = require(path.join(__dirname, process.env.CFG || 'seasons.json')); // { view, states: [{ name, count, stops: [{ emd, name, photo, lat, lng }] }] }
const OUT = path.join(__dirname, process.env.HIDE_UI ? 'shots' : 'shots_ui'); // 앱 UI 있는 캡처는 shots_ui/

const cluster = (s) => ({
  clusterId: s.id || `emd_${s.emd}`, // id를 주면 sd_·sgg_ 클러스터 (전국 줌)
  regionName: s.name,
  count: 1,
  thumbnailUrl: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'photos', s.photo)).toString('base64'),
  latitude: s.lat,
  longitude: s.lng,
});

(async () => {
  const names = process.argv.slice(2);
  const states = names.length ? CFG.states.filter((s) => names.includes(s.name)) : CFG.states;
  fs.mkdirSync(OUT, { recursive: true });
  const view = CFG.view;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const st of states) {
    const d = view.bbox ?? 0.05;
    const me = {
      boundingBox: { west: view.longitude - d, south: view.latitude - d, east: view.longitude + d, north: view.latitude + d },
      totalHistoryCount: st.count,
      albums: [{ id: 100, title: '전체사진', photoCount: st.count, thumbnailUrls: [] }],
      clusters: st.stops.map(cluster),
      photos: [],
    };
    const ctx = await browser.newContext({
      viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
      permissions: ['geolocation'], geolocation: { latitude: view.latitude, longitude: view.longitude },
    });
    await ctx.addCookies([
      { name: 'dev-accessToken', value: 'mock-token', domain: 'localhost', path: '/' },
      { name: 'dev-coupleStatus', value: 'COUPLED', domain: 'localhost', path: '/' },
    ]);
    await ctx.addInitScript(({ view, me, labels }) => {
      sessionStorage.setItem('lokit:mapView:default', JSON.stringify(view));
      const real = window.fetch.bind(window);
      window.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (/\/map\/me(\?|$)/.test(url)) {
          return Promise.resolve(new Response(JSON.stringify({ data: me }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
        // CFG.labels: 시·도 경계 파일의 지명을 바꿔 보여준다 (예: { "12": "전남광주" })
        if (labels && /\/geo\/sido\.json/.test(url)) {
          return real(input, init).then((r) => r.json()).then((g) => {
            g.features.forEach((f) => { if (labels[f.properties.code]) f.properties.name = labels[f.properties.code]; });
            return new Response(JSON.stringify(g), { status: 200, headers: { 'Content-Type': 'application/json' } });
          });
        }
        return real(input, init);
      };
    }, { view: { latitude: view.latitude, longitude: view.longitude, zoom: view.zoom }, me, labels: CFG.labels || null });
    const page = await ctx.newPage();
    await page.goto('http://localhost:3111/');
    await page.waitForSelector('.mapboxgl-canvas', { timeout: 90000 });
    await page.addStyleTag({ content: 'nextjs-portal, .tsqd-parent-container { display: none !important; }' });
    await page.waitForTimeout(8000);
    if (process.env.HIDE_UI) {
      await page.evaluate(() => [...document.querySelectorAll('body *')].forEach((e) => {
        const r = e.getBoundingClientRect(), p = getComputedStyle(e).position;
        if (r.width > 0 && (p === 'fixed' || p === 'absolute') && !e.closest('.mapboxgl-canvas-container') && !e.closest('.mapboxgl-marker') && !e.querySelector('canvas, img, svg image')) e.style.visibility = 'hidden';
      }));
    }
    const out = path.join(OUT, `${st.name}.png`);
    await page.screenshot({ path: out });
    console.log(out);
    await ctx.close();
  }
  await browser.close();
})();
