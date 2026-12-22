"""계절 커플지도 Shorts: 앱을 실제로 쓰는 화면 녹화를 배속으로 이어 붙이고 자막을 얹는다 (1080x1920, 30fps).

    cd app && node record.cjs     # 녹화 → app/rec/flow1..2, app/rec/zoom, app/rec/map
    python3 video.py              # → ../output/shorts_2026-12-22.mp4

흐름: 완성 지도(제목) → 첫 사진: '+' → '갤러리에서 선택' → 위치 자동 → '→' → 지도에 동네가 서서히 그려짐
      → 둘째 사진은 1.5배 → 나머지는 지도에 쌓이는 모습만 1.8배
      → 전국으로 줌아웃(여행지가 처음 보임, 훅의 답) → 끝 장면 → 첫 장면. 장면이 바뀌는 곳은 서서히 넘긴다.
소리는 무음 트랙만 넣는다 (음악은 YouTube 앱에서 고른다).
"""
import json
import os
import shutil
import subprocess

from PIL import Image, ImageStat

from frames import HERE, page, section

REC = os.path.join(HERE, 'app', 'rec')
OUT = os.path.abspath(os.path.join(HERE, '..', 'output'))
WORK = os.path.join(OUT, 'video_work')

UPLOADS = json.load(open(os.path.join(HERE, 'app', 'uploads.json')))
STEP_SEASON = {s['name']: s['season'] for s in json.load(open(os.path.join(HERE, 'app', 'steps.json')))['states']}
FLOWS = len([d for d in os.listdir(REC) if d.startswith('flow')])

CAPTIONS = {  # 자막 id: (문구, 위치)
    'upload': ('사진만 올리면<br>위치는 알아서 찾아주더라', 'hi'),
    'first': ('찍은 동네에<br>사진이 딱 그려지는 거야', 'mid'),
    '1-spring': ('봄엔 역시 남산 벚꽃길이지~', 'low'),
    '2-summer': ('여름은 무조건 한강이지', 'low'),
    '3-fall': ('중간에 싸운 날도 있다?<br>한번 찾아봐', 'low'),
    '4-winter': ('겨울엔 트리 앞에서<br>한 장은 국룰이지', 'low'),
    'answer': ('1년 치 다 올렸더니<br>우리 여기까지 갔더라', 'nat'),
}
# 천천히: 사용자가 따라올 수 있게 첫 사진은 제 속도, 둘째는 1.5배, 나머지 반영은 1.8배.
FLOW_SPEED = {1: 1.0, 2: 1.5}
REVEAL_SPEED = {1: 1.0, 2: 1.0}
FAST = 1.8  # 3장째부터 지도 반영 배속 (반영되는 부분만 잘라 쓴다)
FAST_WINDOW = (0.4, 1.1)  # 끌었다 놓은 뒤 이 구간(초)에 앱이 새 데이터를 받아 서서히 그린다
ZOOM_SPEED = 2.0  # 서울 → 전국 줌아웃 배속 (가운데 회색 구간이 길어 빠르게)
FADE = 0.3  # 장면이 바뀌는 곳(첫 장면→앱, 기록 화면→지도)은 이만큼 겹쳐 넘긴다

def log(name):
    return json.load(open(os.path.join(REC, name, 'log.json')))


def mark(lg, label):
    return next(m['t'] for m in lg['marks'] if m['label'] == label)


def clip(name, a, b, speed, skip_dark=False):
    """녹화 name의 a~b초를 speed배로: [(프레임 경로, 길이)]. skip_dark면 화면 전환 중 검은 프레임은 거의 건너뛴다."""
    lg = log(name)
    ts = lg['frames']
    start = max([i for i, t in enumerate(ts) if t <= a] or [0])
    out = []
    for i in range(start, len(ts)):
        t0 = max(ts[i], a)
        t1 = min(ts[i + 1] if i + 1 < len(ts) else b, b)
        if t0 >= b:
            break
        if t1 <= t0:
            continue
        p = os.path.join(REC, name, 'frames', f'{i:05d}.jpg')
        d = (t1 - t0) / speed
        if skip_dark and ImageStat.Stat(Image.open(p).convert('L').resize((54, 96))).mean[0] < 14:
            continue  # 화면 전환 중 검은 프레임은 뺀다
        out.append((p, d))
    return out


def season_of(k):  # k장째 사진의 계절 자막
    return 'first' if k == 1 else STEP_SEASON[UPLOADS[k - 1]['name']]


shutil.rmtree(WORK, ignore_errors=True)
os.makedirs(os.path.join(WORK, 'fade'))


def fade(pa, pb, dur=FADE, n=9):
    """pa에서 pb로 서서히 넘어가는 프레임 n장."""
    a, b = Image.open(pa).convert('RGB'), Image.open(pb).convert('RGB')
    out = []
    for i in range(1, n + 1):
        p = os.path.join(WORK, 'fade', f'{os.path.basename(os.path.dirname(os.path.dirname(pb)))}_{os.path.basename(pb)}_{i}.jpg')
        Image.blend(a, b, i / (n + 1)).save(p, quality=92)
        out.append((p, dur / n))
    return out


