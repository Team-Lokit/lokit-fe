"""블로그 초안(.md)을 네이버 블로그에 붙여 넣기 좋은 HTML 페이지로 만든다.

네이버 스마트에디터는 마크다운을 해석하지 않지만, 웹페이지에서 서식째 복사한 굵기·링크·표는 유지한다.
그래서 인라인 스타일만 쓴 HTML로 바꾸고, 제목·본문·태그마다 복사 버튼을 단다.

    python3 blog_html.py blog/jamsil.md   # → ../output/blog/jamsil.html  (보통은 render.py blog로 같이 만든다)

글에 쓰인 사진은 output/blog/ 한 폴더에 모은다. src/blog/images/의 사진은 복사하고,
썸네일·앱 화면처럼 스크립트가 만드는 사진은 이미 output/blog/에 있어야 한다.

초안에서 쓰는 문법만 지원한다: ## 소제목, **굵게**, [링크](url), 표, "- " 목록, ---, [사진: ...],
![설명](이미지 경로) 한 줄, *사진 출처* 또는 _사진 출처_ 한 줄(가운데 작은 회색 글씨).
"""
import html
import os
import re
import shutil
import sys

ACCENT = '#2F6B5E'


def inline(s: str) -> str:
    s = html.escape(s, quote=False)
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)
    s = re.sub(r'\[([^\]]+)\]\((https?://[^)]+)\)', r'<a href="\2" style="color:#1a6dcc">\1</a>', s)
    return s


def photo(text: str) -> str:
    return (f'<p style="margin:16px 0;padding:28px 12px;border:2px dashed #bbb;border-radius:8px;'
            f'background:#f6f6f6;color:#888;text-align:center">📷 {html.escape(text)}</p>')


def table(rows: list[str]) -> str:
    cells = [[c.strip() for c in r.strip().strip('|').split('|')] for r in rows]
    head, body = cells[0], [r for r in cells[2:]]
    td = 'border:1px solid #ddd;padding:8px 10px;vertical-align:top'
    out = ['<table style="border-collapse:collapse;width:100%;margin:12px 0">']
    out.append('<tr>' + ''.join(f'<th style="{td};background:#f3f5f4;text-align:left">{inline(c)}</th>' for c in head) + '</tr>')
    for r in body:
        out.append('<tr>' + ''.join(f'<td style="{td}">{inline(c)}</td>' for c in r) + '</tr>')
    out.append('</table>')
    return ''.join(out)


