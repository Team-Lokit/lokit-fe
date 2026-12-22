// 업로드 장면: 지도에서 '+'(사진 추가)를 누르고 GPS가 든 사진을 고르면 나오는 기록 작성 화면을 찍는다.
// 앱이 "사진의 위치 정보를 자동으로 불러왔어요."를 띄우는 실제 화면이다. 주소 조회(/map/location)만 사진 위치의 동으로 바꿔 끼운다
// (mock 서버는 늘 여의도동을 돌려주기 때문).
//
//   python3 gps_photo.py photos/s1-namsan-blossom.jpg 37.54217 126.98375 "2026:04:05 14:20:00" upload/namsan.jpg
//   node capture_upload.cjs   → shots_ui/upload-plus.png (누르기 전 지도), shots_ui/upload-note.png
const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../../../node_modules/@playwright/test'));

const PHOTO = path.join(__dirname, 'upload', 'namsan.jpg');
const ADDRESS = { address: '서울특별시 용산구 용산2가동', placeName: '남산공원', regionName: '용산구' };
const VIEW = { latitude: 37.556, longitude: 126.99, zoom: 12 };
const OUT = path.join(__dirname, 'shots_ui');

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({
    viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    permissions: ['geolocation'], geolocation: { latitude: VIEW.latitude, longitude: VIEW.longitude },
  });
  await ctx.addCookies([
    { name: 'dev-accessToken', value: 'mock-token', domain: 'localhost', path: '/' },
    { name: 'dev-coupleStatus', value: 'COUPLED', domain: 'localhost', path: '/' },
  ]);
  await ctx.addInitScript(({ view, address }) => {
    sessionStorage.setItem('lokit:mapView:default', JSON.stringify(view));
    const real = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (/\/map\/location/.test(url)) {
        return Promise.resolve(new Response(JSON.stringify({ data: address }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }
      // 첫 업로드 전이라 지도는 비어 있다
      if (/\/map\/me(\?|$)/.test(url)) {
        const d = 0.13;
        const me = { boundingBox: { west: view.longitude - d, south: view.latitude - d, east: view.longitude + d, north: view.latitude + d },
          totalHistoryCount: 0, albums: [{ id: 100, title: '전체사진', photoCount: 0, thumbnailUrls: [] }], clusters: [], photos: [] };
        return Promise.resolve(new Response(JSON.stringify({ data: me }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }
      return real(input, init);
    };
  }, { view: VIEW, address: ADDRESS });
  const page = await ctx.newPage();
  await page.goto('http://localhost:3111/');
  await page.waitForSelector('.mapboxgl-canvas', { timeout: 90000 });
  await page.addStyleTag({ content: 'nextjs-portal, .tsqd-parent-container { display: none !important; }' });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: path.join(OUT, 'upload-plus.png') });
  const chooser = page.waitForEvent('filechooser', { timeout: 10000 });
  await page.click('[aria-label="사진 추가"]');
  await (await chooser).setFiles(PHOTO);
  await page.waitForURL(/\/photo\/add\/note/);
  await page.waitForTimeout(5000);
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.screenshot({ path: path.join(OUT, 'upload-note.png') });
  console.log(path.join(OUT, 'upload-note.png'));
  await browser.close();
})();
