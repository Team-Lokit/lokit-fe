# 2026 서울 크리스마스 마켓 5곳

캐러셀 7장(마켓별 데이트 코스), 인스타그램 릴스, 유튜브 Shorts, 네이버 블로그 글(`src/blog/`).

```bash
cd src
python3 render.py carousel   # output/slide1~7.png
python3 render.py reels      # output/reel.mp4, reel_cover.png
python3 render.py shorts     # output/shorts.mp4
python3 render.py blog      # output/blog/jamsil.html + 사진 (네이버 블로그 붙여 넣기용)
```

네이버 스마트에디터는 마크다운을 해석하지 않습니다. `output/blog/jamsil.html`을 브라우저에서 열고 각 칸의 "복사" 버튼으로 붙여 넣으면 굵기·표·링크가 유지됩니다. 사진은 같은 폴더(`output/blog/`)에서 끌어다 놓습니다.

문구 위치: 마켓 정보와 코스는 `src/build.py`의 `MARKETS` 한 곳(캐러셀·영상이 같이 씀), 영상 아웃트로·CTA는 `src/reel/make_variants.py`.

## 2026-12-12 개편 (캐러셀·릴스)

팀 피드백 두 가지를 반영했습니다. 유튜브 Shorts도 같은 디자인으로 다시 만들었습니다 (11월 28일에 올린 옛 버전은 `output/shorts_2026-11-28_old.mp4`). 네이버 블로그 1편(잠실)은 그대로 두고 2편을 새로 썼습니다.

- Shorts는 유튜브 앱 화면 요소에 가려지지 않게 배치가 다릅니다 (`make_variants.py`의 `shorts`). 상단 텍스트는 y 290px부터, 코스 세 줄은 1435px 위에서 끝나고, 그만큼 지역 사진이 릴스보다 작습니다. 버튼은 "앱스토어에서 '로킷 커플지도' 검색"입니다.
- 영상 엔딩은 글자를 줄여 "다녀온 크리스마스 코스, 오래 꺼내 보려면" + "사진만 올리면 그려지는 커플지도" + 버튼만 둡니다 (혜택 두 줄은 캐러셀 마지막 장에만).

- **따뜻하게**: 짙은 초록 바탕에 빨강·금색 포인트 (`src/style.css`의 `.xmas`). 블로그용 앱 화면(`blog_app.py`)은 `.xmas`를 쓰지 않아 그대로입니다.
- **데이트 코스를 세부적으로**: 마켓마다 걸어서 도는 3곳 코스(추천 시각·식당·카페·산책)를 넣었습니다. 캐러셀은 지도에 번호 핀과 동선, 릴스는 코스 세 줄이 차례로 올라옵니다 (마켓당 4.6초).
- 첫 장 문구는 "크리스마스 데이트 코스, 아직도 고민 중이세요?"입니다.
- 마지막 장은 "다녀온 크리스마스 코스, 오래 꺼내 보려면" 아래에 브랜드 문장 "사진만 올리면 그려지는 커플지도"를 한 줄로 넣고, 혜택 두 줄("갤러리 정리 없이 지도에서 한눈에", "연인과 둘만 보는 지도")과 버튼 "프로필 링크에서 로킷 다운로드 · iOS"를 둡니다. 릴스 엔딩도 같은 문구입니다.
- 마지막 장의 폰 화면은 그린 그림이 아니라 **실제 앱 화면 캡처**(`src/app/home.png`)입니다.

### 앱 화면 캡처 (`src/app/`)

웹 앱을 목 데이터 모드로 띄우고, 서울 5개 구(종로·중·영등포·송파·광진)에 사진이 올라간 상태를 폰 크기(393×852, 3배)로 찍었습니다. 다시 찍으려면:

