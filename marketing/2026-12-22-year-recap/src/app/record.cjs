// 앱을 실제로 쓰는 모습을 녹화한다 (develop 앱 mock 모드, 3배 해상도 1080x1920, 스크린샷 연속 촬영).
// 앱 코드는 그대로 두고 지도 데이터(/map/me)와 주소(/map/location)만 '지금까지 올린 사진'에 맞춰 바꿔 끼운다.
//
// 두 가지를 따로 녹화해 video.py가 이어 붙인다.
//  - flowK: 지도(사진 K-1장 상태) → '+' → '갤러리에서 선택' → 위치 자동 → '→' 누름     (처음 FLOWS장만)
//  - map:   한 지도 화면을 켜 둔 채 사진을 1장씩 반영 (앱이 새 데이터를 받아 동네를 서서히 그린다)
//    테스트 브라우저에선 '→' 뒤 지도 화면을 새로 띄우면 다시 그리는 데 오래 걸리고 카메라가 기본 위치로 가서,
//    반영은 이미 떠 있는 지도에서 살짝 끌었다 놓아(새 위치 → 앱이 데이터를 다시 받음) 보여 준다.
//
//   node record.cjs   → rec/<구간>/frames/*.jpg, rec/<구간>/log.json ({ frames: [초], marks: [{ label, t }] })
//   ONLY=flow1 node record.cjs   → 그 구간만 다시 (화면 녹화가 가끔 프레임을 놓친다)
const fs = require('fs');
const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../../../node_modules/@playwright/test'));

const CFG = require('./seasons.json');
const NAT = require('./national.json'); // 전국 줌(시·도 단위) 지도: 서울 + 여행지 5곳
const STEPS = require('./steps.json').states;
const UPLOADS = require('./uploads.json'); // [{ name, stop: { emd, name, photo, lat, lng }, count }] 올리는 순서
const FLOWS = Number(process.env.FLOWS || 2);
const ONLY = process.env.ONLY;
const want = (name) => !ONLY || ONLY.split(',').includes(name);
const REC = path.join(__dirname, 'rec');
const VIEW = { latitude: CFG.view.latitude, longitude: CFG.view.longitude, zoom: CFG.view.zoom };

// 사진 i장을 올린 뒤의 지도 (0 = 빈 지도)
const first = CFG.states.find((s) => s.name === '0-first');
const mapStates = [{ count: 0, stops: [] }, { count: 1, stops: first.stops }, ...STEPS.map((s) => ({ count: s.count, stops: s.stops }))];
const natState = NAT.states[0];
const photos = {};
for (const st of [...mapStates, natState]) for (const s of st.stops) photos[s.photo] ??= 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'photos', s.photo)).toString('base64');

