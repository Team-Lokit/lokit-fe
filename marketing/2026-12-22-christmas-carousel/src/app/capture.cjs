// 크리스마스 커플지도 캐러셀용 앱 화면을 찍는다 (360x640pt, 3배 = 1080x1920).
// 앱 코드는 바꾸지 않고 /map/me(지도 데이터)와 /map/location(주소) 응답만 바꿔 끼운다
// (2026-12-22-year-recap/src/app/capture.cjs, capture_upload.cjs와 같은 방법).
//
//   1) develop 브랜치의 apps/web 에서: NEXT_PUBLIC_ENABLE_MOCK=true pnpm next dev -p 3111
//   2) python3 gps_photo.py photos/04-gwanghwamun.jpg 37.572 126.9769 "2026:12:24 20:30:00" upload/gwanghwamun.jpg
//   3) node capture.cjs map <view>        → shots/map-<view>.png   (view: christmas.json의 views)
//      node capture.cjs tap <view> x,y    → shots/tap-<view>.png   (지도를 x,y(pt)에서 누른 뒤 화면)
//      node capture.cjs upload            → shots/upload.png       (사진을 고른 뒤 "위치 정보를 자동으로 불러왔어요" 화면)
const fs = require('fs');
const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../../../node_modules/@playwright/test'));

const CFG = require('./christmas.json'); // { views: { name: { latitude, longitude, zoom, stops? } }, stops: [동 단위], sgg: [구 단위], sd: [시·도 단위] }
const OUT = path.join(__dirname, 'shots');
const W = Number(process.env.W || 360); // 화면 폭(pt). W=390 이면 iPhone 폭 (사진 화면의 칩이 한 줄로 들어간다)
const UPLOAD = { photo: 'upload/gwanghwamun.jpg', address: { address: '서울특별시 종로구 사직동', placeName: '광화문광장', regionName: '종로구' } };

const cluster = (s) => ({
  clusterId: s.id || `emd_${s.emd}`, // id를 주면 sgg_(구)·sd_(시·도) 묶음 (줌아웃 지도)
  regionName: s.name,
  count: s.count || 1, // 묶음(구·시도) 안의 사진 수
  thumbnailUrl: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'photos', s.photo)).toString('base64'),
  latitude: s.lat,
  longitude: s.lng,
});

