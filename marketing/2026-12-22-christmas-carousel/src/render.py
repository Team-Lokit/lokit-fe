"""크리스마스 커플지도 캐러셀 → output/slide1~6.png (1080x1350)

    python3 render.py

앱 화면은 app/capture.cjs 로 미리 찍어 app/shots/ 에 둔다 (README 참고).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..'))
from common import render  # noqa: E402

OUT = os.path.join(HERE, '..', 'output')
N = 6

render.elements(os.path.join(HERE, 'carousel.html'), (1080, 1350),
                [(f'section.slide:nth-of-type({i})', os.path.join(OUT, f'slide{i}.png')) for i in range(1, N + 1)])
print(f'{os.path.normpath(OUT)}/slide1~{N}.png')