def body_html(lines: list[str]) -> str:
    out, para, i = [], [], 0

    # 네이버 에디터는 붙여 넣을 때 <br>과 CSS 여백을 버리고 <p> 단위로만 줄을 나눈다.
    # 그래서 한 줄을 <p> 하나로, 문단 사이 빈 줄은 빈 <p>로 만든다.
    # 본문 글자 크기·행간은 넣지 않는다: 블로그 기본 서체 설정(기본서체·16·180%)을 그대로 따르게.
    BLANK = '<p>&nbsp;</p>'

    def flush(blank=True):
        if para:
            out.extend(f'<p>{inline(l)}</p>' for l in para)
            if blank:
                out.append(BLANK)
            para.clear()

    while i < len(lines):
        line = lines[i].rstrip()
        if not line.strip():
            flush()
        elif line.startswith('## '):
            flush()
            # <h3>로 만들면 네이버가 붙여 넣을 때 제목 태그를 일반 문단으로 바꾸면서 글자 크기를 버린다.
            # 그래서 캡션처럼 <p> 안 인라인 스타일로 크기·굵기·색을 직접 넣는다 (19px은 에디터 글자 크기 목록에 있는 값).
            out.append(f'<p><span style="font-size:19px;font-weight:700;color:{ACCENT}">'
                       f'<b>{inline(line[3:])}</b></span></p>')
            out.append(BLANK)
        elif line.strip() == '---':
            flush()
            out.append('<hr style="border:none;border-top:1px solid #e5e5e5;margin:28px 0">')
            out.append(BLANK)
        elif m := re.fullmatch(r'\[사진: (.+)\]', line.strip()):
            flush()
            out.append(photo('사진: ' + m.group(1)))
            out.append(BLANK)
        elif m := re.fullmatch(r'!\[([^\]]*)\]\(([^)]+)\)', line.strip()):
            flush()
            src = m.group(2) if m.group(2).startswith('http') else collect(m.group(2))
            # 복사할 때는 data-file 안내 칸으로 바뀐다 (네이버가 내 컴퓨터 파일을 못 가져와 "존재하지 않는 이미지"가 뜸)
            out.append(f'<p style="margin:16px 0 4px;text-align:center"><img src="{html.escape(src)}" '
                       f'data-file="{html.escape(os.path.basename(m.group(2)))}" '
                       f'alt="{html.escape(m.group(1))}" style="max-width:100%;border-radius:6px"></p>')
        # 캡션: *...* 또는 _..._ (커밋 시 Prettier가 *를 _로 바꾼다)
        elif m := re.fullmatch(r'\*([^*].*)\*|_([^_].*)_', line.strip()):
            flush()
            cap = m.group(1) or m.group(2)
            out.append(f'<p style="margin:0 0 16px;text-align:center;font-size:13px;color:#888">{inline(cap)}</p>')
            out.append(BLANK)
        elif line.lstrip().startswith('|'):
            # 초안에서 표 바로 위 줄에 빈 줄 없이 붙여 쓴 문장(표 제목)은 표에 딱 붙인다
            flush(blank=False)
            rows = []
            while i < len(lines) and lines[i].lstrip().startswith('|'):
                rows.append(lines[i]); i += 1
            out.append(table(rows))
            out.append(BLANK)
            continue
        elif line.startswith('- '):
            flush()
            items = []
            while i < len(lines) and lines[i].startswith('- '):
                items.append(lines[i][2:]); i += 1
            out.append('<ul style="padding-left:22px">'
                       + ''.join(f'<li>{inline(t)}</li>' for t in items) + '</ul>')
            out.append(BLANK)
            continue
        else:
            para.append(line)
        i += 1
    flush()
    # 빈 문단이 연달아 생기면 하나로 줄이고, 끝의 빈 문단은 뺀다
    out = [o for k, o in enumerate(out) if not (o == BLANK and (k + 1 == len(out) or out[k + 1] == BLANK))]
    return '\n'.join(out)


def split_sections(md: str) -> dict[str, list[str]]:
    md = re.sub(r'<!--.*?-->', '', md, flags=re.S)
    sections, cur = {}, None
    for line in md.splitlines():
        if line.startswith('# '):
            cur = line[2:].strip()
            sections[cur] = []
        elif cur:
            sections[cur].append(line)
    # 섹션 끝의 구분선 제거
    for k, v in sections.items():
        while v and v[-1].strip() in ('', '---'):
            v.pop()
        while v and v[0].strip() in ('', '---'):
            v.pop(0)
    return sections


