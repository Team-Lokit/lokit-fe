"""로킷 크리스마스 마켓 릴스 (1080x1920) HTML 생성기.

캐러셀 build.py 의 지도 데이터(구 경계, 한강선)를 그대로 쓴다.
마켓 정보와 코스도 build.py 의 MARKETS 를 그대로 쓴다 (문구는 한 곳에서만 고친다).
render(t) 로 t초 시점 화면을 그리고, 프레임 캡처 후 ffmpeg 으로 묶는다.
photos/<key>.jpg 를 실사진으로 바꾸면 그대로 반영된다.
"""
import importlib.util, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
spec = importlib.util.spec_from_file_location('carousel_build', os.path.join(ROOT, 'build.py'))
cb = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cb)

w, SGG = cb.w, cb.SGG

# 변형: python3 reel_build.py [main|sameday]
#   main    : 마켓 5곳 (reel.html)
#   sameday : 예약 없이 가는 크리스마스 당일 코스 3곳 (reel_sameday.html). 잠실·더현대는 예약 또는 현장 대기라 뺀다.
# ORDER는 서쪽 → 동쪽 순서 (카메라 이동)
VARIANTS = {
    'main': dict(order=['thehyundai', 'gwanghwamun', 'shinsegae', 'hangang', 'jamsil'],
                 eyebrow='2026 서울 크리스마스 마켓 5곳', h1=('크리스마스 데이트 코스', '아직도 고민 중이세요?'),
                 out='reel.html'),
    'sameday': dict(order=['gwanghwamun', 'shinsegae', 'hangang'],
                    eyebrow='2026 크리스마스 당일 데이트 코스', h1=('예약 다 놓쳤다면?', '예약 없이 가는 3곳'),
                    out='reel_sameday.html'),
    # sameday와 같은 코스를 애인에게 말하듯이 (유니플 "애인에게 말하기" 유형). 다녀온 척하는 후기 문장은 쓰지 않는다.
    # 첫 화면은 두 줄만 (eyebrow 없음). 장소마다 화면에는 이름 + 시간 한 줄(facts) + 말하는 자막 한 줄(says)만 둔다.
    # says는 코스 순서대로 한 문장씩 바뀐다. 시간·가격은 build.py MARKETS와 같게 둔다. 이모지는 🤍·📍 위주.
    'casual': dict(order=['gwanghwamun', 'shinsegae', 'hangang'],
                   eyebrow=None, h1=('크리스마스 마켓 예약 🥲', '못 했어도 그냥 가자 🤍'),
                   out='reel_casual.html', step=6.6,
                   facts={'gwanghwamun': '24일 22:00 · 25일 22:30까지 · 무료',
                          'shinsegae': '24일 20:00 · 25일 20:30까지 · 무료',
                          'hangang': '12.24 – 27 · 13:00 – 21:00 · 무료'},
                   says={'gwanghwamun': ['6시엔 평가옥에서\n어복쟁반 나눠 먹고 🤍',
                                         '7시 반엔 15m 트리 앞에서\n사진 한 장 남기자 📍',
                                         '9시엔 청계천 불빛\n따라 걷자 ✨'],
                         'shinsegae': ['5시 반엔 마켓에서\n트리 장식 하나씩 골라주기 🎄',
                                       '7시엔 명동교자,\n칼국수랑 만두 나눠 먹자 🤍',
                                       '8시엔 더 스팟 패뷸러스에서\n티라미수 하나 ✨'],
                         'hangang': ['3시 반, 아드프커피에서\n크림라떼로 몸 녹이고',
                                     '4시 반엔 한강 마켓에서\n같이 노을 보자 🤍',
                                     '6시 반엔 릴버거로\n든든하게 마무리 📍']}),
}
V = VARIANTS[sys.argv[1] if len(sys.argv) > 1 else 'main']
ORDER = V['order']
by_key = {m['key']: m for m in cb.MARKETS}