1. `apps/web/public/tmp-xmas/`에 `src/app/photos/`의 사진 5장을 복사합니다.
2. `apps/web/src/mocks/handlers/map/getMapMe/mockData.ts`의 `clusters`를 `sgg_11110`(종로구)·`sgg_11140`(중구)·`sgg_11560`(영등포구)·`sgg_11710`(송파구)·`sgg_11215`(광진구)로, `thumbnailUrl`을 `/tmp-xmas/<파일>.jpg`로, `totalHistoryCount`를 5로 잠시 바꿉니다.
3. `apps/web`에서 `NEXT_PUBLIC_ENABLE_MOCK=true pnpm next dev -p 3111`을 띄웁니다.
4. `node src/app/capture.cjs 9.2 37.305 127.01 src/app/home.png` (줌, 중심 위도, 중심 경도, 저장 경로). 지도는 WebGL이 필요해 소프트웨어 렌더링 옵션으로 띄웁니다.
5. 2번에서 바꾼 목 데이터와 1번 폴더는 되돌립니다 (커밋하지 않음).

| 파일         | 구       | 내용                         | 작가 · 라이선스 | 원본                                                                                                            |
| ------------ | -------- | ---------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------- |
| jongno.jpg   | 종로구   | 하이델베르크 크리스마스 마켓 | Daderot · CC0   | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market,_2015_-_Heidelberg,_Germany_-_DSC01495.jpg)  |
| jung.jpg     | 중구     | 프랑크푸르트 크리스마스 마켓 | Daderot · CC0   | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market_-_Frankfurt_am_Main,_Germany_-_DSC04186.jpg) |
| ydp.jpg      | 영등포구 | 쾰른 크리스마스 마켓         | Daderot · CC0   | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market_-_Cologne,_Germany_-_DSC00350.jpg)           |
| songpa.jpg   | 송파구   | 하이델베르크 크리스마스 마켓 | Daderot · CC0   | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market,_2015_-_Heidelberg,_Germany_-_DSC01521.jpg)  |
| gwangjin.jpg | 광진구   | 쾰른 크리스마스 마켓 부스    | Daderot · CC0   | [Commons](https://commons.wikimedia.org/wiki/File:Stalls_-_Cologne_Christmas_markets_-_DSC09721.jpg)            |

### 블로그 2편: 데이트 코스 5곳 (`src/blog/courses.md`)

같은 코스를 네이버 블로그 글로 옮겼습니다. 2026-12-12에 올렸습니다: https://blog.naver.com/lokit_couple_map/224513887255 (1편 잠실 예약: https://blog.naver.com/lokit_couple_map/224496762355) `cd src && python3 blog_html.py blog/courses.md`를 돌리면 `output/blog/courses.html`(붙여 넣기용)이 나옵니다 (`render.py blog`는 1편만 만듭니다).

- 코스 지도 5장과 표지는 캐러셀 `output/slide1~6.png`을 `src/blog/images/`로 복사한 것입니다 (`thumb-courses.png`, `course-<마켓>.png`). 캐러셀을 고치면 다시 복사합니다.
- 앱 화면(`lokit-app-seoul.png`)은 실제 앱 캡처 `src/app/home.png`의 위쪽을 정사각형으로 자른 것입니다.
- 식당·카페는 직접 가 본 곳이 아니라 공개 정보로 정리했다고 글에서 밝혔습니다.
- 보조 키워드(크리스마스데이트코스, 서울크리스마스마켓)의 검색량은 재지 않았습니다.

### 코스 근거 (2026-12-12 확인)

좌표는 지도 서비스 등록 좌표이고 도보 시간은 직선거리로 추정했습니다. 가격은 확신도가 높은 곳만 실었습니다.

| 코스   | 장소                     | 확인한 내용                                                                                                         | 근거                                                                                                                                          |
| ------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 광화문 | 평가옥 광화문점          | 종로구 새문안로5길 19, 11:30–21:00 (구글 지도는 토 21:30), 평양냉면·어복쟁반. 휴무일 미확인                         | [네이버 검색](https://m.search.naver.com/search.naver?query=평가옥+광화문점)                                                                  |
| 광화문 | 광화문 마켓              | 15m 트리, 루돌프 회전목마(스탬프 투어 완료 시 무료), 12/31은 00:30까지                                              | [헤럴드경제](https://www.heraldk.com/article/2026120318410752787)                                                                             |
| 광화문 | 서울빛초롱축제           | 12.11–1.31, 매일 18:00–23:00, 청계광장~삼일교, 무료                                                                 | [한국관광공사](https://korean.visitkorea.or.kr/kfes/detail/fstvlDetail.do?cmsCntntsId=1095732)                                                |
| 명동   | 신세계 본점              | 평일 10:30–20:00, 금·토·일 20:30까지, 12월 휴점 없음. 마켓 층은 미확인이라 싣지 않음                                | [신세계백화점 본점](https://www.shinsegae.com/store/main.do?storeCd=SC00001)                                                                  |
| 명동   | 명동교자 본점            | **2026년 5월 퇴계로 129로 이전** (옛 주소 명동10길 29 아님). 10:30–21:00, 칼국수 12,000원·만두 13,000원             | [네이버 검색](https://m.search.naver.com/search.naver?query=명동교자+본점), [이전 기사](https://koreatourismtimes.com/article/2026-11-25/n12) |
| 명동   | 더 스팟 패뷸러스         | 중구 명동2길 22, 22:30쯤까지, 티라미수·치즈케이크. 가격·휴무일 미확인                                               | [네이버 검색](https://m.search.naver.com/search.naver?query=더+스팟+패뷸러스)                                                                 |
| 잠실   | 롯데타운 마켓            | 타임 쇼 18·19·20·21시, 입장 마감 21:30, 17:00–19:00 회차 있음                                                       | [롯데월드타워](https://www.lwt.co.kr/ko/christmas.do)                                                                                         |
| 잠실   | 빌즈 잠실                | 롯데월드몰 1층, 10:30–22:00                                                                                         | [롯데월드타워 매장 목록](https://www.lwt.co.kr/ko/fnb/all.do?category=L001M006S016)                                                           |
| 잠실   | 석촌호수 루미나리에      | 10.30–2.28, 점등 17:30–22:30. 언론 보도 1건뿐이라 시각은 싣지 않음                                                  | [국제뉴스](https://www.gukjenews.com/news/articleView.html?idxno=3735736)                                                                     |
| 여의도 | 더현대 크리스마스 빌리지 | 뉴욕 거리 테마, 숨은 고양이 조형물 40여 개. 10:30–19:30·12/18 휴무는 공식 원문 미확인(지도·블로그 일치)             | [한국경제](https://www.hankyung.com/article/202611094925i)                                                                                    |
| 여의도 | 이탈리                   | 더현대 서울 6층, 10:30–22:00, 트러플 피자·까르보나라                                                                | [현대백화점 식당가](https://www.ehyundai.com/mobile/branch/DP/diningList.do?branchCd=B00140000&diningGubn=B0670200)                           |
| 여의도 | 여의도한강공원           | 더현대에서 직선 약 540m                                                                                             | 지도                                                                                                                                          |
| 뚝섬   | 로맨틱한강 마켓          | 12.24–27, **13:00–21:00** (공식 페이지 기준. 포스터에는 14:00이 남아 있음), 한강플플·청담대교 하부, 푸드트럭·버스킹 | [미래한강본부](https://hangang.seoul.go.kr/www/eventMng/detail.do?srchType=list&evntSn=495&mid=538)                                           |
| 뚝섬   | 아드프커피로스터스       | 광진구 능동로3다길 1, 10:00–19:50, 자양동크림라떼                                                                   | [카카오맵](https://place.map.kakao.com/353085257)                                                                                             |
| 뚝섬   | 릴버거                   | 광진구 자양강변길 89, 11:30–21:00 (브레이크 15:00–17:30). 12/24–25 영업은 미확인                                    | [카카오맵](https://place.map.kakao.com/1385665504)                                                                                            |

- 잠실 3차 예약(12/7)은 이미 열렸습니다. 무료 입장권 잔여 여부는 확인하지 못해 "예약 또는 현장 대기"라고만 썼습니다. 패스트패스는 12/24·25가 품절입니다(12/12 기준).
- 더현대는 12/10 이후 방문분 예약 공지를 찾지 못했습니다. 게시물 설명에는 "더현대 서울 인스타그램 공지 확인"을 권합니다.

## 근거 (2026-11-28 확인)

| 마켓                     | 내용                                                                                                  | 근거                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 더현대 크리스마스 빌리지 | 11.10–12.31, 5층, 무료, 10:30–19:30, 12.18 휴무                                                       | [금강일보](https://www.ggilbo.com/news/articleView.html?idxno=1191238), [시장경제](https://www.meconomynews.com/news/articleView.html?idxno=203427) |
| 광화문 마켓              | 12.11–1.10, 무료, 일–목 17:30–22:00, 금·토 22:30까지                                                  | [서울 축제 (서울시)](https://festival.seoul.go.kr/festival/main/festivalView.do?festacode=984)                                                      |
| 신세계 홀리데이 마켓     | 본점 11.24–12.31 (금·토·일 20:30까지, 12.12 확인)                                                     | [한국아이닷컴](https://www.hankooki.com/news/articleView.html?idxno=347872)                                                                         |
| 신세계 미디어파사드      | 본점 외벽 크리스마스 영상, 매일 17–24시                                                               | [코리안센터](https://www.koreancenter.or.kr/news/articleView.html?idxno=1434896)                                                                    |
| 로맨틱한강 마켓          | 12.24–12.27, 뚝섬한강공원, 무료                                                                       | [mom-mom](https://mom-mom.net/travel/places/6ae2ba14ff23d3b88e292cc9)                                                                               |
| 〃                       | 13:00–21:00 (12.12 공식 발표 확인, 위 "코스 근거")                                                    | 〃                                                                                                                                                  |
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

| 파일            | 내용                                                         | 작가 · 라이선스 | 원본                                                                                                                     |
| --------------- | ------------------------------------------------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| gwanghwamun.jpg | 하이델베르크 크리스마스 마켓 (2026-12-12 밝은 사진으로 교체) | Daderot · CC0   | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market,_2015_-_Heidelberg,_Germany_-_DSC01495.jpg)           |
| shinsegae.jpg   | 서울의 크리스마스 장식 가게                                  | Daderot · CC0   | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_ornaments_in_Seoul,_South_Korea_-_DSC00723.JPG)              |
| jamsil.jpg      | 프랑크푸르트 크리스마스 마켓 회전목마                        | Daderot · CC0   | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market_carousel_-_Frankfurt_am_Main,_Germany_-_DSC04167.jpg) |
| thehyundai.jpg  | 프랑크푸르트 크리스마스 마켓 (2026-12-12 밝은 사진으로 교체) | Daderot · CC0   | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market_-_Frankfurt_am_Main,_Germany_-_DSC04186.jpg)          |
| hangang.jpg     | 하이델베르크 크리스마스 마켓 (2026-12-12 밝은 사진으로 교체) | Daderot · CC0   | [Commons](https://commons.wikimedia.org/wiki/File:Christmas_market,_2015_-_Heidelberg,_Germany_-_DSC01521.jpg)           |

- 잠실 마켓 현장 사진은 저작권 프리 사진이 없어서, 잠실 마켓 테마(19세기 영국)와 맞는 해외 사진을 참고 이미지로 씁니다. 타임 쇼·라이브 스테이지는 맞는 사진이 없어 사진 없이 둡니다.
- 해외 사진은 잠실 사진처럼 보이지 않게 "참고 이미지"라고 밝힙니다.

---

- 오픈 시각 14:00은 유료 상품 페이지에만 나옵니다. 무료 입장권도 같은 시각으로 보고 썼습니다.
- 예약 상세 화면은 로그인 뒤에 있어 보지 못했습니다.
