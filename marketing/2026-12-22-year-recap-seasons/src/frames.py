"""계절 커플지도 Shorts 화면 한 장의 HTML (preview.py, video.py 공용).

배경은 develop 앱 캡처(app/shots_ui/*.png, 앱 UI 그대로), 그 위에 제목·자막·로고만 얹는다.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..'))  # marketing/
from common import brand, render  # noqa: E402,F401

JUA = 'fonts/Jua-Regular.ttf'  # 주아 (SIL OFL, fonts/OFL-Jua.txt)
MARK = f'<div class="mark">{brand.ICON}<span>로킷</span></div>'

# 자막 위치: low(아래, 탭바 위) / top hi(업로드 화면 흐린 띠) / top mid(헤더 아래)
POS = {'low': 'low', 'hi': 'top hi', 'mid': 'top mid', 'nat': 'top nat'}


def section(name, bg, cap='', pos='low', kind=''):
    """kind: title(첫 장, 로고 없음) / final(끝 장) / tap('+' 누르는 표시, 로고 없음) / bare(로고 없음) / ''(로고 있음)."""
    inner = ''
    if kind == 'title':
        inner += '<div class="title talk">1년 치 데이트 사진을<br><span class="m">지도에 다 올려봤더니…</span></div>'
    elif kind == 'final':
        inner += ('<div class="title talk end">사진만 올리면<br><span class="m">동네마다 알아서 그려줘</span></div>'
                  '<div class="store">앱스토어에서 ‘로킷’ 검색해 봐 <span class="emo">🤍</span></div>')
    elif kind == 'final-top':  # 지도를 가리지 않는 끝 장면: 헤더 아래에 문구, 어둡게 하지 않음
        inner += ('<div class="title talk endtop">사진만 올리면<br><span class="m">동네마다 알아서 그려줘</span></div>'
                  '<div class="store low">앱스토어에서 ‘로킷’ 검색해 봐 <span class="emo">🤍</span></div>')
    elif kind == 'final-nat':  # 전국 지도 끝 장면: 사진 없는 가운데 땅 위에 문구
        inner += ('<div class="title talk endnat">사진만 올리면<br><span class="m">동네마다 알아서 그려줘</span></div>'
                  '<div class="store nat">앱스토어에서 ‘로킷’ 검색해 봐 <span class="emo">🤍</span></div>')
    elif kind == 'tap':
        inner += '<div class="tap"></div>'
    elif kind != 'bare':
        inner += MARK
    if cap:
        inner += f'<div class="cap {POS[pos]}">{cap}</div>'
    dim = ' on' if kind in ('title', 'final') else ''
    style = f' style="background-image:url(app/shots_ui/{bg}.png)"' if bg else ''  # bg 없음 = 투명 (영상 위에 얹는 자막)
    return (f'<section class="f" id="p{name}"{style}>'
            f'<div class="dim{dim}"></div>{inner}</section>')


def page(sections, title, transparent=False):
    body_bg = 'transparent' if transparent else '#000'
    return f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>{title}</title>
{brand.css_link(HERE)}<style>
@font-face {{ font-family: Jua; src: url('{JUA}'); }}
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
body {{ background: {body_bg}; font-family: Pretendard, sans-serif; -webkit-font-smoothing: antialiased; letter-spacing: -0.02em; }}
.f {{ position: relative; width: 1080px; height: 1920px; overflow: hidden; background-size: 1080px 1920px; margin-bottom: 20px; }}
.dim {{ position: absolute; inset: 0; }}
.dim.on {{ background: radial-gradient(ellipse 120% 40% at 50% 47%, rgba(0,0,0,.72), rgba(0,0,0,.35)); }}
.title {{ position: absolute; left: 0; right: 0; top: 760px; text-align: center; color: #fff; font-weight: 800; }}
.title.end {{ top: 700px; }}
.title.endtop {{ top: 290px; font-size: 84px; }}
.title.endnat {{ top: 700px; font-size: 84px; }}
.store.nat {{ top: 940px; }}
.store.low {{ top: auto; bottom: 520px; }}
.title.talk {{ font-family: Jua, sans-serif; font-weight: 400; font-size: 96px; line-height: 1.25; -webkit-text-stroke: 14px #000; paint-order: stroke fill; text-shadow: none; }}
.title.talk .m {{ color: #6EEAE4; }}
.t1 {{ font-size: 96px; }}
.t2 {{ font-size: 112px; color: #6EEAE4; margin-top: 10px; }}
.title div {{ text-shadow: 0 4px 24px rgba(0,0,0,.6); }}
.mark {{ position: absolute; left: 52px; top: 300px; display: flex; align-items: center; gap: 12px; color: #fff; font-size: 44px; font-weight: 800;
  filter: drop-shadow(0 2px 10px rgba(0,0,0,.8)); }}
.mark .licon {{ width: 44px; height: 47px; }}
.mark.big {{ left: 50%; top: 1070px; transform: translateX(-50%); font-size: 52px; }}
.mark.big .licon {{ width: 54px; height: 58px; }}
.store {{ position: absolute; left: 0; right: 0; top: 1000px; text-align: center; color: #fff; font-family: Jua, sans-serif; font-size: 64px;
  -webkit-text-stroke: 11px #000; paint-order: stroke fill; }}
.emo {{ font-family: 'Apple Color Emoji'; -webkit-text-stroke: 0; }}
.cap {{ position: absolute; left: 60px; right: 60px; text-align: center; font-family: Jua, sans-serif; font-size: 76px; line-height: 1.25; color: #fff;
  -webkit-text-stroke: 12px #000; paint-order: stroke fill; }}
.cap.low {{ bottom: 560px; }}
.cap.top {{ top: 250px; }}
.cap.top.hi {{ top: 200px; }}
.cap.top.mid {{ top: 400px; }}
.cap.top.nat {{ top: 720px; }}
.tap {{ position: absolute; left: 918px; top: 1673px; width: 120px; height: 120px; border-radius: 50%;
  background: rgba(255,255,255,.35); box-shadow: 0 0 0 10px rgba(255,255,255,.25); }}
</style></head><body>{''.join(sections)}</body></html>'''


def render_frames(sections, names, out_dir, html_name, title):
    html_path = os.path.join(HERE, html_name)
    open(html_path, 'w', encoding='utf-8').write(page(sections, title))
    os.makedirs(out_dir, exist_ok=True)
    outs = [os.path.join(out_dir, f'{n}.png') for n in names]
    render.elements(html_path, (1080, 1920), [(f'#p{n}', o) for n, o in zip(names, outs)])
    return outs
