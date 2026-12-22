"""네이버 블로그 4편(크리스마스 밥집) 대표사진. 서울의 크리스마스 장식 가게 사진(CC0) 위에 제목. 1:1.

    python3 blog_thumb_food.py   # → blog/images/thumb-food.png
"""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..'))  # marketing/
from common import brand, render  # noqa: E402

OUT = os.path.join(HERE, 'blog', 'images', 'thumb-food.png')

page = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>밥집 썸네일</title>
{brand.css_link(HERE)}<style>
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
body {{ background: #000; font-family: Pretendard, sans-serif; -webkit-font-smoothing: antialiased; letter-spacing: -0.03em; }}
.thumb {{ position: relative; width: 1080px; height: 1080px; overflow: hidden;
  background: url('blog/images/day-ornaments.jpg') center 60% / cover no-repeat, #1A0F0F; }}
.shade {{ position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(12,8,8,.93) 0%, rgba(12,8,8,.6) 42%, rgba(12,8,8,.1) 64%, rgba(12,8,8,.2) 80%, rgba(12,8,8,.8) 100%); }}
.txt {{ position: absolute; left: 84px; top: 92px; color: #fff; }}
.year {{ font-size: 40px; font-weight: 700; color: #6EEAE4; margin-bottom: 18px; }}
h1 {{ font-size: 112px; font-weight: 800; line-height: 1.16; }}
h1 .g {{ color: #F2C66D; }}
.badge {{ position: absolute; left: 84px; bottom: 84px; padding: 22px 34px; border-radius: 60px;
  background: #6EEAE4; color: #0B1020; font-size: 44px; font-weight: 800; }}
</style></head><body>
<section class="thumb"><div class="shade"></div>
  <div class="txt"><div class="year">2026 크리스마스</div><h1>서울 마켓 근처<br><span class="g">밥집 12곳</span></h1></div>
  <div class="badge">광화문 · 명동 · 잠실 · 여의도 · 뚝섬</div>
</section></body></html>'''

html_path = os.path.join(HERE, 'blog_thumb_food.html')
open(html_path, 'w').write(page)
render.elements(html_path, (1080, 1080), [('section.thumb', OUT)])
print(OUT)
