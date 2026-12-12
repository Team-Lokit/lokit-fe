const { chromium } = require('/Users/bjs/jisu/project/lokit-fe/node_modules/@playwright/test');
(async () => {
  const [zoom, lat, lng, out] = [Number(process.argv[2]), Number(process.argv[3]), Number(process.argv[4]), process.argv[5]];
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    permissions: ['geolocation'], geolocation: { latitude: 37.5665, longitude: 126.978 } });
  await c.addCookies([
    { name: 'dev-accessToken', value: 'mock-token', domain: 'localhost', path: '/' },
    { name: 'dev-coupleStatus', value: 'COUPLED', domain: 'localhost', path: '/' },
  ]);
  await c.addInitScript(v => sessionStorage.setItem('lokit:mapView:default', JSON.stringify(v)), { latitude: lat, longitude: lng, zoom });
  const p = await c.newPage();
  p.on('pageerror', e => console.log('ERR', e.message.slice(0, 150)));
  await p.goto('http://localhost:3111/');
  await p.waitForSelector('.mapboxgl-canvas', { timeout: 30000 });
  await p.addStyleTag({ content: 'nextjs-portal, .tsqd-parent-container { display: none !important; }' });
  await p.waitForTimeout(9000);
  await p.screenshot({ path: out });
  console.log(p.url());
  await b.close();
})();
