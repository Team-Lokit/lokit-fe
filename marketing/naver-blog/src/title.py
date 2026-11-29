"""네이버 블로그 PC 타이틀(대문) 966 x 300 + 모바일 커버 1080 x 1080. 프로필은 앱 로고를 그대로 쓴다.

앱 기본 배경(#0F1014)에 민트 포인트. 앱 아이콘 + LOKIT 워드마크(흰색).
가운데 로고와 문구, 배경은 흐린 서울 지도 선. 두 이미지가 같은 구성이다.
지도·사진 함수는 크리스마스 마켓 캐러셀(build.py)의 것을 그대로 쓴다.

    python3 title.py   # → ../output/title.png, mobile-cover.png
"""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
MKT = os.path.join(HERE, '..', '..')  # marketing/
XMAS = os.path.join(MKT, '2026-11-28-christmas-market', 'src')
sys.path.insert(0, XMAS)
sys.path.insert(0, MKT)
import build as b  # noqa: E402  (import 시 캐러셀 carousel.html을 다시 만든다. 내용은 같다)
from common import brand, render  # noqa: E402

W, H = 966, 300
OUT = os.path.abspath(os.path.join(HERE, '..', 'output', 'title.png'))
COVER = os.path.abspath(os.path.join(HERE, '..', 'output', 'mobile-cover.png'))
INK = '#F2F2F3'  # 글자·워드마크 색
TILE = '#1E1F24'  # 아이콘 바탕 (앱 아이콘과 같게)
ICON = open(os.path.join(MKT, 'common', 'brand', 'icon.svg')).read()
LOGO = open(os.path.join(MKT, 'common', 'brand', 'logo.svg')).read().replace('fill="white"', f'fill="{INK}"')

page = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>로킷 블로그 타이틀</title>
{brand.css_link(HERE)}<style>
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
body {{ background: #fff; font-family: Pretendard, sans-serif; -webkit-font-smoothing: antialiased; letter-spacing: -0.02em; }}
/* 앱 기본 배경(#0F1014)에 민트 빛 번짐만 살짝. 밝은 민트 배경은 눈이 아파서 쓰지 않는다 */
.dark {{ background: radial-gradient(60% 90% at 78% 50%, rgba(110,234,228,.16) 0%, rgba(110,234,228,0) 70%), #0F1014; }}
.title {{ position: relative; width: {W}px; height: {H}px; overflow: hidden; color: {INK}; }}
.brand {{ display: flex; align-items: center; gap: 16px; margin-bottom: 26px; }}
.icon {{ width: 68px; height: 68px; border-radius: 18px; background: {TILE}; box-shadow: 0 0 0 1px rgba(226,230,255,.12) inset; display: grid; place-items: center; }}
.icon svg {{ width: 34px; height: 36px; }}
.logo svg {{ width: auto; height: 34px; display: block; }}
.msg {{ font-size: 30px; font-weight: 700; line-height: 1.4; }}
/* 모바일 커버 1080x1080. 네이버 앱은 이미지를 세로 높이에 맞춰 넣고(양옆 약 65px씩 잘림),
   아래 절반(y 약 510~)에 블로그 이름·방문자 수·프로필을, 맨 위(y ~200)에 상태바·메뉴 아이콘을 얹는다.
   그래서 로고·문구는 y 215~400 띠에만 두고, 아래는 글자가 잘 읽히게 흐린 지도 선만 깐다. */
.cover {{ position: relative; width: 1080px; height: 1080px; overflow: hidden; color: {INK}; }}
.cover .brand {{ position: absolute; top: 215px; left: 0; right: 0; justify-content: center; margin: 0; gap: 22px; }}
.cover .icon {{ width: 84px; height: 84px; border-radius: 23px; }}
.cover .icon svg {{ width: 42px; height: 45px; }}
.cover .logo svg {{ height: 42px; }}
.cover .msg {{ position: absolute; top: 335px; left: 0; right: 0; text-align: center; font-size: 42px; }}
.covermap {{ position: absolute; left: 0; right: 0; bottom: 0; height: 640px; opacity: .45;
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 35%); mask-image: linear-gradient(180deg, transparent 0%, #000 35%); }}
.map {{ position: absolute; inset: 0; width: 100%; height: 100%; }}
/* PC 타이틀: 모바일 커버와 같은 구성. 가운데 로고+문구, 배경은 흐린 지도 선 */
.title .tbox {{ position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }}
.title .brand {{ margin-bottom: 22px; }}
.title .msg {{ font-size: 28px; }}
.tmap {{ height: {H}px; opacity: .35; -webkit-mask-image: radial-gradient(70% 90% at 50% 50%, transparent 25%, #000 75%);
  mask-image: radial-gradient(70% 90% at 50% 50%, transparent 25%, #000 75%); }}
</style></head><body>
<section class="title dark">
  <div class="covermap tmap">{b.map_svg(*b.w(126.99, 37.545), 34, W, H, 12, show_labels=False)[0]}</div>
  <div class="tbox">
    <div class="brand"><div class="icon">{ICON}</div><div class="logo">{LOGO}</div></div>
    <div class="msg">사진만 올리면 그려지는 커플지도</div>
  </div>
</section>
<section class="cover dark">
  <div class="covermap">{b.map_svg(*b.w(126.99, 37.53), 40, 1080, 640, 12, show_labels=False)[0]}</div>
  <div class="brand"><div class="icon">{ICON}</div><div class="logo">{LOGO}</div></div>
  <div class="msg">사진만 올리면 그려지는 커플지도</div>
</section>
</body></html>'''

html_path = os.path.join(HERE, 'title.html')
open(html_path, 'w').write(page)
render.elements(html_path, (W, H), [('section.title', OUT), ('section.cover', COVER)])
print(OUT)
print(COVER)
