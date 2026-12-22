"""seasons.json의 계절 상태를 한 동네씩 바뀌는 단계로 쪼갠다 → steps.json (영상의 '쌓이는' 구간용).

    python3 build_steps.py && CFG=steps.json node capture.cjs   → shots_ui/st01.png ...
기록 수는 앞 계절 수에서 이번 계절 수까지 단계마다 고르게 늘린다.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
cfg = json.load(open(os.path.join(HERE, 'seasons.json')))
states = {s['name']: s for s in cfg['states']}
order = ['0-first', '1-spring', '2-summer', '3-fall', '4-winter']

cur = {s['emd']: s for s in states['0-first']['stops']}
cur_order = list(cur)
count = states['0-first']['count']
steps = []
for prev, name in zip(order, order[1:]):
    st = states[name]
    diffs = [s for s in st['stops'] if cur.get(s['emd'], {}).get('photo') != s['photo']]
    c0 = count
    for i, s in enumerate(diffs, 1):
        if s['emd'] not in cur:
            cur_order.append(s['emd'])
        cur[s['emd']] = s
        n = round(c0 + (st['count'] - c0) * i / len(diffs))
        steps.append({'name': f'st{len(steps) + 1:02d}', 'season': name, 'count': n,
                      'stops': [cur[e] for e in cur_order]})
    count = st['count']

json.dump({'view': cfg['view'], 'states': steps}, open(os.path.join(HERE, 'steps.json'), 'w'), ensure_ascii=False, indent=2)
for s in steps:
    print(s['name'], s['season'], s['count'], len(s['stops']))
