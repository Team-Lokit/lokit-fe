// 실제 앱의 지도를 "사진이 한 지역씩 늘어나는" 단계별로 찍는다 (360x640pt, 3배 = 1080x1920). 앱 코드는 바꾸지 않는다.
//
//   1) apps/web 에서: NEXT_PUBLIC_ENABLE_MOCK=true pnpm next dev -p 3111
//   2) node capture.cjs            → shots/00.png ~ 12.png (00은 사진이 없는 상태)
//
// 방법: 페이지가 뜨기 전에 window.fetch 를 감싸서 지도 조회(/map/me) 응답만 우리 데이터로 바꾼다.
// 시·도 경계(/geo/sido.json) 응답에서는 긴 이름만 줄인다 (RENAME).
// 사진은 data URL 로 넣어서 서버에 파일을 두지 않는다. 지도는 WebGL 이 필요해 소프트웨어 렌더링으로 띄운다.
const fs = require('fs');
const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../../../node_modules/@playwright/test'));

const STEPS = require('../steps.json'); // [{ level, code, name, photo, lat, lng }, ...] 1월부터 순서대로
const VIEW = { latitude: 35.66, longitude: 127.75, zoom: 4.94 }; // 사진이 그려지는 범위가 영상(1080x1920)의 470~1360px 에 들어오는 위치
const RENAME = { 전남광주통합특별시: '전남광주' }; // 지도에 찍히는 시·도 이름 줄임 (경계 데이터 응답만 바꾼다)
const DUMP = process.env.DUMP; // DUMP=1 이면 숨긴 화면 요소 목록을 출력
const OUT = path.join(__dirname, 'shots');

const cluster = (s) => ({
  clusterId: `${s.level}_${s.code}`, // sd_ 시·도 / sgg_ 시·군·구
  regionName: s.name,
  count: 1,
  thumbnailUrl: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, '..', 'photos', s.photo)).toString('base64'),
  latitude: s.lat,
  longitude: s.lng,
});

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const only = process.argv[2] ? [Number(process.argv[2])] : [...Array(STEPS.length + 1).keys()];
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const k of only) {
    const clusters = STEPS.slice(0, k).map(cluster);
    const me = {
      boundingBox: { west: 125.0, south: 33.0, east: 130.0, north: 38.7 },
      totalHistoryCount: k,
      albums: [{ id: 100, title: '전체사진', photoCount: k, thumbnailUrls: [] }],
      clusters,
      photos: [],
    };
    const ctx = await browser.newContext({
      viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
      permissions: ['geolocation'], geolocation: { latitude: 37.5665, longitude: 126.978 },
    });
    await ctx.addCookies([
      { name: 'dev-accessToken', value: 'mock-token', domain: 'localhost', path: '/' },
      { name: 'dev-coupleStatus', value: 'COUPLED', domain: 'localhost', path: '/' },
    ]);
    await ctx.addInitScript(({ view, me, rename }) => {
      sessionStorage.setItem('lokit:mapView:default', JSON.stringify(view));
      const real = window.fetch.bind(window);
      window.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (/\/map\/me(\?|$)/.test(url)) {
          return Promise.resolve(new Response(JSON.stringify({ data: me }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
        if (/\/geo\/sido\.json/.test(url)) {
          return real(input, init).then((r) => r.text()).then((t) => {
            for (const [a, b] of Object.entries(rename)) t = t.split(`"${a}"`).join(`"${b}"`);
            return new Response(t, { status: 200, headers: { 'Content-Type': 'application/json' } });
          });
        }
        return real(input, init);
      };
    }, { view: VIEW, me, rename: RENAME });
    const page = await ctx.newPage();
    await page.goto('http://localhost:3111/');
    await page.waitForSelector('.mapboxgl-canvas', { timeout: 60000 });
    await page.addStyleTag({ content: 'nextjs-portal, .tsqd-parent-container { display: none !important; }' });
    await page.waitForTimeout(8000);
    // 지도만 남긴다: 지도 캔버스 밖에 떠 있는 앱 UI(상단 바, 기록 수, 하단 탭·버튼)와 지도 출처 표기를 숨긴다
    const hidden = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => {
      const r = e.getBoundingClientRect(), p = getComputedStyle(e).position;
      return r.width > 0 && (p === 'fixed' || p === 'absolute') && !e.closest('.mapboxgl-canvas-container') && !e.querySelector('canvas, svg image');
    }).map((e) => { e.style.visibility = 'hidden'; return `${e.tagName} y${Math.round(e.getBoundingClientRect().y)} "${e.textContent.slice(0, 16)}"`; }));
    if (DUMP) console.log(hidden.join('\n'));
    const out = path.join(OUT, String(k).padStart(2, '0') + '.png');
    await page.screenshot({ path: out });
    console.log(out);
    await ctx.close();
  }
  await browser.close();
})();