PAGE = '''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<style>
body{{margin:0;background:#eef0ef;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#222}}
.wrap{{max-width:760px;margin:0 auto;padding:24px 16px 80px}}
.guide{{background:#fff8e1;border:1px solid #f0dc9a;border-radius:10px;padding:14px 18px;font-size:14px;line-height:1.7;margin-bottom:20px}}
.block{{background:#fff;border-radius:12px;padding:20px 24px;margin-bottom:20px;box-shadow:0 1px 3px rgba(0,0,0,.06)}}
.bar{{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}}
.bar span{{font-size:13px;font-weight:700;color:#666}}
button{{border:0;border-radius:8px;background:{accent};color:#fff;font-size:14px;font-weight:700;padding:8px 16px;cursor:pointer}}
button.done{{background:#666}}
.content{{font-size:16px}}
#body{{line-height:1.8}} #body p{{margin:0}} #body h3{{font-size:19px;margin:0}} #body ul{{margin:0}}
.chips{{display:flex;flex-wrap:wrap;gap:8px}}
.chip{{background:#eef3f1;color:{accent};font-weight:600;padding:8px 12px}}
.chip.done{{background:{accent};color:#fff}}
</style></head><body><div class="wrap">
<div class="guide">
<b>붙여 넣는 법</b><br>
1. 각 칸의 <b>복사</b> 버튼을 누르고, 네이버 블로그 에디터의 같은 자리에 붙여 넣기(⌘V)<br>
2. 붙여 넣은 글의 "📷 여기에 ○○ 끌어다 놓기" 줄마다 이 페이지가 있는 폴더(output/blog/)에서 그 파일을 끌어다 놓고, 안내 줄은 지우기<br>
&nbsp;&nbsp;&nbsp;사진 아래 회색 출처 줄은 꼭 남기기 · 회색 점선 칸은 직접 찍은 사진 자리<br>
3. 링크는 에디터에서 링크 카드(미리보기)로 바뀌면 그대로 둬도 돼요
</div>
<div class="block"><div class="bar"><span>제목</span><button data-t="title">복사</button></div>
<div class="content" id="title" style="font-size:20px;font-weight:700">{title}</div></div>
<div class="block"><div class="bar"><span>본문</span><button data-t="body">복사</button></div>
<div class="content" id="body">{body}</div></div>
<div class="block"><div class="bar"><span>태그 · 하나씩 눌러 복사 → 태그 칸에 붙여 넣고 Enter</span></div>
<div class="chips">{chips}</div></div>
</div>
<script>
document.querySelectorAll('button[data-t]').forEach(b => b.onclick = () => {{
  // 사진은 붙여 넣으면 깨지므로, 복사본에서는 "이 파일을 끌어다 놓기" 안내 칸으로 바꾼다
  const el = document.getElementById(b.dataset.t).cloneNode(true);
  el.querySelectorAll('img[data-file]').forEach(img => {{
    const p = document.createElement('p');
    p.textContent = '📷 여기에 ' + img.dataset.file + ' 끌어다 놓기 (이 줄은 지우기)';
    img.closest('p').replaceWith(p);
  }});
  // 화면 선택 영역을 복사하면 브라우저가 페이지 배경색까지 글자마다 붙인다.
  // 그래서 copy 이벤트에서 글 HTML만 직접 클립보드에 넣는다.
  const put = e => {{
    e.clipboardData.setData('text/html', el.innerHTML);
    e.clipboardData.setData('text/plain', el.innerText || el.textContent);
    e.preventDefault();
  }};
  document.addEventListener('copy', put, {{ once: true }});
  document.execCommand('copy');
  b.textContent = '복사됨 ✓'; b.classList.add('done');
  setTimeout(() => {{ b.textContent = '복사'; b.classList.remove('done'); }}, 1500);
}});
// 태그 칩: 누른 태그만 일반 텍스트로 복사. 붙여 넣은 칩은 색이 남아 진행 상황이 보인다.
document.querySelectorAll('.chip').forEach(c => c.onclick = () => {{
  const t = document.createElement('textarea'); t.value = c.dataset.v;
  document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
  c.classList.add('done');
}});
</script>
</body></html>
'''


HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.abspath(os.path.join(HERE, '..', 'output', 'blog'))
SRC_DIR = ''


def collect(rel: str) -> str:
    """초안의 사진 경로(images/x.jpg)를 output/blog/x.jpg로 모으고, 페이지 기준 경로(파일 이름)를 돌려준다."""
    name = os.path.basename(rel)
    src = os.path.join(SRC_DIR, rel)
    dst = os.path.join(OUT_DIR, name)
    if os.path.exists(src):
        shutil.copy2(src, dst)
    elif not os.path.exists(dst):
        sys.exit(f'사진 없음: {rel} (src/blog/images/에도 output/blog/에도 없음. render.py blog로 먼저 만들기)')
    return name


def main():
    global SRC_DIR
    src = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'blog', 'jamsil.md'))
    SRC_DIR = os.path.dirname(src)
    os.makedirs(OUT_DIR, exist_ok=True)
    sec = split_sections(open(src, encoding='utf-8').read())
    title = ' '.join(l.strip() for l in sec.get('제목', []) if l.strip())
    # 네이버 태그 칸은 특수문자(#)를 받지 않고, 여러 태그를 한 번에 붙여 넣으면 공백·쉼표·줄바꿈 모두 한 덩어리로 들어간다.
    # Enter로만 나뉘므로 태그마다 개별 복사 칩을 준다.
    tag_list = [t.lstrip('#') for l in sec.get('태그', []) for t in l.split() if t.lstrip('#')]
    chips = ''.join(f'<button class="chip" data-v="{html.escape(t)}">{html.escape(t)}</button>' for t in tag_list)
    page = PAGE.format(title=html.escape(title), body=body_html(sec['본문']),
                       chips=chips, accent=ACCENT)
    out = os.path.join(OUT_DIR, os.path.splitext(os.path.basename(src))[0] + '.html')
    open(out, 'w', encoding='utf-8').write(page)
    print(out)


if __name__ == '__main__':
    main()
