"""크리스마스 마켓 콘텐츠 렌더링. 결과물은 ../output/ 에 저장된다.

    python3 render.py carousel                # slide1~7.png
    python3 render.py reels                   # reel.mp4 + reel_cover.png
    python3 render.py shorts                  # shorts.mp4
    python3 render.py shorts --at 0 4.5 20    # 특정 시점만 output/frames/에 PNG로 (미리보기)
    python3 render.py shorts-sameday          # shorts_sameday.mp4 (예약 없이 가는 당일 코스 3곳)
    python3 render.py shorts-casual           # shorts_casual.mp4 (같은 코스, 애인에게 말하는 반말)
    python3 render.py shorts-day              # shorts_day.mp4 (하루 동선: 앱 지도에 커플 시점 사진이 그려진다)
    python3 render.py blog                    # output/blog/ (네이버 블로그 붙여 넣기 페이지 + 사진)
"""
import argparse, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'output')
sys.path.insert(0, os.path.join(HERE, '..', '..'))  # marketing/
from common import render


def run(script, *args):
    subprocess.run([sys.executable, os.path.join(HERE, script), *args], check=True)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('target', choices=['carousel', 'shorts', 'reels', 'blog', 'shorts-sameday', 'shorts-casual', 'shorts-day'])
    ap.add_argument('--at', nargs='+', type=float, help='이 시점들만 PNG로 저장')
    a = ap.parse_args()

    if a.target == 'carousel':
        run('build.py')
        render.elements(os.path.join(HERE, 'carousel.html'), (1080, 1350),
                        [(f'section.slide:nth-of-type({i})', os.path.join(OUT, f'slide{i}.png')) for i in range(1, 8)])
        print(f'{OUT}/slide1~7.png')
        sys.exit()

    if a.target == 'blog':
        run('blog_thumb.py')  # 대표사진
        run('blog_app.py')    # 로킷 앱 화면 예시
        run('blog_html.py')   # 붙여 넣기 페이지 + 사진 모으기
        print(f'{OUT}/blog/jamsil.html')
        sys.exit()

    if a.target == 'shorts-day':  # 앱 캡처는 app_course/capture_day.cjs 로 미리 찍어 둔다
        page = os.path.join(HERE, 'app_course', 'day.html')
        render.frames_at(page + '?thumb', [0], OUT, 'thumb_day')  # 썸네일: 동선이 다 그려진 지도 + 첫 장 문구
        os.replace(os.path.join(OUT, 'thumb_day_0.png'), os.path.join(OUT, 'thumb_day.png'))
        if a.at:
            render.frames_at(page, a.at, os.path.join(OUT, 'frames'), 'day')
            print(f'{OUT}/frames')
        else:
            render.video(page, os.path.join(OUT, 'shorts_day.mp4'))
        sys.exit()

    if a.target in ('shorts-sameday', 'shorts-casual'):
        v = a.target.split('-')[1]
        run('reel/reel_build.py', v)
        run('reel/make_variants.py', v)
        page = os.path.join(HERE, 'reel', f'shorts_{v}.html')
        if a.at:
            render.frames_at(page, a.at, os.path.join(OUT, 'frames'), v)
            print(f'{OUT}/frames')
        else:
            render.video(page, os.path.join(OUT, f'shorts_{v}.mp4'))
        sys.exit()

    run('reel/reel_build.py')
    run('reel/make_variants.py')
    page = os.path.join(HERE, 'reel', f'{a.target}.html')
    if a.at:
        render.frames_at(page, a.at, os.path.join(OUT, 'frames'), a.target)
        print(f'{OUT}/frames')
    elif a.target == 'shorts':
        render.video(page, os.path.join(OUT, 'shorts.mp4'))
    else:  # 커버는 2초 지점: 제목이 다 보이는 장면
        render.video(page, os.path.join(OUT, 'reel.mp4'), cover=(2.0, os.path.join(OUT, 'reel_cover.png')))
