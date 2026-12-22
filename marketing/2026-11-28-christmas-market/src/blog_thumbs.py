"""네이버 블로그 대표사진(검색 썸네일) 네 장을 같은 모양으로 다시 만든다. 1:1, 1080px.

    python3 blog_thumbs.py   # → ../output/blog/thumbs/thumb-{jamsil,courses,day,food}.png

AI 템플릿처럼 보이던 요소(민트 알약 배지, 제목 위 작은 라벨, 진한 그라디언트)를 빼고
실제 장소 사진 위에 제목만 굵게 얹는다. 사진은 모두 위키미디어 공용 (출처는 README '사진 출처').
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..'))  # marketing/
from common import brand, render  # noqa: E402

OUT = os.path.abspath(os.path.join(HERE, '..', 'output', 'blog', 'thumbs'))

# (이름, 사진, 사진 위치(background-position), 제목 두 줄, 아랫줄)
THUMBS = [
    ('jamsil', 'lotte-tower-night.jpg', '50% 30%', ('잠실 크리스마스마켓', '예약 방법 총정리'), '차수별 예약 · 운영시간 · 회전목마'),
    ('courses', 'day-gwanghwamun-market.jpg', '50% 40%', ('크리스마스 데이트 코스', '서울 마켓 5곳'), '근처 밥집 · 카페 · 시간표까지'),
    ('day', 'day-cheonggyecheon.jpg', '45% 50%', ('크리스마스 하루 데이트', '동선 그대로 따라가기'), '뚝섬 노을부터 청계천 야경까지'),
    ('food', 'day-myeongdong-kyoja.jpg', '50% 50%', ('서울 크리스마스', '밥집 12곳'), '광화문 · 명동 · 잠실 · 여의도 · 뚝섬'),
]

# 왼쪽 위 작은 로고: 검색 결과에서 '로킷' 이름이 남게. 배지 없이 아이콘과 글자만.
MARK = f'<div class="mark">{brand.ICON}<span>로킷</span></div>'

sections = ''.join(
    f'<section class="thumb" id="t{name}" style="background-image:url(\'blog/images/{photo}\');background-position:{pos}">'
    f'<div class="shade"></div>{MARK}<div class="txt"><h1>{l1}<br>{l2}</h1><p>{sub}</p></div></section>'
    for name, photo, pos, (l1, l2), sub in THUMBS)

page = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>블로그 썸네일</title>
{brand.css_link(HERE)}<style>
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
body {{ background: #000; font-family: Pretendard, sans-serif; -webkit-font-smoothing: antialiased; letter-spacing: -0.03em; }}
.thumb {{ position: relative; width: 1080px; height: 1080px; overflow: hidden; background-size: cover; margin-bottom: 20px; }}
.shade {{ position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,.45) 52%, rgba(0,0,0,.82) 78%, rgba(0,0,0,.9) 100%); }}
.txt {{ position: absolute; left: 76px; right: 76px; bottom: 78px; color: #fff; text-shadow: 0 2px 4px rgba(0,0,0,.6), 0 4px 28px rgba(0,0,0,.7); }}
.mark {{ position: absolute; left: 70px; top: 64px; display: flex; align-items: center; gap: 12px; color: #fff; font-size: 40px; font-weight: 800;
  filter: drop-shadow(0 2px 10px rgba(0,0,0,.7)); }}
.mark .licon {{ width: 40px; height: 43px; }}
h1 {{ font-size: 100px; font-weight: 800; line-height: 1.16; }}
p {{ margin-top: 26px; font-size: 42px; font-weight: 600; opacity: .92; }}
</style></head><body>{sections}</body></html>'''

html_path = os.path.join(HERE, 'blog_thumbs.html')
open(html_path, 'w', encoding='utf-8').write(page)
render.elements(html_path, (1080, 1080), [(f'#t{n}', os.path.join(OUT, f'thumb-{n}.png')) for n, *_ in THUMBS])
print(OUT)
