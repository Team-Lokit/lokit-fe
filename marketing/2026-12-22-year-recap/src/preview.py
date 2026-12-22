"""계절 커플지도 Shorts 미리보기 스틸 (전체 렌더 전 확인용).

    python3 preview.py   # → ../output/preview/1-title.png ~ 7-final.png, ../output/preview/strip.png
"""
import os
import subprocess

from frames import HERE, render_frames, section

OUT = os.path.abspath(os.path.join(HERE, '..', 'output', 'preview'))

# (파일 이름, 배경 캡처(app/shots_ui), 자막, 자막 위치, 장면 종류)
# 0초는 완성 지도 → 실제 업로드 화면 → 첫 동네 → 계절별로 쌓임 → 줌아웃한 전체 지도(훅의 답) → 끝 장면.
# develop은 사진을 한 번에 1장씩 고르므로 '한꺼번에 올린다'는 말은 쓰지 않는다.
FRAMES = [
    ('1-title', '4-winter', '', 'low', 'title'),
    ('2-upload', 'upload-note', '사진만 올리면<br>위치는 알아서 찾아주더라', 'hi', 'bare'),
    ('3-first', '0-first', '찍은 동네에<br>사진이 딱 그려지는 거야', 'mid', 'bare'),
    ('4-spring', '1-spring', '봄엔 역시 남산 벚꽃길이지~', 'low', ''),
    ('5-fall', '3-fall', '중간에 싸운 날도 있다?<br>한번 찾아봐', 'low', ''),
    ('6-answer', 'zoom10.6', '1년 치 다 올렸더니<br>서울에 우리 지도가 생겼어', 'mid', 'bare'),
    ('6b-answer', 'zoom10.6', '동네 26곳, 사진 214장<br>전부 이렇게 남았어', 'mid', 'bare'),
    ('7-final', 'zoom10.6', '', 'low', 'final'),
    ('7b-final', 'zoom10.6', '', 'low', 'final-top'),
    ('8-nat-answer', 'nat-6', '1년 치 다 올렸더니<br>우리 여기까지 갔더라', 'nat', 'bare'),
    ('9-nat-final', 'nat-6', '', 'low', 'final-nat'),
]

outs = render_frames([section(*f) for f in FRAMES], [f[0] for f in FRAMES], OUT, 'preview.html', '계절 지도 미리보기')
args = sum((['-i', o] for o in outs), [])
filt = ''.join(f'[{i}]scale=360:-1[v{i}];' for i in range(len(outs))) + ''.join(f'[v{i}]' for i in range(len(outs))) + f'hstack={len(outs)}'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *args, '-filter_complex', filt, os.path.join(OUT, 'strip.png')], check=True)
print(os.path.join(OUT, 'strip.png'))
