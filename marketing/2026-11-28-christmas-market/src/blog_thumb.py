"""네이버 블로그 대표사진(검색 썸네일): 롯데월드타워 야경 위에 제목. 1:1.

    python3 blog_thumb.py   # → ../output/blog/thumb-jamsil.png  (보통은 render.py blog로 같이 만든다)
"""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..'))  # marketing/
from common import brand, render  # noqa: E402

OUT = os.path.abspath(os.path.join(HERE, '..', 'output', 'blog', 'thumb-jamsil.png'))

page = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>잠실 썸네일</title>
{brand.css_link(HERE)}<style>
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
body {{ background: #000; font-family: Pretendard, sans-serif; -webkit-font-smoothing: antialiased; letter-spacing: -0.03em; }}
.thumb {{ position: relative; width: 1080px; height: 1080px; overflow: hidden;
  background: url('blog/images/lotte-tower-night.jpg') 70% 8% / 1080px auto no-repeat, #0F1730; }}
.shade {{ position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(8,12,28,.92) 0%, rgba(8,12,28,.55) 38%, rgba(8,12,28,0) 58%, rgba(8,12,28,.15) 80%, rgba(8,12,28,.75) 100%); }}
.txt {{ position: absolute; left: 84px; top: 92px; color: #fff; }}
.year {{ font-size: 40px; font-weight: 700; color: #6EEAE4; margin-bottom: 18px; }}
h1 {{ font-size: 104px; font-weight: 800; line-height: 1.18; }}
h1 .g {{ color: #C9CCD6; font-weight: 700; }}
.badge {{ position: absolute; left: 84px; bottom: 84px; padding: 22px 34px; border-radius: 60px;
  background: #6EEAE4; color: #0B1020; font-size: 44px; font-weight: 800; }}
</style></head><body>
<section class="thumb"><div class="shade"></div>
  <div class="txt"><div class="year">2026</div><h1>잠실 크리스마스마켓<br><span class="g">예약 총정리</span></h1></div>
  <div class="badge">3차 예약 12/7 (월) 오후 2시</div>
</section></body></html>'''

html_path = os.path.join(HERE, 'blog_thumb.html')
open(html_path, 'w').write(page)
render.elements(html_path, (1080, 1080), [('section.thumb', OUT)])
print(OUT)
