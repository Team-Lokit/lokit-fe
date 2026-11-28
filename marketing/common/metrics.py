"""매달 지표 표(README '지표')에 넣을 값을 뽑는다.

    python3 marketing/common/metrics.py

- 앱스토어 검색 순위: iTunes 검색 API (키 불필요)
- 앱스토어 리뷰 "커플지도" 언급: 공개 리뷰 RSS (키 불필요)
- 네이버 월간 검색수: 검색광고 API. marketing/.env 에
  NAVER_SEARCHAD_API_KEY, NAVER_SEARCHAD_SECRET, NAVER_SEARCHAD_CUSTOMER_ID 필요
"""

import base64
import hashlib
import hmac
import json
import os
import time
import urllib.parse
import urllib.request
from pathlib import Path

LOKIT_ID = 6767100896
PINPIN_ID = 6752796757
APPSTORE_TERMS = ["커플지도", "로킷", "로킷 커플지도"]
# 검색광고 API는 키워드에 공백을 받지 않는다 (네이버는 띄어쓰기를 같은 키워드로 본다)
NAVER_KEYWORDS = ["로킷", "로킷커플", "로킷커플지도", "커플지도"]

ENV_PATH = Path(__file__).resolve().parent.parent / ".env"


def load_env() -> None:
    if not ENV_PATH.exists():
        return
    for line in ENV_PATH.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("'\""))


def get_json(url: str, headers: dict | None = None) -> dict:
    req = urllib.request.Request(url, headers=headers or {})
    with urllib.request.urlopen(req, timeout=15) as res:
        return json.load(res)


def appstore_rank(term: str) -> tuple[str, str]:
    query = urllib.parse.urlencode(
        {"term": term, "country": "kr", "entity": "software", "limit": 200}
    )
    results = get_json(f"https://itunes.apple.com/search?{query}")["results"]

    def rank(app_id: int) -> str:
        for i, app in enumerate(results):
            if app["trackId"] == app_id:
                return f"{i + 1}위"
        return f"{len(results)}위 밖"

    return rank(LOKIT_ID), rank(PINPIN_ID)


def appstore_reviews() -> list[dict]:
    """한국 앱스토어 최근 리뷰 (공개 RSS, 최대 10페이지 x 50개)."""
    reviews = []
    for page in range(1, 11):
        url = (
            f"https://itunes.apple.com/kr/rss/customerreviews/page={page}"
            f"/id={LOKIT_ID}/sortby=mostrecent/json"
        )
        entries = get_json(url).get("feed", {}).get("entry", [])
        entries = [entries] if isinstance(entries, dict) else entries
        if not entries:
            break
        for e in entries:
            reviews.append(
                {
                    "date": e["updated"]["label"][:10],
                    "text": f"{e['title']['label']} {e['content']['label']}",
                }
            )
    return reviews


def naver_monthly_counts(keywords: list[str]) -> dict[str, str]:
    api_key = os.environ["NAVER_SEARCHAD_API_KEY"]
    secret = os.environ["NAVER_SEARCHAD_SECRET"]
    customer_id = os.environ["NAVER_SEARCHAD_CUSTOMER_ID"]

    uri = "/keywordstool"
    timestamp = str(int(time.time() * 1000))
    message = f"{timestamp}.GET.{uri}"
    signature = base64.b64encode(
        hmac.new(secret.encode(), message.encode(), hashlib.sha256).digest()
    ).decode()

    query = urllib.parse.urlencode({"hintKeywords": ",".join(keywords), "showDetail": 1})
    data = get_json(
        f"https://api.searchad.naver.com{uri}?{query}",
        headers={
            "X-Timestamp": timestamp,
            "X-API-KEY": api_key,
            "X-Customer": customer_id,
            "X-Signature": signature,
        },
    )

    def to_int(v) -> int:
        # 10 미만은 "< 10" 문자열로 온다
        return 0 if isinstance(v, str) else int(v)

    counts = {}
    for row in data.get("keywordList", []):
        kw = row["relKeyword"]
        if kw not in keywords:
            continue
        pc, mobile = row["monthlyPcQcCnt"], row["monthlyMobileQcCnt"]
        if isinstance(pc, str) and isinstance(mobile, str):
            counts[kw] = "< 10"
        else:
            counts[kw] = str(to_int(pc) + to_int(mobile))
    return counts


def main() -> None:
    load_env()
    print(f"# {time.strftime('%Y-%m-%d')}\n")

    print("## 앱스토어 순위 (로킷 / PinPin)")
    for term in APPSTORE_TERMS:
        lokit, pinpin = appstore_rank(term)
        print(f"- {term}: {lokit} / {pinpin}")

    print("\n## 앱스토어 리뷰에서 '커플지도'라고 부른 수")
    reviews = appstore_reviews()
    month = time.strftime("%Y-%m")
    mentions = [r for r in reviews if "커플지도" in r["text"].replace(" ", "")]
    this_month = [r for r in mentions if r["date"].startswith(month)]
    print(f"- 전체 리뷰 {len(reviews)}개 중 {len(mentions)}개 (이번 달 {len(this_month)}개)")
    for r in mentions:
        print(f"  - {r['date']} {r['text'][:60]}")

    print("\n## 네이버 월간 검색수 (PC + 모바일, 최근 30일)")
    try:
        counts = naver_monthly_counts(NAVER_KEYWORDS)
        for kw in NAVER_KEYWORDS:
            print(f"- {kw}: {counts.get(kw, '데이터 없음')}")
    except KeyError as e:
        print(f"- 건너뜀: marketing/.env 에 {e.args[0]} 가 없다")
    except urllib.error.HTTPError as e:
        print(f"- 실패: HTTP {e.code} {e.read().decode(errors='replace')[:200]}")


if __name__ == "__main__":
    main()
