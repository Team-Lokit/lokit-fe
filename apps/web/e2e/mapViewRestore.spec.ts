import { ROUTES } from '@/constants';
import { test, expect, type Page } from '@playwright/test';

const AUTH_COOKIES = [
  { name: 'dev-accessToken', value: 'mock-token', domain: 'localhost', path: '/' },
  { name: 'dev-coupleStatus', value: 'COUPLED', domain: 'localhost', path: '/' },
];

const MAP_VIEW_KEY = 'lokit:mapView:default';
const getAlbumMapViewKey = (albumId: string) => `lokit:mapView:${albumId}`;
const DEFAULT_ZOOM = 5.5;

// headless 환경에서도 지도(WebGL)가 그려지도록 소프트웨어 렌더링 사용
test.use({
  launchOptions: {
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  },
});

const readSavedMapView = (page: Page, storageKey = MAP_VIEW_KEY) =>
  page.evaluate((key) => JSON.parse(sessionStorage.getItem(key) ?? 'null'), storageKey);

const getPersistedMapViewKey = (albumKey = 'default') => `lokit:lastMapView:${albumKey}`;

const readPersistedMapView = (page: Page, storageKey = getPersistedMapViewKey()) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), storageKey);

/** 앱이 백그라운드로 내려가는 상황 (앱 종료 직전에도 발생) */
const goToBackground = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });

/**
 * 앱을 껐다가 다시 켜는 상황
 * 같은 브라우저 컨텍스트의 새 탭은 localStorage 는 공유하고 sessionStorage 는 비어 있다.
 */
const relaunchApp = async (page: Page, path: string) => {
  const context = page.context();
  await page.close();
  const newPage = await context.newPage();
  await newPage.goto(path);
  return newPage;
};

/** 지도 가운데에서 휠로 확대 */
const zoomInMap = async (page: Page) => {
  const canvas = page.locator('.mapboxgl-canvas');
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  for (let i = 0; i < 5; i++) {
    await page.mouse.wheel(0, -400);
    await page.waitForTimeout(200);
  }
  await page.waitForTimeout(1000);
};

/** 사이드바에서 n번째 앨범으로 이동하고 그 앨범 ID를 반환 */
const selectAlbum = async (page: Page, index: number) => {
  const previousPath = new URL(page.url()).pathname;
  await page.getByLabel('사이드바 열기').click();
  await page.getByRole('button', { name: /앨범$/ }).nth(index).click();
  await expect.poll(() => new URL(page.url()).pathname).not.toBe(previousPath);
  await expect(page).toHaveURL(/\/album\/\d+/);
  return new URL(page.url()).pathname.split('/')[2];
};

/** 격자뷰에서 첫 사진의 상세로 이동 */
const openFirstPhoto = async (page: Page) => {
  await page.getByLabel('격자보기').click();
  await page.getByRole('button', { name: /사진$/ }).first().click();
  await expect(page).toHaveURL(/\/photo\/\d+/);
};

