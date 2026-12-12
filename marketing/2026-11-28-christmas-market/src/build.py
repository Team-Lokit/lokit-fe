"""로킷 크리스마스 마켓 캐러셀 HTML 생성기 (1080x1350, 7장)."""
import json, math, random, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..'))  # marketing/
from common import brand, MAP

geo = json.load(open(os.path.join(MAP, 'sgg.json')))

LNG0, LAT0 = 126.76, 37.70
COS = math.cos(math.radians(37.56))


def w(lng, lat):
    return ((lng - LNG0) * COS * 111.32, (LAT0 - lat) * 110.57)


NAMES = {
    '11110': '종로구', '11140': '중구', '11170': '용산구', '11200': '성동구', '11215': '광진구',
    '11230': '동대문구', '11260': '중랑구', '11290': '성북구', '11305': '강북구', '11320': '도봉구',
    '11350': '노원구', '11380': '은평구', '11410': '서대문구', '11440': '마포구', '11470': '양천구',
    '11500': '강서구', '11530': '구로구', '11545': '금천구', '11560': '영등포구', '11590': '동작구',
    '11620': '관악구', '11650': '서초구', '11680': '강남구', '11710': '송파구', '11740': '강동구',
}

# 수도권 일대만 사용
paths, centroids = [], {}
for f in geo['features']:
    code = f['properties']['code']
    if not (code.startswith('11') or code.startswith('41') or code.startswith('28')):
        continue
    g = f['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    d, pts = [], []
    for poly in polys:
        for ring in poly:
            ring_pts = [w(*p) for p in ring]
            if not ring_pts:
                continue
            xs = [p[0] for p in ring_pts]
            if max(xs) < -30 or min(xs) > 70:
                continue
            pts += ring_pts
            d.append('M' + 'L'.join(f'{x:.2f},{y:.2f}' for x, y in ring_pts) + 'Z')
    if d:
        paths.append(''.join(d))
        if code in NAMES:
            centroids[code] = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))

# 한강 (근사 중심선)
HAN = [(126.76, 37.605), (126.80, 37.592), (126.835, 37.582), (126.87, 37.572), (126.895, 37.553),
       (126.915, 37.540), (126.94, 37.532), (126.965, 37.519), (126.99, 37.512), (127.012, 37.518),
       (127.03, 37.527), (127.05, 37.531), (127.065, 37.527), (127.08, 37.522), (127.095, 37.527),
       (127.11, 37.538), (127.125, 37.549), (127.15, 37.560), (127.175, 37.572), (127.20, 37.585)]
# 한강: 강북/강남 구가 맞닿는 경계점으로 중심선 추출
def _river_y(x):
    pts = [w(*p) for p in HAN]
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        if x1 <= x <= x2:
            return y1 + (y2 - y1) * (x - x1) / (x2 - x1)
    return None
