"""블로그용 로킷 앱 화면 예시 이미지: 송파구(잠실)가 사진으로 채워진 커플지도.

캐러셀(build.py)의 지도·폰 목업 함수를 그대로 쓴다. 사진은 src/blog/images/의 저작권 프리 사진.

    python3 blog_app.py   # → ../output/blog/lokit-app-jamsil.png  (보통은 render.py blog로 같이 만든다)
"""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', '..'))  # marketing/
import build as b  # noqa: E402  (import 시 carousel.html을 다시 만든다. 내용은 같다)
from common import brand, render  # noqa: E402

PHOTO = "url('blog/images/carousel.jpg') center/cover"
OUT = os.path.join(HERE, '..', 'output', 'blog', 'lokit-app-jamsil.png')
SH = 1230  # 폰 화면 높이

# 송파구 전체를 사진으로 채우고, 주변 구 이름이 보이게 조금 넓게
g = b.SGG['11710']
cx, cy = b.w(127.09, 37.522)
vw = 16  # 화면 가로에 담을 거리(km)

_, t = b.map_svg(cx, cy, vw, b.SW, SH, 26)
region, box = b.region_photo(g, t, PHOTO, None, stroke=4)
inner, _ = b.map_svg(cx, cy, vw, b.SW, SH, 26, hide=[box], top_clear=230, bottom_clear=160)

page = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>로킷 앱 화면 예시</title>
{brand.css_link(HERE)}<style>{open(os.path.join(HERE, 'style.css')).read()}
.app {{ width: 1080px; height: 1350px; }}</style></head><body>
<section class="slide app"><div class="snow">{b.snow(3, 40)}</div>
{b.phone(inner + region, 60, SH, place='서울특별시', count=1, show_bottom=True)}
</section></body></html>'''

html_path = os.path.join(HERE, 'blog_app.html')
open(html_path, 'w').write(page)
render.elements(html_path, (1080, 1350), [('section.app', os.path.abspath(OUT))])
print(os.path.abspath(OUT))