// 지도 위치 격자 (0,0 = 처음 연 자리). k장째 반영 때 GRID[k]로 옮긴다.
const GRID = [];
for (let y = 0; y < 6; y++) for (let i = 0; i < 7; i++) GRID.push([y % 2 ? 6 - i : i, y]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function initScript({ view, mapStates, photos, bbox, n, touches, nat, labels }) {
  sessionStorage.setItem('lokit:mapView:default', JSON.stringify(view));
  window.__n = n;
  const json = (data) => new Response(JSON.stringify({ data }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (/\/map\/location/.test(url)) return Promise.resolve(json(window.__addr));
    if (labels && /\/geo\/sido\.json/.test(url)) {
      return real(input, init).then((r) => r.json()).then((g) => {
        g.features.forEach((f) => { if (labels[f.properties.code]) f.properties.name = labels[f.properties.code]; });
        return new Response(JSON.stringify(g), { status: 200, headers: { 'Content-Type': 'application/json' } });
      });
    }
    if (/\/map\/me(\?|$)/.test(url)) {
      const zoom = Number((url.match(/[?&]zoom=([\d.]+)/) || [])[1] ?? 99);
      // 줌 8 아래(시·도 단위)에선 여행지까지 담긴 전국 지도를 준다
      const st = nat && zoom < 8
        ? { count: nat.count, stops: nat.stops }
        : mapStates[window.__n];
      window.__lastMe = url;
      return Promise.resolve(json({
        boundingBox: { west: view.longitude - bbox, south: view.latitude - bbox, east: view.longitude + bbox, north: view.latitude + bbox },
        totalHistoryCount: st.count,
        albums: [{ id: 100, title: '전체사진', photoCount: st.count, thumbnailUrls: [] }],
        clusters: st.stops.map((s) => ({ clusterId: s.id || `emd_${s.emd}`, regionName: s.name, count: 1, thumbnailUrl: photos[s.photo], latitude: s.lat, longitude: s.lng })),
        photos: [],
      }));
    }
    return real(input, init);
  };
  if (touches) {
    // 앱(WebView) 안에서처럼: '+'를 누르면 '갤러리에서 선택' 시트가 뜨고, 고른 사진은 네이티브가 위치와 함께 넘겨준다.
    // 그 네이티브 쪽만 흉내 낸다 (window.__pick = { uri, fileName, location }).
    const callbacks = {};
    window.__lokitBridge = { register: (id, cb) => { callbacks[id] = cb; } };
    window.ReactNativeWebView = {
      postMessage: (raw) => {
        const msg = JSON.parse(raw);
        if (msg.type !== 'PICK_IMAGE') return;
        const p = window.__pick;
        setTimeout(() => callbacks[msg.requestId]?.({
          type: 'PICK_IMAGE_RESULT', requestId: msg.requestId, status: 'success',
          assets: [{ uri: p.uri, fileName: p.fileName, type: 'image/jpeg', width: 1024, height: 1024, location: p.location, takenAt: p.takenAt }],
        }), 400);
      },
    };
    // 누른 자리에 흰 동그라미 (화면 녹화의 '터치 표시')
    addEventListener('pointerdown', (e) => {
      const d = document.createElement('div');
      d.style.cssText = `position:fixed;left:${e.clientX - 22}px;top:${e.clientY - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 0 3px rgba(255,255,255,.35);z-index:2147483647;pointer-events:none;transition:opacity .45s,transform .45s;`;
      document.documentElement.appendChild(d);
      requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = '0'; d.style.transform = 'scale(1.5)'; }));
      setTimeout(() => d.remove(), 600);
    }, true);
  }
  addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = 'nextjs-portal, .tsqd-parent-container { display: none !important; }';
    document.head.appendChild(s);
  });
}

async function openMap(browser, n, touches, nat = null) {
  const ctx = await browser.newContext({
    viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    permissions: ['geolocation'], geolocation: { latitude: VIEW.latitude, longitude: VIEW.longitude },
  });
  await ctx.addCookies([
    { name: 'dev-accessToken', value: 'mock-token', domain: 'localhost', path: '/' },
    { name: 'dev-coupleStatus', value: 'COUPLED', domain: 'localhost', path: '/' },
  ]);
  await ctx.addInitScript(initScript, { view: VIEW, mapStates, photos, bbox: CFG.view.bbox, n, touches, nat, labels: NAT.labels || null });
  const page = await ctx.newPage();
  await page.goto('http://localhost:3111/');
  await page.waitForSelector('.mapboxgl-canvas', { timeout: 90000 });
  await sleep(7000);
  return { ctx, page };
}

async function startRec(ctx, page, name) {
  const dir = path.join(REC, name, 'frames');
  fs.mkdirSync(dir, { recursive: true });
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  const marks = [];
  const t0 = Date.now() / 1000;
  // CDP screencast는 헤드리스에서 360x640으로만 나와서, 3배 해상도 스크린샷을 쉬지 않고 찍는다 (초당 몇 장인지는 log에 남는다)
  let running = true;
  const loop = (async () => {
    while (running) {
      const t = Date.now() / 1000 - t0;
      const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: 360, height: 640, scale: 3 } }).catch(() => null);
      if (!r) continue;
      fs.writeFileSync(path.join(dir, `${String(frames.length).padStart(5, '0')}.jpg`), Buffer.from(r.data, 'base64'));
      frames.push(t);
    }
  })();
  return {
    mark: (label) => marks.push({ label, t: Date.now() / 1000 - t0 }),
    stop: async () => {
      running = false;
      await loop;
      fs.writeFileSync(path.join(REC, name, 'log.json'), JSON.stringify({ frames, marks }, null, 1));
      console.log(name, frames.length, 'frames');
    },
  };
}

const center = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

