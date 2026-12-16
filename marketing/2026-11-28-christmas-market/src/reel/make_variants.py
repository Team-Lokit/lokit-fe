"""reel.html(기본 세로 영상)을 플랫폼별 버전으로 바꾼다.

    python3 reel_build.py      # reel.html 생성 (마켓 정보·지도 데이터)
    python3 make_variants.py   # shorts.html, reels.html 생성

공통: 0초부터 제목 노출 + 인트로 줌, 마켓당 4.6초(코스 세 줄을 읽을 시간), 끝→처음 루프, 엔딩 카드 위로.
Shorts: 앱스토어 검색 CTA(Shorts는 외부 링크가 안 눌림), 댓글 유도 아웃트로.
Reels: 프로필 링크 CTA, 3:4 그리드 크롭 안으로 텍스트 내림, 공유 유도 아웃트로.
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))



def sub(s, a, b):
    assert s.count(a) == 1, f'패턴을 찾을 수 없음: {a[:60]}'
    return s.replace(a, b)


def common(s):
    # 엔딩 카드를 위로 올리고, 마지막 카메라는 지도를 조금 작게 위쪽에 둔다
    s = sub(s, 'padding-top: 930px;', 'padding-top: 800px;')
    s = sub(s, 'cy: (allY0 + allY1) / 2 + (H / 2 - 470) / (W / FULL.vw), vw: FULL.vw }',
            'cy: (allY0 + allY1) / 2 + (H / 2 - 420) / (W / (FULL.vw * 1.2)), vw: FULL.vw * 1.2 }')
    # 후킹 문구는 한 줄 유지
    s = sub(s, '.intro h1 span { display: block;', '.intro h1 span { display: block; white-space: nowrap;')
    # 끝에서 첫 화면으로 돌아가는 루프 구간
    s = sub(s, 'const T0 = 2.4, STEP = STEP_, TOUT = T0 + STEP * R.length, TEND = TOUT + 2.4;\nconst DURATION = TEND + 2.4;',
            'const T0 = 2.4, STEP = STEP_, TOUT = T0 + STEP * R.length, TEND = TOUT + 2.4;\n'
            'const TL0 = TEND + 2.4, TL1 = TL0 + 0.6;\nconst DURATION = TL1 + 0.1;\n'
            'const START = { cx: FULL.cx, cy: FULL.cy, vw: FULL.vw * 1.06 };')
    # 인트로 동안 천천히 줌인 (정지화면처럼 보이지 않게)
    s = sub(s, '  if (t < T0) return FULL;',
            '  if (t < T0) { const p = 1 - Math.pow(1 - prog(t, 0, T0), 2); '
            'return { cx: FULL.cx, cy: FULL.cy, vw: lerp(START.vw, FULL.vw, p) }; }')
    s = sub(s, '  return { cx: lerp(mid.cx, END.cx, q), cy: lerp(mid.cy, END.cy, q), vw: mid.vw };',
            '  const e = { cx: lerp(mid.cx, END.cx, q), cy: lerp(mid.cy, END.cy, q), vw: lerp(mid.vw, END.vw, q) };\n'
            '  const z = ease(prog(t, TL0, TL1));\n'
            '  return { cx: lerp(e.cx, START.cx, z), cy: lerp(e.cy, START.cy, z), vw: lerp(e.vw, START.vw, z) };')
    s = sub(s, '  const c = camAt(t), vh = c.vw * H / W;',
            '  const c = camAt(t), vh = c.vw * H / W;\n  const z = ease(prog(t, TL0, TL1));')
    # 0초부터 지역 윤곽 표시, 루프 구간에서 사진 끄고 윤곽 복귀
    s = sub(s, "    document.getElementById('r' + i).setAttribute('opacity', f * dim);\n"
               "    document.getElementById('o' + i).setAttribute('opacity', ease(prog(t, 0.3, 0.9)) * (1 - f));",
            "    document.getElementById('r' + i).setAttribute('opacity', f * dim * (1 - z));\n"
            "    document.getElementById('o' + i).setAttribute('opacity', t < T0 ? 1 : Math.max(1 - f, z));")
    # 0초부터 제목 노출, 루프 구간에서 다시 등장
    s = sub(s, "  const ip = t < 1 ? ease(prog(t, 0.15, 0.7)) : 1 - ease(prog(t, 1.85, 2.25));\n"
               "  intro.style.opacity = ip; intro.style.transform = `translateY(${(1 - ease(prog(t, 0.15, 0.7))) * 30}px)`;",
            "  const ip = t >= TL0 ? z : 1 - ease(prog(t, 1.85, 2.25));\n"
            "  intro.style.opacity = ip; intro.style.transform = t >= TL0 ? `translateY(${(1 - z) * 30}px)` : 'none';")
    s = sub(s, '  end.style.opacity = ep;', '  end.style.opacity = ep * (1 - z);')
    return s


def shorts(s):
    # 유튜브 Shorts 앱은 위쪽에 "Shorts" 줄·검색·메뉴 버튼을 영상 위에 겹쳐 그린다 (영상 기준 y 240px쯤까지).
    # 제목이 가려지지 않게 상단 텍스트를 290px로 내린다.
    for cls in ('.head { position: absolute; left: 84px; right: 84px; top: ', '.intro { position: absolute; top: ',
                '.outro { position: absolute; top: '):
        s = sub(s, cls + '190px', cls + '290px')
    s = sub(s, 'rgba(12,23,17,.95) 0%, rgba(12,23,17,.6) 14%, rgba(12,23,17,0) 24%',
            'rgba(12,23,17,.95) 0%, rgba(12,23,17,.6) 19%, rgba(12,23,17,0) 30%')
    # 아래쪽에는 위치 칩·채널 이름·설명이 겹친다 (영상 기준 y 1435px쯤부터).
    # 코스 세 줄이 그 위에서 끝나도록 지역 사진을 작게 위로 올리고 하단 정보를 끌어올린다.
    s = sub(s, 'const vw = Math.max(rw / 0.74, rh * W / 600, 9.5);', 'const vw = Math.max(rw / 0.43, rh * W / 350, 16);')
    s = sub(s, '(H / 2 - 770) / k, vw }', '(H / 2 - 595) / k, vw }')
    s = sub(s, '.foot { position: absolute; left: 84px; right: 84px; top: 1020px; }',
            '.foot { position: absolute; left: 84px; right: 84px; top: 775px; }')
    s = sub(s, 'rgba(12,23,17,0) 49%, rgba(12,23,17,.92) 58%', 'rgba(12,23,17,0) 37%, rgba(12,23,17,.92) 44%')
    s = sub(s, '프로필 링크에서 로킷 다운로드 · iOS', '앱스토어에서 ‘로킷 커플지도’ 검색')
    s = sub(s, '<h2>올겨울 데이트 코스,<span class="g">저장해두고 꺼내보세요</span></h2>',
            '<h2>올겨울 어디부터 갈 거예요?<span class="g">댓글로 알려주세요</span></h2>')
    return s


def reels(s):
    # 프로필 그리드(3:4)는 위아래 240px씩 잘린다 → 상단 텍스트를 270px로
    for cls in ('.head { position: absolute; left: 84px; right: 84px; top: ', '.intro { position: absolute; top: ',
                '.outro { position: absolute; top: '):
        s = sub(s, cls + '190px', cls + '270px')
    s = sub(s, 'rgba(12,23,17,.95) 0%, rgba(12,23,17,.6) 14%, rgba(12,23,17,0) 24%',
            'rgba(12,23,17,.95) 0%, rgba(12,23,17,.6) 18%, rgba(12,23,17,0) 29%')
    s = sub(s, '<h2>올겨울 데이트 코스,<span class="g">저장해두고 꺼내보세요</span></h2>',
            '<h2>같이 갈 사람한테<span class="g">‘여기 가자’ 보내보세요</span></h2>')
    return s


if __name__ == '__main__':
    import sys
    # python3 make_variants.py sameday → reel_sameday.html에서 shorts_sameday.html만 만든다
    v = sys.argv[1] if len(sys.argv) > 1 else 'main'
    if v == 'main':
        base = common(open(os.path.join(HERE, 'reel.html')).read())
        targets = (('shorts', shorts), ('reels', reels))
    else:
        base = common(open(os.path.join(HERE, f'reel_{v}.html')).read())
        targets = ((f'shorts_{v}', shorts),)
    # 변형별 아웃트로·엔딩 문구 (shorts()가 바꾼 뒤에 덮어쓴다)
    # casual: 첫 화면은 두 줄이라 한 줄에 이모지까지 들어가게 글자를 줄인다. 아웃트로는 애인에게 공유 + 댓글 유도.
    # (Shorts는 설명란·댓글 링크가 안 눌려서 "댓글 달면 링크" 대신 앱스토어 검색 버튼을 그대로 둔다)
    EXTRA = {'casual': [('.intro h1 {{ margin-top: 16px; font-size: 92px;'.replace('{{', '{'),
                         '.intro h1 { margin-top: 0; font-size: 84px;'),
                        ('<h2>올겨울 어디부터 갈 거예요?<span class="g">댓글로 알려주세요</span></h2>',
                         '<h2 style="font-size:76px">애인한테 바로 보내기 🤍<span class="g">언제 갈지 댓글로 정하자</span></h2>'),
                        ('다녀온 크리스마스 코스, 오래 꺼내 보려면', '다녀와서 찍은 사진은 여기 올려두자 📍')]}
    for name, fn in targets:
        out = fn(base).replace('<title>로킷 릴스</title>', f'<title>로킷 {name}</title>')
        for a, b in EXTRA.get(v, []):
            out = sub(out, a, b)
        open(os.path.join(HERE, f'{name}.html'), 'w').write(out)
        print(f'{name}.html written')
