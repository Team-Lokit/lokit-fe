"""연말 결산 커플지도 영상 (1080x1920) HTML 생성기. reels.html, shorts.html 을 만든다 (내용은 같다).

실제 앱의 지도(app/shots/00~12.png, app/capture.cjs 로 찍음. 앱 UI 는 숨기고 지도만)를 화면 전체에 깔고,
1월부터 12월까지 사진이 한 시·도씩 늘어나는 모습을 차례로 보여준다. 단계 데이터는 steps.json.
render(t) 로 t초 시점 화면을 그린다 (common/render.py 가 프레임을 찍어 MP4 로 묶는다).

구성은 유튜브 '커플지도' 검색 상위 쇼츠들의 틀을 따랐다: 큰 제목은 끝까지 고정, 지도 아래에 한 줄 자막(CAPS)이
3초씩 바뀐다. 자막은 상자 없이 흰 글자에 검은 테두리만 두고, 말하는 느낌의 글꼴(주아, fonts/Jua-Regular.ttf, SIL OFL)을 쓴다.
달·장소 표시는 시선이 흩어져서 넣지 않는다 (steps.json 의 month·label 은 기록용). 영상 안에는 앱 홍보 문구와 사진 출처를 넣지 않는다 (설명란·댓글에 쓴다).

배치는 두 채널에 같이 맞췄다: 제목 272~435px, 사진이 그려지는 범위 470~1360px, 자막 1362~1428px
(유튜브는 위 240px·아래 1435px 부터, 릴스 그리드는 270px 위가 가려진다).
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..'))  # marketing/
from common import brand

STEPS = json.load(open(os.path.join(HERE, 'steps.json'), encoding='utf-8'))
# 한 줄 자막: 첫 문장은 달이 시작되기 전(첫 화면), 그 뒤로 석 달(3초)에 하나씩, 마지막은 12월까지 그려진 지도에서 쓴다
CAPS = ["2026년 어떻게 보냈나 보자", "새해부터 속초 갔네", "날 풀리니까 점점 멀리 가네", "여름엔 부산 찍고 제주까지",
        "가을 겨울에도 계속 다녔네", "이게 다 1년 치 데이트"]

PAGE = '''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>로킷 연말 결산 __NAME__</title>
__BRAND__<style>
@font-face { font-family: Cap; src: url(fonts/Jua-Regular.ttf); }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { width: 1080px; height: 1920px; overflow: hidden; background: #000; color: #fff;
  font-family: Pretendard, sans-serif; letter-spacing: -0.02em; }
.map { position: absolute; inset: 0; width: 1080px; height: 1920px; }
.shade { position: absolute; left: 0; right: 0; top: 0; height: 540px;
  background: linear-gradient(180deg, rgba(0,0,0,.82) 0%, rgba(0,0,0,.7) 62%, rgba(0,0,0,0) 100%); }
.title { position: absolute; left: 0; right: 0; top: 272px; text-align: center; font-size: 68px; font-weight: 800;
  line-height: 1.2; letter-spacing: -0.03em; white-space: nowrap; }
.title em { font-style: normal; color: #6EEAE4; }
.cap { position: absolute; left: 0; right: 0; top: 1362px; text-align: center; font-family: Cap, Pretendard, sans-serif;
  font-size: 60px; font-weight: 400; line-height: 66px; letter-spacing: 0; white-space: nowrap;
  -webkit-text-stroke: 8px #000; paint-order: stroke fill; }
</style></head><body>
__IMGS__
<div class="shade"></div>
<div class="title">1년 동안 데이트한 커플의<br><em>커플지도 엿보기</em></div>
<div class="cap" id="cap"></div>
<script>
const S = __STEPS__, CAPS = __CAPS__;
const N = S.length;
// T0 달 시작, TM 12월 끝, TH 다 그려진 지도를 보여준 뒤, TL 첫 화면으로 돌아옴
const T0 = 2.2, STEP = 1.0, TM = T0 + STEP * N, TH = TM + 3.0, TL = TH + 0.6;
window.DURATION = TL + 0.1;
const clamp = (x) => Math.max(0, Math.min(1, x));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = (p) => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const $ = (id) => document.getElementById(id);
const imgs = [...document.querySelectorAll('.map')];
function render(t) {
  const z = ease(prog(t, TH, TL));                      // 끝에서 첫 화면으로 돌아가는 구간
  // 지도: k번째 화면이 자기 달이 시작될 때 0.35초 동안 겹쳐 나타난다
  imgs.forEach((im, k) => {
    im.style.opacity = k === 0 ? 1 : ease(prog(t, T0 + STEP * (k - 1), T0 + STEP * (k - 1) + 0.35)) * (1 - z);
  });
  // 한 줄 자막: 첫 문장은 달이 시작되기 전(과 돌아온 뒤), 그 뒤로 석 달에 하나, 다 그려지면 마지막 문장
  const G = (TM - T0) / (CAPS.length - 2);
  const ci = t < T0 || z > 0.5 ? 0 : Math.min(CAPS.length - 1, 1 + Math.floor((t - T0) / G));
  const ct = t - (T0 + G * (ci - 1));
  $('cap').textContent = CAPS[ci];
  $('cap').style.opacity = ci === 0 ? (t < T0 ? 1 - ease(prog(t, T0 - 0.2, T0)) : (z - 0.5) * 2)
    : ease(prog(ct, 0, 0.2)) * (ci < CAPS.length - 1 ? 1 - ease(prog(ct, G - 0.15, G)) : 1 - z * 2);
}
render(0);
</script></body></html>'''

imgs = ''.join(f'<img class="map" src="app/shots/{k:02d}.png" alt="">' for k in range(len(STEPS) + 1))
for name in ('reels', 'shorts'):
    html = (PAGE.replace('__NAME__', name).replace('__BRAND__', brand.css_link(HERE)).replace('__IMGS__', imgs)
            .replace('__CAPS__', json.dumps(CAPS, ensure_ascii=False))
            .replace('__STEPS__', json.dumps(STEPS, ensure_ascii=False)))
    open(os.path.join(HERE, f'{name}.html'), 'w', encoding='utf-8').write(html)
    print(f'{name}.html written')