(async () => {
  for (const d of ONLY ? ONLY.split(',') : ['']) fs.rmSync(path.join(REC, d), { recursive: true, force: true });
  // 맥 GPU로 그려야 3배 스크린샷을 초당 20장 넘게 찍는다 (swiftshader는 초당 2장)
  const browser = await chromium.launch({ args: (process.env.GL || '--headless=new --use-angle=metal --enable-gpu --ignore-gpu-blocklist').split(' ') });

  // 1) 업로드 흐름: 처음 FLOWS장
  for (let k = 1; k <= FLOWS; k++) {
    if (!want(`flow${k}`)) continue;
    const u = UPLOADS[k - 1];
    const { ctx, page } = await openMap(browser, k - 1, true);
    const uri = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'upload', `${u.name}.jpg`)).toString('base64');
    await page.evaluate(({ r, uri, name, lat, lng }) => {
      window.__addr = { address: `서울특별시 ${r}`, placeName: r, regionName: r };
      window.__pick = { uri, fileName: `${name}.jpg`, location: { latitude: lat, longitude: lng }, takenAt: '2026-01-01T12:00:00+09:00' };
    }, { r: u.stop.name, uri, name: u.name, lat: u.stop.lat, lng: u.stop.lng });
    const rec = await startRec(ctx, page, `flow${k}`);
    await sleep(800);
    rec.mark('plus');
    const plus = center(await page.locator('[aria-label="사진 추가"]').boundingBox());
    await page.touchscreen.tap(plus.x, plus.y);
    const gallery = page.getByText('갤러리에서 선택');
    await gallery.waitFor();
    await sleep(1000);
    rec.mark('gallery');
    const g = center(await gallery.boundingBox());
    await page.touchscreen.tap(g.x, g.y);
    await page.waitForURL(/\/photo\/add\/note/);
    rec.mark('note');
    await page.getByText('사진의 위치 정보를 자동으로 불러왔어요').waitFor({ timeout: 10000 });
    // 테스트 브라우저는 이 화면을 실제로 그리기까지 2초 넘게 걸린다 (그 사이 검은 화면은 video.py가 줄인다)
    await sleep(2600);
    rec.mark('located');
    await sleep(1600);
    // '→' 올리기 버튼 (화면 오른쪽 아래의 마지막 버튼)
    const up = await page.evaluate(() => {
      const bs = [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.top > 450 && r.left > 250; });
      const r = bs[bs.length - 1].getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    rec.mark('send');
    await page.touchscreen.tap(up.x, up.y);
    await sleep(500);
    await rec.stop();
    await ctx.close();
  }

  // 3) 줌아웃: 다 올린 서울 지도에서 전국까지 (줌 8 아래로 가면 앱이 시·도 단위로 바꿔 여행지가 나타난다)
  //    휠 줌은 커서 자리를 고정하고 줄어드므로, 전국 화면에서 서울이 놓일 자리(nat-6 캡처 기준)에 커서를 둔다.
  if (want('zoom')) {
    const { ctx, page } = await openMap(browser, UPLOADS.length, false, natState);
    const rec = await startRec(ctx, page, 'zoom');
    await sleep(1200);
    rec.mark('start');
    await page.mouse.move(Number(process.env.ZX || 125), Number(process.env.ZY || 177));
    const N = Number(process.env.ZN || 90);
    for (let i = 0; i < N; i++) {
      // 처음과 끝은 천천히 (ease-in-out)
      const e = Math.sin((Math.PI * (i + 0.5)) / N);
      await page.mouse.wheel(0, Math.round(Number(process.env.ZD || 39) * (0.35 + 1.3 * e)));
      await sleep(30);
    }
    rec.mark('zoomed');
    await sleep(3500);
    rec.mark('end');
    console.log('last /map/me', await page.evaluate(() => window.__lastMe));
    await rec.stop();
    await ctx.close();
  }

  // 2) 지도 반영: 빈 지도에서 사진을 1장씩
  if (!want('map')) { await browser.close(); return; }
  const { ctx, page } = await openMap(browser, 0, false);
  const rec = await startRec(ctx, page, 'map');
  await sleep(800);
  for (let k = 1; k <= UPLOADS.length; k++) {
    await page.evaluate((n) => { window.__n = n; }, k);
    rec.mark(`r${k}`);
    // 살짝 끌었다 제자리로 (카메라는 그대로, 앱이 지도 데이터를 다시 받는다)
    // 같은 위치면 앱이 받아 둔 데이터를 다시 쓰므로, 매번 1px씩 다른 자리(작은 격자를 뱀 모양으로)에 놓는다
    const [dx, dy] = [GRID[k][0] - GRID[k - 1][0], GRID[k][1] - GRID[k - 1][1]];
    await page.mouse.move(180, 400);
    await page.mouse.down();
    await page.mouse.move(186, 400, { steps: 2 });
    await page.mouse.move(180 + dx, 400 + dy, { steps: 2 });
    await page.mouse.up();
    await sleep(1300);
  }
  rec.mark('end');
  await sleep(1000);
  await rec.stop();
  await browser.close();
})();
