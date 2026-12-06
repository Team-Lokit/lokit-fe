# 2026 서울 크리스마스 마켓 5곳

캐러셀 7장, 인스타그램 릴스, 유튜브 Shorts, 네이버 블로그 글(`src/blog/`).

```bash
cd src
python3 render.py carousel   # output/slide1~7.png
python3 render.py reels      # output/reel.mp4, reel_cover.png
python3 render.py shorts     # output/shorts.mp4
python3 render.py blog      # output/blog/jamsil.html + 사진 (네이버 블로그 붙여 넣기용)
```

네이버 스마트에디터는 마크다운을 해석하지 않습니다. `output/blog/jamsil.html`을 브라우저에서 열고 각 칸의 "복사" 버튼으로 붙여 넣으면 굵기·표·링크가 유지됩니다. 사진은 같은 폴더(`output/blog/`)에서 끌어다 놓습니다.

문구 위치: 마켓 정보는 `src/build.py`(캐러셀)와 `src/reel/reel_build.py`(영상) 양쪽, 후킹·아웃트로·CTA는 `src/reel/make_variants.py`.

## 근거 (2026-11-28 확인)

| 마켓                     | 내용                                                                                                  | 근거                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 더현대 크리스마스 빌리지 | 11.10–12.31, 5층, 무료, 10:30–19:30, 12.18 휴무                                                       | [금강일보](https://www.ggilbo.com/news/articleView.html?idxno=1191238), [시장경제](https://www.meconomynews.com/news/articleView.html?idxno=203427) |
| 광화문 마켓              | 12.11–1.10, 무료, 일–목 17:30–22:00, 금·토 22:30까지                                                  | [서울 축제 (서울시)](https://festival.seoul.go.kr/festival/main/festivalView.do?festacode=984)                                                      |
| 신세계 홀리데이 마켓     | 본점 11.24–12.31                                                                                      | [한국아이닷컴](https://www.hankooki.com/news/articleView.html?idxno=347872)                                                                         |
| 신세계 미디어파사드      | 본점 외벽 크리스마스 영상, 매일 17–24시                                                               | [코리안센터](https://www.koreancenter.or.kr/news/articleView.html?idxno=1434896)                                                                    |
| 로맨틱한강 마켓          | 12.24–12.27, 뚝섬한강공원, 무료                                                                       | [mom-mom](https://mom-mom.net/travel/places/6ae2ba14ff23d3b88e292cc9)                                                                               |
| 〃                       | ⚠️ 14:00–21:00은 2025년 기준, 2026년 미발표                                                           | 〃                                                                                                                                                  |
| 잠실 롯데타운 마켓       | 11.19–1.3, 11:30–22:00(입장 마감 21:30), 일반 입장 무료(예약 또는 현장 대기), 3차 예약 12.7(월) 14:00 | 아래 "잠실 상세" 참고 (모두 공식)                                                                                                                   |

### 잠실 상세 (2026-11-29 확인)

네이버 블로그 글([src/blog/jamsil.md](src/blog/jamsil.md))에 쓴 정보의 근거입니다.

| 출처                                                                                                              | 확인한 내용                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [롯데월드타워 크리스마스 페이지](https://www.lwt.co.kr/ko/christmas.do)                                           | 기간·장소, 11:30–22:00 (입장 마감 21:30), 예약처 네이버 예약·롯데백화점몰, 티켓 오픈 1차 11/9·2차 11/20·3차 12/7, 입장 5회차, 패스트패스 혜택(빠른 입장 + 5천 원 쿠폰 2매), 타임 쇼 18·19·20·21시와 데이 타임 쇼 12–17시 정각, 라이브 스테이지 주말·12/25 18:30·20:30, 12/24 스페셜 스테이지(뮤지컬 '이상한 변호사 우영우'), 회전목마 11:30–21:30 (2만 원 이상 구매 또는 지류 패스트패스, 회차별 예약, 최대 2인), 프라이빗 라운지 구성, 5만 원 이상 구매 시 크래커 증정, F&B 브랜드 |
| [롯데ON 일반 입장권 페이지](https://www.lotteon.com/display/shop/seltDpShop/62897?mall_no=2)                      | 무료 입장권(사전예약·현장대기). PC에서는 차수 버튼이 안 넘어가고 모바일에서만 예약 화면으로 이동, 로그인 필요(카카오·네이버 간편 로그인)                                                                                                                                                                                                                                                                                                                                            |
| [롯데ON 패스트패스 상품](https://www.lotteon.com/m/product/LE1222796162?sitmNo=LE1222796162_1338635345&mall_no=1) | 15,000원, 3차 판매 "12월 07일 14:00 판매예정", 양도 불가(판매자 Q&A), 프라이빗 라운지 DAY 180,000원·NIGHT 220,000원(롯데ON 검색 결과)                                                                                                                                                                                                                                                                                                                                               |
| [롯데백화점 소식](https://www.lotteshopping.com/shpgnews/shpgnewsDetail?shpgNewsNo=SNM00000000000567241)          | 본문이 이미지. 티켓 1매당 1인·1인 최대 4매, 미취학(만 7세 미만) 1매당 2인 무료 동반, 30분 이상 늦으면 입장 제한 가능, 입장 2일 전까지 취소(1일 전부터 불가), "별도 주차 공간 미운영", 쿠폰은 단일 브랜드 1만 원 이상·일부 브랜드 불가, 회전목마 강우·한파(-5도 이하) 미운영 시 환불 불가, 송파구 지역상권 영수증 이벤트, 스탬프 투어                                                                                                                                                |
| [롯데월드타워 주차 안내](https://www.lwt.co.kr/mycarFind.do)                                                      | 10–20시 평일 10분당 600원·주말/공휴일 800원, 그 외 200원, 쇼핑몰 구매 시 주차 할인 없음 (2026.9.1부터)                                                                                                                                                                                                                                                                                                                                                                              |

## 사진 출처

`src/blog/images/`의 사진은 모두 위키미디어 공용에서 받은 저작권 프리(CC0) 또는 출처 표기 조건부(CC BY-SA) 사진입니다. 글에는 사진 아래에 출처 줄을 꼭 남깁니다.

| 파일                  | 내용                                                | 작가 · 라이선스                                       | 원본                                                                                                                     |
| --------------------- | --------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| lotte-tower-night.jpg | 롯데월드타워 야경 (4:5로 자름)                      | mauveine.kim · CC0 (표기 의무 없음)                   | [Commons](https://commons.wikimedia.org/wiki/File:Seoul_Skyline_Night_2018.jpg)                                          |
| lotte-world-mall.jpg  | 롯데월드몰 입구                                     | Christophe95 · CC BY-SA 4.0 (작가·라이선스 표기 필수) | [Commons](https://commons.wikimedia.org/wiki/File:Lotte_World_Mall_in_Seoul.jpg)                                         |
| carousel.jpg          | 프랑크푸르트 크리스마스 마켓 회전목마 (참고 이미지) | Daderot · CC0 (표기 의무 없음)                        | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market_carousel_-_Frankfurt_am_Main,_Germany_-_DSC04167.jpg) |

| clock-tower-lights.jpg | 영국 브라이턴 주빌리 시계탑 크리스마스 조명 (참고 이미지) | Images George Rex · CC BY-SA 4.0 (작가·라이선스 표기 필수) | [Commons](https://commons.wikimedia.org/wiki/File:Clock_Tower_-_Xmas_Lights_-_Flickr_-_Images_George_Rex.jpg) |
| market-stalls.jpg | 영국 체스터 크리스마스 마켓 부스 (참고 이미지) | Jeff Buck · CC BY-SA 2.0 (작가·라이선스 표기 필수) | [Commons](https://commons.wikimedia.org/wiki/File:Chester_Christmas_Market_2015_-_geograph.org.uk_-_4764340.jpg) |
| thumb-jamsil.png | 대표사진(검색 썸네일), 1:1 | 직접 제작 (`src/blog_thumb.py` → `output/blog/`), 배경은 lotte-tower-night.jpg | |
| lokit-app-jamsil.png | 로킷 앱 화면 예시 (송파구에 회전목마 사진) | 직접 제작 (`src/blog_app.py` → `output/blog/`), 지도 속 사진은 carousel.jpg | |

### 캐러셀·릴스 지도 속 사진 (`src/reel/photos/`, 2026-12-06 교체)

모두 CC0(표기 의무 없음)입니다. 지도의 구역 모양으로 잘라 넣는 분위기 사진이고, 각 마켓 현장 사진이 아닙니다. 신세계 칸만 서울 사진이고 나머지는 해외 마켓 사진입니다. 쇼츠는 이미 올렸으므로 교체 전 사진(보케 그래픽)으로 렌더한 그대로 둡니다.

| 파일            | 내용                                  | 작가 · 라이선스                | 원본                                                                                                                         |
| --------------- | ------------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| gwanghwamun.jpg | 베를린 슐로스플라츠 크리스마스 마켓   | Leonhard Lenz · CC0            | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market_Schlo%C3%9Fplatz_Berlin-Mitte_at_night_2025-12-12_08.jpg) |
| shinsegae.jpg   | 서울의 크리스마스 장식 가게           | Daderot · CC0                  | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_ornaments_in_Seoul,_South_Korea_-_DSC00723.JPG)                  |
| jamsil.jpg      | 프랑크푸르트 크리스마스 마켓 회전목마 | Daderot · CC0                  | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market_carousel_-_Frankfurt_am_Main,_Germany_-_DSC04167.jpg)     |
| thehyundai.jpg  | 크리스마스트리 조명                   | photos-public-domain.com · CC0 | [Commons](https://commons.wikimedia.org/wiki/File:White_Christmas_Tree_Lights_at_Night.jpg)                                  |
| hangang.jpg     | 베를린 알렉산더플라츠 크리스마스 마켓 | Leonhard Lenz · CC0            | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market_Alexanderplatz_Berlin-Mitte_at_night_2025-12-12_03.jpg)   |

- 잠실 마켓 현장 사진은 저작권 프리 사진이 없어서, 잠실 마켓 테마(19세기 영국)와 맞는 해외 사진을 참고 이미지로 씁니다. 타임 쇼·라이브 스테이지는 맞는 사진이 없어 사진 없이 둡니다.
- 해외 사진은 잠실 사진처럼 보이지 않게 "참고 이미지"라고 밝힙니다.

---

- 오픈 시각 14:00은 유료 상품 페이지에만 나옵니다. 무료 입장권도 같은 시각으로 보고 썼습니다.
- 예약 상세 화면은 로그인 뒤에 있어 보지 못했습니다.