from collections import defaultdict
owner = defaultdict(set)
for f in geo['features']:
    code = f['properties']['code']
    if not (code.startswith('11') or code.startswith('41')):
        continue
    g = f['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    allp = [w(*p) for poly in polys for ring in poly for p in ring]
    if not allp:
        continue
    cx_ = sum(p[0] for p in allp) / len(allp); cy_ = sum(p[1] for p in allp) / len(allp)
    ry = _river_y(cx_)
    if ry is None:
        continue
    side = 'N' if cy_ < ry else 'S'
    for poly in polys:
        for ring in poly:
            for lng, lat in ring:
                owner[(round(lng, 4), round(lat, 4))].add(side)
shared = []
for (lng, lat), sides in owner.items():
    if len(sides) == 2:
        x, y = w(lng, lat)
        ry = _river_y(x)
        if ry is not None and abs(y - ry) < 2.2:
            shared.append((x, y))
shared.sort()
# 1km 구간별 평균으로 매끈하게
bins = defaultdict(list)
for x, y in shared:
    bins[round(x / 0.6)].append((x, y))
line = [(sum(p[0] for p in v) / len(v), sum(p[1] for p in v) / len(v)) for _, v in sorted(bins.items())]
print('river points', len(shared), 'bins', len(line))
han_d = 'M' + 'L'.join(f'{x:.2f},{y:.2f}' for x, y in line)

LAND = ''.join(f'<path d="{p}"/>' for p in paths)


# 지도 색: APP은 앱 화면 그대로(폰 목업·블로그용, apps/web MAP_BASE_STYLE), XMAS는 크리스마스 캐러셀용 따뜻한 초록
APP = dict(water='#000000', land='#2C2D33', line='#18191D')
XMAS = dict(water='#2C4F55', land='#1B2D25', line='#34503F')


def map_svg(cx, cy, vw, sw, sh, label_size, show_labels=True, highlight=None, avoid=(), hide=(), top_clear=190, bottom_clear=0,
            theme=APP, emd=False):
    """cx,cy(km) 중심, vw(km) 가로 폭으로 sw x sh 화면에 지도를 그린다. emd=True면 동 경계도 옅게 그린다."""
    vh = vw * sh / sw
    vx, vy = cx - vw / 2, cy - vh / 2
    k = sw / vw
    labels = ''
    if show_labels:
        for code, (x, y) in centroids.items():
            if highlight and code == highlight:
                continue
            px, py = (x - vx) * k, (y - vy) * k
            if py < top_clear or py > sh - bottom_clear or px < 80 or px > sw - 80:
                continue
            if any(x0 - 60 < px < x1 + 60 and y0 - 30 < py < y1 + 70 for x0, y0, x1, y1 in hide):
                continue
            if any(abs(px - (ax - vx) * k) < 120 and -40 < (ay - vy) * k - py < 190 for ax, ay in avoid):
                continue
            labels += f'<div class="mlabel" style="left:{px:.0f}px;top:{py:.0f}px;font-size:{label_size}px">{NAMES[code]}</div>'
    hl = ''
    if highlight:
        hl = f'<path d="{paths_by_code[highlight]}" fill="rgba(110,234,228,0.10)" stroke="rgba(110,234,228,0.55)" stroke-width="{2.2/k:.4f}"/>'
    dongs = ''
    if emd:
        near = ''.join(d for d, (x0, y0, x1, y1) in EMD_PATHS if x1 > vx and x0 < vx + vw and y1 > vy and y0 < vy + vh)
        dongs = f'<path d="{near}" fill="none" stroke="{theme["line"]}" stroke-opacity=".55" stroke-width="{1/k:.4f}" stroke-linejoin="round"/>'
    svg = (f'<svg class="map" viewBox="{vx:.3f} {vy:.3f} {vw:.3f} {vh:.3f}" preserveAspectRatio="xMidYMid slice">'
           f'<rect x="{vx-50}" y="{vy-50}" width="{vw+100}" height="{vh+100}" fill="{theme["water"]}"/>'
           f'<g fill="{theme["land"]}" stroke="{theme["line"]}" stroke-width="{1.4/k:.4f}" stroke-linejoin="round">{LAND}</g>'
           f'{dongs}<path d="{han_d}" fill="none" stroke="{theme["water"]}" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round"/>'
           f'{hl}</svg>')
    return svg + labels, (vx, vy, k)


paths_by_code = {}
for f in geo['features']:
    code = f['properties']['code']
    if code in NAMES:
        g = f['geometry']
        polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        paths_by_code[code] = ''.join('M' + 'L'.join(f'{x:.2f},{y:.2f}' for x, y in (w(*p) for p in ring)) + 'Z'
                                      for poly in polys for ring in poly)


EMD = {f['properties']['code']: f['geometry'] for f in json.load(open(os.path.join(MAP, 'emd', '11.json')))['features']}
SGG = {f['properties']['code']: f['geometry'] for f in geo['features'] if f['properties']['code'] in NAMES}
# 앱이 지역명을 찍는 위치 (경계 데이터의 lx, ly)
SGG_LABEL = {f['properties']['code']: (f['properties']['lx'], f['properties']['ly']) for f in geo['features'] if f['properties']['code'] in NAMES}

# 동 경계 (코스 지도 배경용): (path, bbox)
EMD_PATHS = []
for _g in EMD.values():
    _polys = _g['coordinates'] if _g['type'] == 'MultiPolygon' else [_g['coordinates']]
    _rings = [[w(*p) for p in ring] for poly in _polys for ring in poly]
    _xs = [p[0] for r in _rings for p in r]; _ys = [p[1] for r in _rings for p in r]
    EMD_PATHS.append((''.join('M' + 'L'.join(f'{x:.3f},{y:.3f}' for x, y in r) + 'Z' for r in _rings),
                      (min(_xs), min(_ys), max(_xs), max(_ys))))


def region_photo(geom, t, photo, label, stroke=3.2, lpos='bottom', app_name=None, app_ll=None):
    """앱 RegionPhotoLayer 처럼 행정구역 모양으로 사진을 잘라 그린다.

    app_name 을 주면 앱 화면 그대로: 테두리 없이 사진 위(app_ll 경위도)에 흰 지역명만 올린다.
    """
    vx, vy, k = t
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    rings = [[((x - vx) * k, (y - vy) * k) for x, y in (w(*p) for p in ring)] for poly in polys for ring in poly]
    xs = [p[0] for r in rings for p in r]; ys = [p[1] for r in rings for p in r]
    x0, y0, x1, y1 = min(xs), min(ys), max(xs), max(ys)
    rel = ''.join('M' + 'L'.join(f'{x - x0:.1f},{y - y0:.1f}' for x, y in r) + 'Z' for r in rings)
    ab = ''.join('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in r) + 'Z' for r in rings)
    html = (f'<div class="rphoto" style="left:{x0:.1f}px;top:{y0:.1f}px;width:{x1-x0:.1f}px;height:{y1-y0:.1f}px;'
            f'background:{photo};clip-path:path(evenodd, \'{rel}\')"></div>')
    if app_name:
        lx, ly = w(*app_ll)
        lx, ly = (lx - vx) * k, (ly - vy) * k
        return html + f'<div class="rname" style="left:{lx:.0f}px;top:{ly:.0f}px">{app_name}</div>', (x0, y0, x1, y1)
    html += (f'<svg class="routline"><path d="{ab}" fill-rule="evenodd" stroke="rgba(0,0,0,.2)" stroke-width="{stroke*2:.1f}"/>'
            f'<path d="{ab}" fill-rule="evenodd" stroke="#fff" stroke-width="{stroke:.1f}"/></svg>')
    if label:
        if lpos == 'left':
            pos = f'left:{x0 - 8:.0f}px;top:{(y0 + y1) / 2 - 60:.0f}px;transform:translateX(-100%)'
        else:
            pos = f'left:{(x0+x1)/2:.0f}px;top:{y1 + 14:.0f}px'
        html += f'<div class="plabel-wrap" style="{pos}"><div class="plabel">{label}</div></div>'
    return html, (x0, y0, x1, y1)


def real_photo(key):
    """reel/photos/<key>.jpg 를 CSS 배경으로. 사진 출처는 README '사진 출처' 참고."""
    return f"url('reel/photos/{key}.jpg') center/cover no-repeat"


# 마켓별 데이트 코스. 근거는 README '코스 근거' 참고.
#   meta: 기간·시간·입장 (칩으로 표시)
#   course: 순서대로 들르는 곳. t 추천 시각, ll (경도, 위도), lab 지도에서 이름표를 붙일 방향(r/l/t/b), market=True는 마켓 자체
MARKETS = [
    dict(key='gwanghwamun', lpos='left', emd='11110530', name='광화문 마켓', code='11110',
         title=('퇴근하고 광화문에서', '마켓 보고 청계천까지'),
         meta=('12.11 – 1.10', '17:30 – 22:00', '무료'),
         course=[
             dict(t='18:00', name='평가옥 광화문점', kind='평양음식', desc='어복쟁반·평양냉면을 둘이 나눠 먹기', ll=(126.9745, 37.5719), lab='l'),
             dict(t='19:30', name='광화문 마켓', kind='마켓', desc='15m 트리 포토존 · 루돌프 회전목마', ll=(126.9769, 37.5720), lab='r', market=True),
             dict(t='21:00', name='서울빛초롱축제', kind='산책', desc='청계광장에서 삼일교까지 · 23시까지', ll=(126.9780, 37.5692), lab='r'),
         ],
         tip='금·토요일은 마켓이 22:30까지 열려요'),
    dict(key='shinsegae', lpos='bottom', emd='11140540', name='신세계 홀리데이 마켓', code='11140',
         title=('명동 데이트라면', '신세계 홀리데이 마켓'),
         meta=('11.24 – 12.31', '10:30 – 20:00', '금·토·일 20:30까지'),
         course=[
             dict(t='17:30', name='신세계 홀리데이 마켓', kind='마켓', desc='오너먼트·미니트리 하나씩 고르기', ll=(126.9812, 37.5610), lab='l', market=True),
             dict(t='19:00', name='명동교자 본점', kind='칼국수', desc='칼국수 12,000원 · 만두 13,000원', ll=(126.9861, 37.5610), lab='r'),
             dict(t='20:00', name='더 스팟 패뷸러스', kind='디저트 카페', desc='티라미수·치즈케이크 나눠 먹기', ll=(126.9826, 37.5623), lab='t'),
         ],
         tip='해가 지면 본점 외벽에 크리스마스 영상이 나와요 (매일 17–24시)'),
    dict(key='jamsil', lpos='bottom', emd='11710710', name='잠실 롯데타운 마켓', code='11710', min_vw=0.6, pad=(70, 230, 70, 230),
         title=('잠실에선 마켓 보고', '석촌호수 불빛 산책'),
         meta=('11.19 – 1.3', '11:30 – 22:00', '무료 · 예약 또는 현장 대기'),
         course=[
             dict(t='17:00', name='잠실 롯데타운 마켓', kind='마켓', desc='18시 타임 쇼를 마켓 안에서 보기', ll=(127.1047, 37.5130), lab='l', market=True),
             dict(t='19:00', name='빌즈 잠실', kind='올데이 다이닝', desc='롯데월드몰 1층 · 마켓 바로 옆에서 저녁 먹기', ll=(127.1043, 37.5137), lab='r'),
             dict(t='20:30', name='석촌호수', kind='야경', desc='불빛 조명이 켜진 호숫길 걷기', ll=(127.1051, 37.5122), lab='r'),
         ],
         tip='마켓 입장은 21:30에 마감돼요'),
    dict(key='thehyundai', lpos='bottom', emd='11560540', name='더현대 크리스마스 빌리지', code='11560', pad=(80, 230, 70, 230),
         title=('추운 날엔', '실내 크리스마스 빌리지'),
         meta=('~ 12.31', '10:30 – 19:30', '무료 · 예약 또는 현장 대기'),
         course=[
             dict(t='17:00', name='더현대 크리스마스 빌리지', kind='마켓', desc='뉴욕 거리 세트에서 숨은 고양이 찾기', ll=(126.9285, 37.5258), lab='l', off=(-30, 0), market=True),
             dict(t='18:30', name='이탈리', kind='이탈리안', desc='같은 건물 6층 · 트러플 피자, 까르보나라', ll=(126.9291, 37.5252), lab='r', off=(30, 0)),
             dict(t='20:00', name='여의도한강공원', kind='야경', desc='걸어서 10분쯤, 한강 야경으로 마무리', ll=(126.9288, 37.5307), lab='r'),
         ],
         tip='12월 18일(금)은 빌리지가 쉬어요'),
    dict(key='hangang', lpos='bottom', emd='11215840', name='로맨틱한강 마켓', code='11215', min_vw=1.4,
         title=('크리스마스 당일엔', '노을 지는 한강 마켓'),
         meta=('12.24 – 12.27', '13:00 – 21:00', '무료'),
         course=[
             dict(t='15:30', name='아드프커피로스터스', kind='카페', desc='자양동크림라떼로 몸 녹이고 출발', ll=(127.0653, 37.5338), lab='r'),
             dict(t='16:30', name='로맨틱한강 마켓', kind='마켓', desc='노을 지는 강변에서 푸드트럭·버스킹', ll=(127.0655, 37.5304), lab='r', market=True),
             dict(t='18:30', name='릴버거', kind='수제버거', desc='베이컨 잼이 들어간 클래식버거', ll=(127.0639, 37.5327), lab='l'),
         ],
         tip='딱 4일만 열려요. 날씨에 따라 운영이 바뀔 수 있어요'),
]

L_ICON = brand.ICON
WORDMARK = brand.WORDMARK

ICON_MENU = '<svg viewBox="0 0 24 24" width="34" height="34"><path d="M4 7h16M4 12h16M4 17h16" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>'
ICON_BELL = '<svg viewBox="0 0 24 24" width="32" height="32"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16zM10 20a2 2 0 0 0 4 0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>'
ICON_ARROW = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M20 4L4 11l7 2 2 7z" fill="#fff"/></svg>'
ICON_PIN = '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.5" fill="currentColor"/></svg>'
ICON_GRID = '<svg viewBox="0 0 24 24" width="24" height="24"><rect x="4" y="4" width="7" height="7" rx="1.5" fill="currentColor"/><rect x="13" y="4" width="7" height="7" rx="1.5" fill="currentColor"/><rect x="4" y="13" width="7" height="7" rx="1.5" fill="currentColor"/><rect x="13" y="13" width="7" height="7" rx="1.5" fill="currentColor"/></svg>'
ICON_PLUS = '<svg viewBox="0 0 24 24" width="34" height="34"><path d="M12 5v14M5 12h14" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>'


def phone(inner, top, height, place='전체사진', count=None, show_bottom=False):
    chip = f'<div class="chip">기록 {count}개</div>' if count else ''
    bottom = ''
    if show_bottom:
        bottom = (f'<div class="seg"><span class="on">{ICON_PIN}지도보기</span><span>{ICON_GRID}</span></div>'
                  f'<div class="fab">{ICON_PLUS}</div>')
    return (f'<div class="phone" style="top:{top}px;height:{height}px"><div class="screen">{inner}'
            f'<div class="topbar"><div class="cbtn">{ICON_MENU}</div><div class="place">{place}</div>'
            f'<div class="cbtn">{ICON_BELL}</div></div>{chip}{bottom}</div></div>')


SW = 860  # phone screen width


def snow(seed, n=40):
    r = random.Random(seed)
    return ''.join(f'<i style="left:{r.randint(0,1080)}px;top:{r.randint(0,1350)}px;width:{s}px;height:{s}px;opacity:{r.uniform(.15,.5):.2f}"></i>'
                   for s in (r.choice([2, 2, 3, 4]) for _ in range(n)))


LIGHTS = ['255,205,120', '255,205,120', '236,92,80', '120,200,140']  # 전구 색: 금·빨강·초록


def lights(seed, n=9):
    """화면 가장자리에 흐릿한 전구 불빛 (크리스마스 느낌)."""
    r = random.Random(seed)
    out = ''
    for _ in range(n):
        s = r.randint(60, 170)
        x = r.choice([r.randint(-60, 130), r.randint(900, 1060)])
        out += (f'<i style="left:{x}px;top:{r.randint(-40, 1330)}px;width:{s}px;height:{s}px;'
                f'background:rgba({r.choice(LIGHTS)},{r.uniform(.10, .26):.2f})"></i>')
    return out


slides = []
CW = 900  # 지도 카드 폭


def mapcard(inner, top, height, loc=None):
    chip = f'<div class="loc">{ICON_ARROW}{loc}</div>' if loc else ''
    return f'<div class="mapcard" style="top:{top}px;height:{height}px">{inner}{chip}</div>'


def seoul_map(sw, sh, vw, labels=True, center=(127.018, 37.551), top_clear=40, bottom_clear=0, theme=APP):
    cx, cy = w(*center)
    _, t = map_svg(cx, cy, vw, sw, sh, 21)
    regs, boxes = '', []
    for m in MARKETS:
        h, b = region_photo(SGG[m['code']], t, real_photo(m['key']), m['name'] if labels else None, lpos=m.get('lpos', 'bottom'),
                            app_name=NAMES[m['code']] if theme is APP else None, app_ll=SGG_LABEL[m['code']])
        regs += h; boxes.append(b)
    inner, t = map_svg(cx, cy, vw, sw, sh, 21, hide=boxes, top_clear=top_clear, bottom_clear=bottom_clear, theme=theme)
    return inner + regs


def course_map(m, sw, sh):
    """코스 지도: 들르는 곳을 번호 핀과 점선으로, 마켓 자리에는 사진 카드를 붙인다.

    마켓별 선택값: pad=(위, 오른쪽, 아래, 왼쪽) 여백 px, min_vw=가장 많이 확대했을 때의 가로 폭(km).
    같은 건물이라 핀이 겹치는 곳은 off=(x, y) px 만큼 벌려 그린다.
    """
    pad, min_vw = m.get('pad', (150, 230, 90, 230)), m.get('min_vw', 2.0)
    pts = [w(*s['ll']) for s in m['course']]
    x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts)
    y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
    pt, pr, pb, pl = pad
    k = min((sw - pl - pr) / max(x1 - x0, .01), (sh - pt - pb) / max(y1 - y0, .01), sw / min_vw)
    cx = (x0 + x1) / 2 - (pl - pr) / 2 / k
    cy = (y0 + y1) / 2 - (pt - pb) / 2 / k
    inner, t = map_svg(cx, cy, sw / k, sw, sh, 22, show_labels=False, theme=XMAS, emd=True)
    vx, vy, k = t
    px = [((x - vx) * k + s.get('off', (0, 0))[0], (y - vy) * k + s.get('off', (0, 0))[1]) for s, (x, y) in zip(m['course'], pts)]
    route = ('<svg class="routline"><path d="M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in px) +
             '" stroke="#FFF3E0" stroke-width="5" stroke-dasharray="1 13" stroke-linecap="round"/></svg>')
    pins = ''
    for n, (s, (x, y)) in enumerate(zip(m['course'], px), 1):
        at = f'style="left:{x:.0f}px;top:{y:.0f}px"'
        pins += f'<div class="spin" {at}>{n}</div>'
        if s.get('market'):
            pins += (f'<div class="scard {s.get("lab", "r")}" {at}><div class="ph" style="background:{real_photo(m["key"])}"></div>'
                     f'<span>{s["name"]}</span></div>')
        else:
            pins += f'<div class="slabel {s.get("lab", "r")}" {at}>{s["name"]}</div>'
    return inner + route + pins


# 1. 커버: 서울 지도 위 마켓 5곳
slides.append(f'''
<section class="slide xmas bleed">
  <div class="fullmap">{seoul_map(1080, 1350, 32, center=(127.03, 37.487), top_clear=60, bottom_clear=520, theme=XMAS)}</div>
  <div class="bshade"></div><div class="lights">{lights(1, 8)}</div>
  <div class="btext"><div class="be">2026 서울 크리스마스 마켓 5곳</div>
    <h1><span>크리스마스 데이트 코스,</span><span class="g">아직도 고민 중이세요?</span></h1>
    <div class="bsub">밥집·카페까지 걸어서 도는 코스로 정리했어요</div></div>
</section>''')

# 2~6. 마켓별 코스
for i, m in enumerate(MARKETS, 1):
    meta = ''.join(f'<span>{x}</span>' for x in m['meta'])
    stops = ''.join(
        f'<div class="stop{" mk" if s.get("market") else ""}"><div class="num">{n}</div><div class="tm">{s["t"]}</div>'
        f'<div class="sb"><div class="nm">{s["name"]}<em>{s["kind"]}</em></div><div class="ds">{s["desc"]}</div></div></div>'
        for n, s in enumerate(m['course'], 1))
    slides.append(f'''
<section class="slide xmas course"><div class="lights">{lights(i + 20)}</div><div class="snow">{snow(i+10, 24)}</div>
  <div class="eyebrow">COURSE {i:02d}  ·  {NAMES[m['code']]}</div>
  <h1><span>{m['title'][0]}</span><span class="g">{m['title'][1]}</span></h1>
  <div class="meta">{meta}</div>
  {mapcard(course_map(m, CW, 400), 372, 400)}
  <div class="stops">{stops}</div>
  <div class="tip"><b>TIP</b>{m['tip']}</div>
</section>''')

# 7. 마지막 장: 여기서만 앱 홍보 (로킷이 주는 혜택)
# 폰 화면은 실제 앱 캡처(app/home.png). 찍는 법은 README '앱 화면 캡처' 참고.
BENEFIT_ROWS = [('갤러리 정리 없이', ' 지도에서 한눈에'), ('연인과 둘만', ' 보는 지도')]
CHECK = '<svg viewBox="0 0 24 24" width="30" height="30"><circle cx="12" cy="12" r="11" fill="rgba(110,234,228,.16)"/><path d="M7 12.5l3.2 3L17 9" fill="none" stroke="#6EEAE4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
BENEFITS = ''.join(f'<li>{CHECK}<span><b>{a}</b>{b}</span></li>' for a, b in BENEFIT_ROWS)
slides.append(f'''
<section class="slide xmas cta2"><div class="lights">{lights(40)}</div><div class="snow">{snow(40, 50)}</div>
  <div class="appicon">{L_ICON}</div>
  <div class="pre">다녀온 크리스마스 코스, 오래 꺼내 보려면</div>
  <h1 class="one"><span>사진만 올리면 그려지는 <em class="g">커플지도</em></span></h1>
  <ul class="benefits">{BENEFITS}</ul>
  <div class="phone" style="top:620px;height:890px"><div class="screen"><img class="shot" src="app/home.png" alt=""></div></div>
  <div class="dl">프로필 링크에서 로킷 다운로드 · iOS</div>
</section>''')

CSS = open(os.path.join(HERE, 'style.css')).read()
html = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>로킷 크리스마스 마켓 캐러셀</title>
{brand.css_link(HERE)}<style>{CSS}</style></head><body>{''.join(slides)}</body></html>'''
open(os.path.join(HERE, 'carousel.html'), 'w').write(html)
print('slides', len(slides), 'bytes', len(html))