test.describe('지도 위치 복원', () => {
  test.setTimeout(60000);

  test('사진 상세에서 뒤로가기 하면 보던 지도 위치·줌에서 다시 시작한다', async ({
    page,
    context,
  }) => {
    await context.addCookies(AUTH_COOKIES);
    await page.goto(ROUTES.HOME);
    await page.getByLabel('지도보기').click();

    await zoomInMap(page);

    // 사진 상세로 이동하면 떠나기 직전 위치·줌이 저장된다
    await openFirstPhoto(page);
    const saved = await readSavedMapView(page);
    expect(saved.zoom).toBeGreaterThan(DEFAULT_ZOOM + 1);

    // 뒤로가기 → 저장값은 한 번 쓰고 지워진다
    await page.getByLabel('뒤로가기').click();
    await expect(page).toHaveURL(/\/\?.*viewType=grid/);
    await expect.poll(() => readSavedMapView(page)).toBeNull();

    // 앨범 중심 이동 등으로 기본 위치로 되돌아가지 않는지 충분히 기다린 뒤 확인
    await page.getByLabel('지도보기').click();
    await expect(page.locator('.mapboxgl-canvas')).toBeVisible();
    await page.waitForTimeout(2000);

    // 지도를 건드리지 않고 다시 떠나면 복원된 위치·줌이 그대로 저장된다
    await openFirstPhoto(page);
    expect(await readSavedMapView(page)).toEqual(saved);
  });

  test('지도를 끄는 도중 잠시 멈췄다가 이어서 끌어도 끝까지 따라온다', async ({
    page,
    context,
  }) => {
    await context.addCookies(AUTH_COOKIES);
    await page.goto(ROUTES.HOME);
    await page.getByLabel('지도보기').click();
    const canvas = page.locator('.mapboxgl-canvas');
    await expect(canvas).toBeVisible();
    await page.waitForTimeout(2000);

    const box = await canvas.boundingBox();
    const startX = box!.x + box!.width / 2;
    const startY = box!.y + box!.height / 2;

    // 손을 떼지 않은 채 끌다가 디바운스(0.5초)가 지나도록 멈춘다
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 60, startY, { steps: 10 });
    await page.waitForTimeout(1500);
    await goToBackground(page);
    const paused = await readPersistedMapView(page);

    // 이어서 같은 방향으로 더 끈다
    await page.mouse.move(startX + 160, startY, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(1500);
    await goToBackground(page);
    const released = await readPersistedMapView(page);

    // 멈춘 뒤에 끈 만큼 지도가 더 이동해 있어야 한다 (오른쪽으로 끌면 경도가 줄어든다)
    expect(released.longitude).toBeLessThan(paused.longitude - 0.1);
  });

  test('다른 앨범에 다녀와도 앨범마다 보던 지도 위치·줌이 유지된다', async ({
    page,
    context,
  }) => {
    await context.addCookies(AUTH_COOKIES);
    await page.goto(ROUTES.HOME);
    await page.getByLabel('지도보기').click();

    // 홈(전체사진)에서 지도를 확대한 뒤 앨범 A 로 이동
    await zoomInMap(page);
    const albumA = await selectAlbum(page, 2);
    const savedHome = await readSavedMapView(page);
    expect(savedHome.zoom).toBeGreaterThan(DEFAULT_ZOOM + 1);

    // 앨범 A 에서 지도를 확대한 뒤 앨범 B 로 이동
    await page.waitForTimeout(1500);
    await zoomInMap(page);
    const albumB = await selectAlbum(page, 3);
    expect(albumB).not.toBe(albumA);
    const savedA = await readSavedMapView(page, getAlbumMapViewKey(albumA));
    expect(savedA).not.toBeNull();

    // 앨범 A 로 돌아와 기다린 뒤 지도를 건드리지 않고 다시 떠나면 같은 위치·줌이 저장된다
    await page.waitForTimeout(1500);
    expect(await selectAlbum(page, 2)).toBe(albumA);
    await page.waitForTimeout(2000);
    await selectAlbum(page, 3);
    const again = await readSavedMapView(page, getAlbumMapViewKey(albumA));
    expect(again).toEqual(savedA);

    // 전체사진 앨범으로 돌아와도 홈에서 보던 위치·줌이 유지된다
    await selectAlbum(page, 1);
    await page.waitForTimeout(2000);
    await selectAlbum(page, 2);
    expect(await readSavedMapView(page)).toEqual(savedHome);
  });

  test('앱을 껐다 다시 켜도 마지막으로 보던 지도 위치·줌에서 시작한다', async ({
    page,
    context,
  }) => {
    await context.addCookies(AUTH_COOKIES);
    await page.goto(ROUTES.HOME);
    await page.getByLabel('지도보기').click();

    // 지도를 확대한 뒤 앱이 백그라운드로 내려가면 재접속용으로 저장된다
    await zoomInMap(page);
    await goToBackground(page);
    const persisted = await readPersistedMapView(page);
    expect(persisted.zoom).toBeGreaterThan(DEFAULT_ZOOM + 1);

    // 앱을 다시 켜면 세션 저장값 없이 시작한다
    const relaunched = await relaunchApp(page, ROUTES.HOME);
    expect(await readSavedMapView(relaunched)).toBeNull();

    // 앨범 중심 이동 등으로 기본 위치로 되돌아가지 않는지 충분히 기다린 뒤 확인
    await relaunched.getByLabel('지도보기').click();
    await expect(relaunched.locator('.mapboxgl-canvas')).toBeVisible();
    await relaunched.waitForTimeout(2000);

    // 지도를 건드리지 않고 떠나면 마지막으로 보던 위치·줌이 그대로 저장된다
    await openFirstPhoto(relaunched);
    expect(await readSavedMapView(relaunched)).toEqual(persisted);
  });

  test('백그라운드 전환 없이 바로 종료돼도(앱 전환기에서 종료) 마지막 위치·줌에서 시작한다', async ({
    page,
    context,
  }) => {
    await context.addCookies(AUTH_COOKIES);
    await page.goto(ROUTES.HOME);
    await page.getByLabel('지도보기').click();

    // 지도를 확대하고 잠시 뒤 백그라운드 이벤트 없이 앱이 종료된다
    await zoomInMap(page);
    const persisted = await readPersistedMapView(page);
    expect(persisted?.zoom).toBeGreaterThan(DEFAULT_ZOOM + 1);

    // 앱을 다시 켜고 기다린 뒤, 지도를 건드리지 않고 떠나면 마지막 위치·줌이 그대로 저장된다
    const relaunched = await relaunchApp(page, ROUTES.HOME);
    await relaunched.getByLabel('지도보기').click();
    await expect(relaunched.locator('.mapboxgl-canvas')).toBeVisible();
    await relaunched.waitForTimeout(2000);
    await openFirstPhoto(relaunched);
    expect(await readSavedMapView(relaunched)).toEqual(persisted);
  });

  test('앱을 껐다 다시 켜도 앨범마다 마지막으로 보던 지도 위치·줌에서 시작한다', async ({
    page,
    context,
  }) => {
    await context.addCookies(AUTH_COOKIES);
    await page.goto(ROUTES.HOME);
    await page.getByLabel('지도보기').click();

    // 홈(전체사진)에서 확대한 뒤 앨범 A 로 이동하면 홈 위치·줌이 재접속용으로 저장된다
    await zoomInMap(page);
    const albumA = await selectAlbum(page, 2);
    const persistedHome = await readPersistedMapView(page);
    expect(persistedHome.zoom).toBeGreaterThan(DEFAULT_ZOOM + 1);

    // 앨범 A 에서 확대한 뒤 앱이 백그라운드로 내려간다
    await page.waitForTimeout(1500);
    await zoomInMap(page);
    await goToBackground(page);
    const persistedA = await readPersistedMapView(page, getPersistedMapViewKey(albumA));
    expect(persistedA).not.toBeNull();
    expect(persistedA).not.toEqual(persistedHome);

    // 앨범 A 화면으로 앱을 다시 켜고, 지도를 건드리지 않고 다른 앨범으로 떠나면 앨범 A 위치·줌이 그대로 저장된다
    const relaunched = await relaunchApp(page, `/album/${albumA}`);
    await relaunched.getByLabel('지도보기').click();
    await expect(relaunched.locator('.mapboxgl-canvas')).toBeVisible();
    await relaunched.waitForTimeout(2000);
    await selectAlbum(relaunched, 3);
    expect(await readSavedMapView(relaunched, getAlbumMapViewKey(albumA))).toEqual(
      persistedA,
    );

    // 전체사진 앨범으로 가면 홈에서 마지막으로 보던 위치·줌으로 시작한다
    await relaunched.waitForTimeout(1500);
    await selectAlbum(relaunched, 1);
    await relaunched.waitForTimeout(2000);
    await selectAlbum(relaunched, 2);
    expect(await readSavedMapView(relaunched)).toEqual(persistedHome);
  });
});