regions = []
for k in ORDER:
    m = by_key[k]
    g = SGG[m['code']]
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    rings = [[w(*p) for p in ring] for poly in polys for ring in poly]
    xs = [p[0] for r in rings for p in r]; ys = [p[1] for r in rings for p in r]
    d = ''.join('M' + 'L'.join(f'{x:.3f},{y:.3f}' for x, y in r) + 'Z' for r in rings)
    regions.append(dict(key=k, d=d, bbox=[min(xs), min(ys), max(xs), max(ys)],
                        name=m['name'], date=m['meta'][0], sub=' · '.join(m['meta'][1:]),
                        stops=[[c['t'], c['name'], c['desc']] for c in m['course']],
                        says=V.get('says', {}).get(k), fact=V.get('facts', {}).get(k)))
NSTOP = max(len(r['stops']) for r in regions)

svg_regions = ''
for i, r in enumerate(regions):
    x0, y0, x1, y1 = r['bbox']
    svg_regions += (
        f'<path id="o{i}" d="{r["d"]}" fill="rgba(243,199,122,.08)" stroke="#F3C77A" stroke-width="3" stroke-dasharray="10 9" '
        f'vector-effect="non-scaling-stroke" stroke-linejoin="round"/>'
        f'<clipPath id="c{i}"><path d="{r["d"]}" clip-rule="evenodd"/></clipPath>'
        f'<g id="r{i}" opacity="0"><image href="photos/{r["key"]}.jpg" x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" '
        f'preserveAspectRatio="xMidYMid slice" clip-path="url(#c{i})"/>'
        f'<path d="{r["d"]}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="7" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>'
        f'<path d="{r["d"]}" fill="none" stroke="#FFF3E0" stroke-width="3.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></g>'
    )

html = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>로킷 릴스</title>
{cb.brand.css_link(HERE)}
<style>
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
html, body {{ width: 1080px; height: 1920px; overflow: hidden; background: #0C1711; }}
body {{ font-family: Pretendard, sans-serif; color: #FFF3E0; letter-spacing: -0.02em; -webkit-font-smoothing: antialiased; }}
#map {{ position: absolute; inset: 0; width: 1080px; height: 1920px; }}
.shade {{ position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(180deg, rgba(12,23,17,.95) 0%, rgba(12,23,17,.6) 14%, rgba(12,23,17,0) 24%, rgba(12,23,17,0) 49%, rgba(12,23,17,.92) 58%, #0C1711 100%); }}
.head {{ position: absolute; left: 84px; right: 84px; top: 190px; }}
.head .n {{ font-size: 38px; font-weight: 700; color: #FF6B5C; }}
.head .t {{ margin-top: 10px; font-size: 80px; font-weight: 700; line-height: 1.2; color: #FFF3E0; }}
.foot {{ position: absolute; left: 84px; right: 84px; top: 1020px; }}
.foot .d {{ font-size: 72px; font-weight: 700; letter-spacing: -0.03em; color: #F3C77A; line-height: 1.05; }}
.foot .s {{ margin-top: 12px; font-size: 36px; font-weight: 600; color: #B9C4B4; }}
.srow {{ display: flex; align-items: center; gap: 22px; height: 164px; white-space: nowrap; }}
.say {{ margin-top: 60px; font-size: 60px; font-weight: 700; line-height: 1.4; color: #FFF3E0; white-space: pre-line; }}
.srow:first-child {{ margin-top: 40px; }}
.srow b {{ flex: none; width: 54px; height: 54px; border-radius: 50%; background: #D8433A; color: #fff; font-size: 28px;
  display: grid; place-items: center; letter-spacing: 0; }}
.srow i {{ flex: none; width: 116px; font-style: normal; font-size: 38px; font-weight: 700; color: #F3C77A; letter-spacing: 0; }}
.srow .nm {{ font-size: 44px; font-weight: 700; color: #FFF3E0; }}
.srow .ds {{ margin-top: 10px; font-size: 30px; font-weight: 500; color: #B9C4B4; }}
.intro {{ position: absolute; top: 190px; left: 84px; right: 84px; }}
.eyebrow {{ font-size: 38px; font-weight: 700; color: #FF6B5C; }}
.intro h1 {{ margin-top: 16px; font-size: 92px; font-weight: 700; line-height: 1.25; }}
.intro h1 span {{ display: block; color: #FFF3E0; }}
.intro h1 .g {{ color: #F3C77A; }}
.card {{ position: absolute; left: 80px; right: 80px; top: 1190px; padding: 38px 46px; border-radius: 40px;
  background: rgba(24,25,30,.86); box-shadow: 0 0 0 1px rgba(226,230,255,.10), 0 30px 80px rgba(0,0,0,.5); }}
.card .n {{ font-size: 30px; font-weight: 600; color: #6EEAE4; }}
.card .d {{ margin-top: 14px; font-size: 68px; font-weight: 700; color: #F2F2F3; }}
.card .s {{ margin-top: 10px; font-size: 34px; font-weight: 500; color: #B2B2B4; }}
.outro {{ position: absolute; top: 190px; left: 84px; right: 84px; }}
.outro h2 {{ font-size: 84px; font-weight: 700; line-height: 1.25; }}
.outro h2 .g {{ color: #F3C77A; display: block; }}
.end {{ position: absolute; inset: 0; background: linear-gradient(180deg, rgba(12,23,17,.55) 0%, rgba(12,23,17,0) 12%, rgba(12,23,17,0) 40%, rgba(12,23,17,.9) 50%, #0C1711 62%);
  display: flex; flex-direction: column; align-items: center; justify-content: flex-start; padding-top: 930px; }}
.end .icon {{ width: 132px; height: 132px; border-radius: 32px; background: #1E1F27; display: grid; place-items: center;
  box-shadow: 0 0 0 2px #2B2C33 inset, 0 30px 100px rgba(110,234,228,.16); }}
.end .icon svg {{ width: 84px; height: 84px; }}
.end .pre {{ margin-top: 56px; font-size: 36px; font-weight: 500; color: #B9C4B4; }}
.end h2 {{ margin-top: 22px; font-size: 70px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.3; text-align: center; white-space: nowrap; }}
.end h2 small {{ display: block; font-size: 46px; font-weight: 600; line-height: 1.5; color: #B9C4B4; }}
.end h2 em {{ font-style: normal; color: #F3C77A; }}
.end p {{ margin-top: 20px; font-size: 36px; color: #B9C4B4; font-weight: 500; line-height: 1.6; text-align: center; }}
.end .dl {{ margin-top: 72px; padding: 30px 56px; border-radius: 70px; background: linear-gradient(180deg, #FF8273 0%, #D8433A 100%);
  color: #fff; font-size: 38px; font-weight: 700; }}
</style></head><body>
<svg id="map" viewBox="0 0 10 10" preserveAspectRatio="xMidYMid slice">
  <rect x="-200" y="-200" width="400" height="400" fill="{cb.XMAS["water"]}"/>
  <g fill="{cb.XMAS["land"]}" stroke="{cb.XMAS["line"]}" stroke-width="1.4" vector-effect="non-scaling-stroke" stroke-linejoin="round">
    {''.join(f'<path d="{p}" vector-effect="non-scaling-stroke"/>' for p in cb.paths)}
  </g>
  <path d="{cb.han_d}" fill="none" stroke="{cb.XMAS["water"]}" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round"/>
  {svg_regions}
</svg>
<div class="shade"></div>
<div class="intro" id="intro">{f'<div class="eyebrow">{V["eyebrow"]}</div>' if V['eyebrow'] else ''}
  <h1><span>{V['h1'][0]}</span><span class="g">{V['h1'][1]}</span></h1></div>
<div class="head" id="head"><div class="n" id="cn"></div><div class="t" id="ct"></div></div>
<div class="foot" id="foot"><div class="d" id="cd"></div><div class="s" id="cs"></div>
  {''.join(f'<div class="srow" id="s{j}"><b>{j + 1}</b><i></i><div><div class="nm"></div><div class="ds"></div></div></div>' for j in range(NSTOP))}<div class="say" id="say"></div></div>
<div class="outro" id="outro"><h2>올겨울 데이트 코스,<span class="g">저장해두고 꺼내보세요</span></h2></div>
<div class="end" id="end"><div class="icon">{cb.L_ICON}</div>
  <div class="pre">다녀온 크리스마스 코스, 오래 꺼내 보려면</div>
  <h2>사진만 올리면 그려지는 <em>커플지도</em></h2>
  <div class="dl">프로필 링크에서 로킷 다운로드 · iOS</div></div>
<script>
const R = {json.dumps(regions)};
const W = 1080, H = 1920;
const clamp = (x, a=0, b=1) => Math.max(a, Math.min(b, x));
const ease = x => x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3) / 2;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, p) => a + (b - a) * p;

// 전체 보기 카메라
const allX0 = Math.min(...R.map(r => r.bbox[0])), allX1 = Math.max(...R.map(r => r.bbox[2]));
const allY0 = Math.min(...R.map(r => r.bbox[1])), allY1 = Math.max(...R.map(r => r.bbox[3]));
const FULL = {{ cx: (allX0 + allX1) / 2, cy: (allY0 + allY1) / 2 - 1.5, vw: (allX1 - allX0) * 1.12 }};
function camFor(r) {{
  const [x0, y0, x1, y1] = r.bbox, rw = x1 - x0, rh = y1 - y0;
  const vw = Math.max(rw / 0.74, rh * W / 600, 9.5);
  const k = W / vw;
  return {{ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 + (H / 2 - 770) / k, vw }};
}}
const CAMS = R.map(camFor);
const STEP_ = {V.get('step', 4.6)};
const T0 = 2.4, STEP = STEP_, TOUT = T0 + STEP * R.length, TEND = TOUT + 2.4;
const DURATION = TEND + 2.4;

function camAt(t) {{
  if (t < T0) return FULL;
  if (t < TOUT) {{
    const i = Math.min(R.length - 1, Math.floor((t - T0) / STEP));
    const s = T0 + STEP * i, from = i === 0 ? FULL : CAMS[i - 1], to = CAMS[i];
    const p = ease(prog(t, s, s + 0.75));
    return {{ cx: lerp(from.cx, to.cx, p), cy: lerp(from.cy, to.cy, p), vw: lerp(from.vw, to.vw, p) }};
  }}
  const p = ease(prog(t, TOUT, TOUT + 0.9)), from = CAMS[R.length - 1];
  const mid = {{ cx: lerp(from.cx, FULL.cx, p), cy: lerp(from.cy, FULL.cy, p), vw: lerp(from.vw, FULL.vw, p) }};
  const q = ease(prog(t, TEND - 0.3, TEND + 0.5));
  const END = {{ cx: FULL.cx, cy: (allY0 + allY1) / 2 + (H / 2 - 470) / (W / FULL.vw), vw: FULL.vw }};
  return {{ cx: lerp(mid.cx, END.cx, q), cy: lerp(mid.cy, END.cy, q), vw: mid.vw }};
}}

function render(t) {{
  const c = camAt(t), vh = c.vw * H / W;
  document.getElementById('map').setAttribute('viewBox', `${{c.cx - c.vw/2}} ${{c.cy - vh/2}} ${{c.vw}} ${{vh}}`);
  R.forEach((r, i) => {{
    const s = T0 + STEP * i;
    const f = ease(prog(t, s + 0.45, s + 0.9));
    // 지나간 마켓은 흐리게, 마지막 전체 보기에서 다시 선명하게
    const cur = Math.min(R.length - 1, Math.floor((t - T0) / STEP));
    const past = t >= T0 && t < TOUT && i < cur ? ease(prog(t, T0 + STEP * cur, T0 + STEP * cur + 0.5)) : 0;
    const back = ease(prog(t, TOUT, TOUT + 0.6));
    const dim = t >= TOUT ? (i < R.length - 1 ? 0.35 + 0.65 * back : 1) : 1 - 0.65 * past;
    document.getElementById('r' + i).setAttribute('opacity', f * dim);
    document.getElementById('o' + i).setAttribute('opacity', ease(prog(t, 0.3, 0.9)) * (1 - f));
  }});
  const intro = document.getElementById('intro');
  const ip = t < 1 ? ease(prog(t, 0.15, 0.7)) : 1 - ease(prog(t, 1.85, 2.25));
  intro.style.opacity = ip; intro.style.transform = `translateY(${{(1 - ease(prog(t, 0.15, 0.7))) * 30}}px)`;

  const head = document.getElementById('head'), foot = document.getElementById('foot');
  if (t >= T0 && t < TOUT) {{
    const i = Math.min(R.length - 1, Math.floor((t - T0) / STEP)), s = T0 + STEP * i;
    const hin = ease(prog(t, s + 0.35, s + 0.7)), fin = ease(prog(t, s + 0.6, s + 0.95));
    const pout = ease(prog(t, s + STEP - 0.25, s + STEP));
    const r = R[i];
    document.getElementById('cn').textContent = `${{i + 1}} / ${{R.length}}`;
    document.getElementById('ct').textContent = r.name;
    document.getElementById('cd').textContent = r.fact ? '' : r.date;
    document.getElementById('cs').textContent = r.fact || r.sub;
    const say = document.getElementById('say');
    if (r.says) {{  // 말하는 자막: 코스를 한 문장씩
      const SAY = (STEP - 0.8 - 0.25) / r.says.length, u = t - s - 0.8;
      const j = Math.max(0, Math.min(r.says.length - 1, Math.floor(u / SAY)));
      const q = u < 0 ? 0 : ease(prog(u - j * SAY, 0, 0.3));
      say.textContent = r.says[j]; say.style.opacity = q; say.style.transform = `translateY(${{(1 - q) * 24}}px)`;
    }} else say.style.opacity = 0;
    for (let j = 0; j < {NSTOP}; j++) {{
      const el = document.getElementById('s' + j), st = r.stops[j];
      el.style.display = r.says ? 'none' : '';  // 말하는 자막일 땐 코스 목록 자리를 비운다
      if (!st || r.says) {{ el.style.opacity = 0; continue; }}
      el.children[1].textContent = st[0]; el.querySelector('.nm').textContent = st[1]; el.querySelector('.ds').textContent = st[2];
      const q = ease(prog(t, s + 0.8 + 0.2 * j, s + 1.15 + 0.2 * j));  // 코스가 한 줄씩 올라온다
      el.style.opacity = q; el.style.transform = `translateY(${{(1 - q) * 30}}px)`;
    }}
    head.style.opacity = hin * (1 - pout); head.style.transform = `translateY(${{(1 - hin) * -24}}px)`;
    foot.style.opacity = fin * (1 - pout); foot.style.transform = `translateY(${{(1 - fin) * 40}}px)`;
  }} else {{ head.style.opacity = 0; foot.style.opacity = 0; }}

  const outro = document.getElementById('outro');
  const op = ease(prog(t, TOUT + 0.6, TOUT + 1.1)) * (1 - ease(prog(t, TEND - 0.3, TEND)));
  outro.style.opacity = op; outro.style.transform = `translateY(${{(1 - op) * 30}}px)`;

  const end = document.getElementById('end');
  const ep = ease(prog(t, TEND - 0.2, TEND + 0.3));
  end.style.opacity = ep;
  // 아이콘은 고정, 문구가 차례로 올라오며 시선을 끈다
  const kids = end.children;
  [[1, 0.1], [2, 0.3], [3, 0.6]].forEach(([k, d]) => {{
    const q = ease(prog(t, TEND + d, TEND + d + 0.5));
    kids[k].style.opacity = q; kids[k].style.transform = `translateY(${{(1 - q) * 36}}px)`;
  }});
  return 'ok';
}}
window.DURATION = DURATION;
render(0);
</script></body></html>'''
open(os.path.join(HERE, V['out']), 'w').write(html)
print(V['out'] + ' written')