m = log('map')
last_frame = os.path.join(REC, 'map', 'frames', f'{len(m["frames"]) - 1:05d}.jpg')
pieces = []  # (프레임 목록, 자막 id 또는 None, 앞 장면에서 서서히 넘어올지)
pieces.append(([(last_frame, 2.0)], 'title', False))
for k in range(1, len(UPLOADS) + 1):
    r = mark(m, f'r{k}')
    if k <= FLOWS:
        f = log(f'flow{k}')
        sp = FLOW_SPEED[k]
        plus, gallery, note, send = (mark(f, x) for x in ('plus', 'gallery', 'note', 'send'))
        # 기록 화면에서 기다린 시간(테스트 브라우저가 화면을 그리는 시간)은 잘라 낸다
        dwell = 2.4 if k == 1 else 1.6
        if k == 1:  # '+' → 시트 → '갤러리에서 선택'까지는 자막 없이
            pieces.append((clip('flow1', plus - 0.6, note, sp, True), None, True))
            pieces.append((clip('flow1', note, note + dwell, sp, True) + clip('flow1', send - 0.3, send + 0.12, sp, True), 'upload', False))
        else:
            pieces.append((clip(f'flow{k}', plus - 0.3, note + dwell, sp, True) + clip(f'flow{k}', send - 0.25, send + 0.12, sp, True),
                           season_of(k), True))
        rev = clip('map', r + 0.3, mark(m, f'r{k + 1}'), REVEAL_SPEED[k])
        rev.append((rev[-1][0], 0.6))  # 그려진 걸 잠깐 보여 준다
        pieces.append((rev, season_of(k), True))
    else:
        pieces.append((clip('map', r + FAST_WINDOW[0], r + FAST_WINDOW[1], FAST), season_of(k), False))
# 마지막 사진 뒤 잠깐 멈춰 다 그려진 서울 지도를 보여 준다
pieces[-1][0].append((last_frame, 0.6))
# 훅의 답: 전국으로 줌아웃 (줌 8 아래에서 앱이 시·도 단위로 바꿔 여행지 사진이 서서히 나타난다)
z = log('zoom')
zs, zz = mark(z, 'start'), mark(z, 'zoomed')
zoom = clip('zoom', zs, zz, ZOOM_SPEED) + clip('zoom', zz + 0.6, zz + 1.3, 1.0)  # 줌이 멈추고 앱이 새 데이터를 받기 전(약 0.6초)은 잘라 낸다
pieces.append((zoom, None, True))
nat_last = zoom[-1][0]
pieces.append(([(nat_last, 2.4)], 'answer', False))
pieces.append(([(nat_last, 3.0)], 'final', False))
pieces.append(([(last_frame, 0.5)], 'title', True))  # 끝 = 첫 장면이라 반복 재생이 이어진다

# 서서히 넘어가기: 앞 장면 마지막 프레임 → 이 장면 첫 프레임
for i, (frames_, cap, fade_in) in enumerate(pieces):
    if fade_in and i > 0:
        frames_[:0] = fade(pieces[i - 1][0][-1][0], frames_[0][0])
pieces = [(f_, c) for f_, c, _ in pieces]

# 자막 PNG (투명 배경)
secs = [section('title', None, '', 'low', 'title'), section('final', None, '', 'low', 'final-nat')]
secs += [section(cid, None, txt, pos, 'bare') for cid, (txt, pos) in CAPTIONS.items()]
html = os.path.join(HERE, 'overlays.html')
open(html, 'w', encoding='utf-8').write(page(secs, '자막', transparent=True))
ids = ['title', 'final', *CAPTIONS]
subprocess.run(['node', os.path.join(HERE, 'overlays.cjs'), html, WORK, *ids], check=True)

# 프레임 이어 붙이기 + 자막 구간
lst = os.path.join(WORK, 'list.txt')
spans = []  # (자막 id, 시작, 끝)
t = 0.0
with open(lst, 'w') as fh:
    for frames_, cap in pieces:
        d = sum(x[1] for x in frames_)
        if cap:
            if spans and spans[-1][0] == cap and abs(spans[-1][2] - t) < 1e-6:
                spans[-1] = (cap, spans[-1][1], t + d)
            else:
                spans.append((cap, t, t + d))
        for p, dur in frames_:
            fh.write(f"file '{p}'\nduration {dur:.4f}\n")
        t += d
    fh.write(f"file '{last_frame}'\n")
total = t

inputs, chain, prev = [], [], '[0:v]'
for i, (cap, a, b) in enumerate(spans, 1):
    inputs += ['-i', os.path.join(WORK, f'{cap}.png')]
    nxt = f'[v{i}]'
    chain.append(f"{prev}[{i}:v]overlay=0:0:enable='between(t,{a:.3f},{b:.3f})'{nxt}")
    prev = nxt
chain.append(f'{prev}fps=30,format=yuv420p[out]')
mp4 = os.path.join(OUT, 'shorts_2026-12-22.mp4')  # 올린 날짜를 붙인 이름 하나만 둔다
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, *inputs,
                '-f', 'lavfi', '-t', f'{total:.3f}', '-i', 'anullsrc=r=44100:cl=stereo',
                '-filter_complex', ';'.join(chain), '-map', '[out]', '-map', f'{len(spans) + 1}:a',
                '-t', f'{total:.3f}', '-c:v', 'libx264', '-crf', '18', '-preset', 'slow',
                '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', mp4], check=True)
for cap, a, b in spans:
    print(f'  {a:5.2f}~{b:5.2f}s  {cap}')
print(mp4, f'{total:.1f}s')