// 지도에서 누른 동의 사진(/photos 상세)을 위해 앱이 부르는 다른 응답은 mock 서버에 맡긴다.
async function open(browser, view, stops, extra = {}) {
  const ctx = await browser.newContext({
    viewport: { width: W, height: Math.round(W * 16 / 9) }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    permissions: ['geolocation'], geolocation: { latitude: view.latitude, longitude: view.longitude },
  });
  await ctx.addCookies([
    { name: 'dev-accessToken', value: 'mock-token', domain: 'localhost', path: '/' },
    { name: 'dev-coupleStatus', value: 'COUPLED', domain: 'localhost', path: '/' },
  ]);
  const d = 0.13;
  const me = {
    boundingBox: { west: view.longitude - d, south: view.latitude - d, east: view.longitude + d, north: view.latitude + d },
    totalHistoryCount: extra.count ?? view.count ?? CFG.stops.length, // 묶음 단위로 그려도 기록 수는 사진 수
    albums: [{ id: 100, title: '전체사진', photoCount: extra.count ?? view.count ?? CFG.stops.length, thumbnailUrls: [] }],
    clusters: stops.map(cluster),
    photos: [],
  };
  // 동네를 누르면 앱은 /map/clusters/<id>/photos 로 그 동네 사진을 받고 /photos/<id> 상세 화면으로 간다.
  // mock 서버에는 이 응답이 없으므로 stops의 사진으로 만들어 끼운다 (사진 id = 9000 + stops 순서).
  const details = {};
  const clusterPhotos = {};
  const avatar = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'avatar.jpg')).toString('base64'); // 사진 올린 사람 프로필
  CFG.stops.forEach((s, i) => {
    const id = 9000 + i;
    const url = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'photos', s.photo)).toString('base64');
    const address = `서울특별시 ${s.gu} ${s.name}`;
    details[id] = { id, url, takenAt: '2026.12.24', albumName: '크리스마스', uploaderName: '유나', uploaderProfileImageUrl: avatar, address, description: s.memo || '', latitude: s.lat, longitude: s.lng, isEditable: true };
    clusterPhotos[`emd_${s.emd}`] = [{ id, url, latitude: s.lat, longitude: s.lng, takenAt: '2026-12-24T19:00:00', address }];
  });
  // 4장: 만두 사진(9002)에 애인이 단 댓글. 사진 올린 사람은 '유나', 댓글 단 사람은 '준호' (예시 이름).
  // 프로필은 회현동 사진(두 손이 장식을 하나씩 든)을 반씩 나눈 커플 프사: avatar.jpg(유나, 왼쪽) · avatar2.jpg(준호, 오른쪽)
  const avatar2 = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'avatar2.jpg')).toString('base64');
  const comments = { 9002: [
    { id: 1, userId: 2, userName: '준호', userProfileImageUrl: avatar2, content: '마지막 만두 양보해 준 거 평생 기억할게', commentedAt: '2026-12-24T22:10:00', emoticons: [], isEdited: false, isEditable: false },
    { id: 2, userId: 1, userName: '유나', userProfileImageUrl: avatar, content: '그럼 내년에도 여기 데려와 🥟', commentedAt: '2026-12-24T22:14:00', emoticons: [], isEdited: false, isEditable: true },
  ] };
  await ctx.addInitScript(({ view, me, address, details, clusterPhotos, comments }) => {
    sessionStorage.setItem('lokit:mapView:default', JSON.stringify(view));
    const real = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : String(input.url ?? input); // Request·URL 객체도 받는다
      const json = (data) => Promise.resolve(new Response(JSON.stringify({ data }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      if (/\/map\/me(\?|$)/.test(url)) return json(me);
      if (address && /\/map\/location/.test(url)) return json(address);
      const c = url.match(/\/map\/clusters\/([^/?]+)\/photos/);
      if (c && clusterPhotos[decodeURIComponent(c[1])]) return json(clusterPhotos[decodeURIComponent(c[1])]);
      const cm = url.match(/\/photos\/(\d+)\/comments(\?|$)/);
      if (cm && comments[cm[1]]) return json({ comments: comments[cm[1]] });
      const p = url.match(/\/photos\/(\d+)(\?|$)/);
      if (p && details[p[1]]) return json(details[p[1]]);
      return real(input, init);
    };
  }, { view: { latitude: view.latitude, longitude: view.longitude, zoom: view.zoom }, me, address: extra.address || null, details, clusterPhotos, comments });
  const page = await ctx.newPage();
  await page.goto('http://localhost:3111/');
  await page.waitForSelector('.mapboxgl-canvas', { timeout: 90000 });
  // 개발용 오버레이(Next.js·TanStack Query 개발도구)와, 실제 폰 화면에는 보이지 않는 Mapbox 출처 버튼(ⓘ)을 숨긴다
  await page.addStyleTag({ content: 'nextjs-portal, .tsqd-parent-container, .tsqd-open-btn-container, .mapboxgl-ctrl-attrib { display: none !important; }' });
  await page.waitForTimeout(8000);
  return { ctx, page };
}

(async () => {
  const [mode, viewName, at] = process.argv.slice(2);
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let out;
  if (mode === 'upload') {
    const view = CFG.views.center;
    const { page } = await open(browser, view, [], { count: 0, address: UPLOAD.address });
    if (process.env.DEBUG) { page.on('framenavigated', (f) => f === page.mainFrame() && console.log('nav', f.url())); page.on('console', (m) => /error|warn/i.test(m.type()) && console.log('console', m.text().slice(0, 200))); }
    const chooser = page.waitForEvent('filechooser', { timeout: 10000 });
    await page.click('[aria-label="사진 추가"]');
    await (await chooser).setFiles(path.join(__dirname, UPLOAD.photo));
    await page.waitForURL(/\/photo\/add\/note/);
    await page.waitForTimeout(5000);
    await page.addStyleTag({ content: 'nextjs-portal, .tsqd-open-btn-container { display: none !important; }' });
    out = path.join(OUT, 'upload.png');
    await page.screenshot({ path: out });
  } else {
    const view = CFG.views[viewName];
    if (!view) throw new Error('view: ' + Object.keys(CFG.views).join(', '));
    const { page } = await open(browser, view, CFG[view.stops || 'stops']); // view.stops: 'sgg'·'sd' 면 구·시도 단위 묶음
    if (mode === 'tap') {
      const [x, y] = at.split(',').map(Number);
      page.on('console', (m) => console.log('console', m.text().slice(0, 160)));
      page.on('request', (r) => /clusters|photos/.test(r.url()) && console.log('req', r.url().slice(0, 120)));
      await page.mouse.click(x, y);
      await page.waitForURL(/\/photo\/\d+/, { timeout: 15000 }).catch(() => console.log('사진 화면으로 넘어가지 않음'));
      await page.waitForTimeout(4000);
      await page.addStyleTag({ content: 'nextjs-portal, .tsqd-open-btn-container { display: none !important; }' });
      out = path.join(OUT, `tap-${viewName}.png`);
      if (process.env.COMMENTS) {
        await page.goto(page.url().replace(/\/photo\/(\d+)/, '/photo/$1/comments'));
        await page.waitForTimeout(5000);
        await page.addStyleTag({ content: 'nextjs-portal, .tsqd-open-btn-container { display: none !important; }' });
        out = path.join(OUT, `comments-${viewName}.png`);
      }
    } else {
      out = path.join(OUT, `map-${viewName}.png`);
    }
    await page.screenshot({ path: out });
    console.log('url', page.url());
  }
  console.log(out);
  await browser.close();
})();
