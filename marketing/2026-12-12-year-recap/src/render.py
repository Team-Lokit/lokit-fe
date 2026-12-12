"""연말 결산 커플지도 영상 렌더링. 결과물은 ../output/ 에 저장된다.

    python3 render.py reels                   # reel.mp4 + reel_cover.png
    python3 render.py shorts                  # shorts.mp4
    python3 render.py shorts --at 0 6.5 16    # 특정 시점만 output/frames/에 PNG로 (미리보기)

앱 화면(app/shots/)을 다시 찍으려면 app/capture.cjs 맨 위 설명을 본다.
"""
import argparse, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'output')
sys.path.insert(0, os.path.join(HERE, '..', '..'))  # marketing/
from common import render

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('target', choices=['shorts', 'reels'])
    ap.add_argument('--at', nargs='+', type=float, help='이 시점들만 PNG로 저장')
    a = ap.parse_args()

    subprocess.run([sys.executable, os.path.join(HERE, 'build.py')], check=True)
    page = os.path.join(HERE, f'{a.target}.html')
    if a.at:
        render.frames_at(page, a.at, os.path.join(OUT, 'frames'), a.target)
        print(f'{OUT}/frames')
    elif a.target == 'shorts':
        render.video(page, os.path.join(OUT, 'shorts.mp4'))
    else:  # 커버는 12월까지 다 그려진 장면
        render.video(page, os.path.join(OUT, 'reel.mp4'), cover=(15.5, os.path.join(OUT, 'reel_cover.png')))
